// Job listings: collected from public RSS feeds of Tanzanian job sites (which publish them for sharing),
// sorted by Claude into industry + region, and shown on the home page with a link back to the original advert.
// Only NEW adverts are sent to Claude, so the cost stays small.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { XMLParser } from "fast-xml-parser";
import { Redis } from "@upstash/redis";
import { z } from "zod";
import { INDUSTRIES } from "./i18n";
import { ALL_REGION_VALUES, OUTSIDE_TZ } from "./regions";
import { noteClaudeError, noteClaudeOk } from "./health";

export type Job = {
  id: string;
  source: string;
  url: string;
  title: string;
  company: string;
  industry: string; // English name from INDUSTRIES
  region: string; // from REGIONS (or a special value)
  deadline: string; // YYYY-MM-DD or ""
  positions: number;
  summary: { sw: string; en: string };
  requirements: string[];
  postedAt: string; // ISO date
  freeEmail?: boolean; // applications go to a free email address (Gmail, Yahoo, Hotmail, Outlook)
  emailChecked?: boolean; // the advert has been checked for that
};

// Where the adverts come from. All three sites allow automated access in their robots.txt.
// RSS feeds are read as-is; ajira.co.tz has no useful feed, so its public job list page is read instead.
const FEEDS = [
  { name: "AjiraYako", feeds: ["https://ajirayako.co.tz/job-category/nafasi-za-ajira/feed/"] },
  { name: "JobWebTanzania", feeds: ["https://www.jobwebtanzania.com/feed/"] },
];
const AJIRA_PAGES = ["https://ajira.co.tz/jobs/", "https://ajira.co.tz/jobs/page/2/", "https://ajira.co.tz/jobs/page/3/"];

const USER_AGENT = "Mozilla/5.0 (compatible; PataAjiraBot/1.0; job listings with links back to the source)";
const STALE_AFTER_MS = 3 * 60 * 60 * 1000; // refresh at most every 3 hours
const MAX_NEW_PER_REFRESH = 40;
const KEEP_DAYS = 45;
const MAX_JOBS = 300;

/* ------------------------------ storage ------------------------------ */

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const g = globalThis as unknown as { __jobs?: Map<string, unknown> };
const mem = (g.__jobs ??= new Map<string, unknown>());

async function kvGet<T>(k: string): Promise<T | null> {
  return redis ? ((await redis.get<T>(k)) ?? null) : ((mem.get(k) as T) ?? null);
}
async function kvSet(k: string, v: unknown) {
  if (redis) await redis.set(k, v);
  else mem.set(k, v);
}
async function takeLock(): Promise<boolean> {
  if (redis) return (await redis.set("jobs:lock", "1", { nx: true, ex: 600 })) === "OK";
  if (mem.get("jobs:lock")) return false;
  mem.set("jobs:lock", true);
  setTimeout(() => mem.delete("jobs:lock"), 600_000);
  return true;
}
async function releaseLock() {
  if (redis) await redis.del("jobs:lock");
  else mem.delete("jobs:lock");
}

export async function getJobs(): Promise<{ jobs: Job[]; updatedAt: number }> {
  const [jobs, meta] = await Promise.all([kvGet<Job[]>("jobs:list"), kvGet<{ updatedAt: number }>("jobs:meta")]);
  return { jobs: jobs ?? [], updatedAt: meta?.updatedAt ?? 0 };
}

// ---- Stable job links -------------------------------------------------------------------------
// A job's ID never changes while its advert is listed. Sites sometimes re-post the same vacancy under
// a new web address (= a new raw ID); that copy is merged into the existing job and its ID is
// remembered as an alias. Jobs that leave the list are remembered too, so old links still say
// "this job has closed" (or open the re-posted advert, if there is one).

/** Same employer + same title = same vacancy. */
export const jobKey = (j: { company: string; title: string }) => `${j.company}|${j.title}`.toLowerCase().replace(/[^a-z0-9|]/g, "");
type GoneJob = { title: string; company: string; key: string; at: number };

// Links shared before stable IDs existed, whose job had already been re-posted under a new ID.
const LEGACY_ALIASES: Record<string, string> = {
  ad739532403fce9a: "932f7c8ed0fc6e77", // Sales Officer (10), CPJ Group
  "32853cabae2344eb": "e678a996dd057c62", // Accountant (5), CPJ Group
  "5dd58b4ac4780718": "65ae374e89423393", // Finance Manager, Africa Healthcare Network
  "044a2453d8b6245f": "fb1adf3330db52f6", // Chief Internal Auditor, SHIRECU
  dd1f16f4780945d3: "83d13be10d52782a", // Human Resource Officer, Fountain Gate Academy
};

const tzToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Dar_es_Salaam" });
const deadlinePassed = (j: Job) => !!j.deadline && /^\d{4}-\d{2}-\d{2}$/.test(j.deadline) && j.deadline < tzToday();

export type JobLookup = { status: "open"; job: Job } | { status: "closed"; title: string; company: string } | { status: "unknown" };

/** Finds the job behind any ID ever given out: current, re-posted (alias) or closed. */
export async function findJob(id: string): Promise<JobLookup> {
  const [{ jobs }, aliases, gone] = await Promise.all([
    getPublicJobs(), // hidden employers' jobs are treated as unavailable
    kvGet<Record<string, string>>("jobs:aliases"),
    kvGet<Record<string, GoneJob>>("jobs:gone"),
  ]);
  const map = { ...LEGACY_ALIASES, ...(aliases ?? {}) };
  const ids = [id];
  for (let i = 0; i < 5 && map[ids[ids.length - 1]]; i++) ids.push(map[ids[ids.length - 1]]);
  let job = ids.map((x) => jobs.find((j) => j.id === x)).find(Boolean);
  const was = ids.map((x) => gone?.[x]).find(Boolean);
  if (!job && was) job = jobs.find((j) => jobKey(j) === was.key); // the same vacancy, advertised again
  if (job) return deadlinePassed(job) ? { status: "closed", title: job.title, company: job.company } : { status: "open", job };
  if (was) return { status: "closed", title: was.title, company: was.company };
  return { status: "unknown" };
}

export async function getJob(id: string): Promise<Job | null> {
  const r = await findJob(id);
  return r.status === "open" ? r.job : null;
}

export function isStale(updatedAt: number) {
  return Date.now() - updatedAt > STALE_AFTER_MS;
}

/* ------------------------------ reading the feeds ------------------------------ */

type RawItem = { id: string; source: string; url: string; title: string; text: string; postedAt: string; needsDetail?: boolean; freeEmail?: boolean };

// ---- Safety rules ------------------------------------------------------------------------------

/** Free email services. An employer receiving applications on one of these gets a warning on the job. */
const FREE_EMAIL = /[a-z0-9._%+-]+\s*(?:@|\[\s*at\s*\]|\(\s*at\s*\))\s*(?:gmail|googlemail|yahoo|ymail|hotmail|outlook)\s*(?:\.|\[\s*dot\s*\]|\(\s*dot\s*\)|\s+dot\s+)\s*[a-z]{2,}/i;
/** Looks for a free email address in an advert (its HTML, so mailto: links count too). */
export const usesFreeEmail = (htmlOrText: string) => FREE_EMAIL.test(htmlOrText.replace(/&#0*64;|&commat;/gi, "@"));

/**
 * Employers whose jobs stay hidden from the site until the owner confirms them on the dashboard.
 * Matched on the employer's name, ignoring case, spaces and "Limited"/"Ltd".
 */
export const HIDDEN_EMPLOYERS = ["CPJ Group"];
const employerKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export const hiddenRuleFor = (company: string) => HIDDEN_EMPLOYERS.find((h) => employerKey(company).includes(employerKey(h)));

export async function getConfirmedEmployers(): Promise<string[]> {
  return (await kvGet<string[]>("jobs:confirmed-employers")) ?? [];
}
export async function setEmployerConfirmed(name: string, confirmed: boolean) {
  if (!HIDDEN_EMPLOYERS.includes(name)) return;
  const now = new Set(await getConfirmedEmployers());
  if (confirmed) now.add(name);
  else now.delete(name);
  await kvSet("jobs:confirmed-employers", [...now]);
}
const isHidden = (j: Job, confirmed: string[]) => {
  const rule = hiddenRuleFor(j.company);
  return !!rule && !confirmed.includes(rule);
};

/** The jobs visitors may see (hidden employers left out). */
export async function getPublicJobs(): Promise<{ jobs: Job[]; updatedAt: number }> {
  const [{ jobs, updatedAt }, confirmed] = await Promise.all([getJobs(), getConfirmedEmployers()]);
  return { jobs: jobs.filter((j) => !isHidden(j, confirmed)), updatedAt };
}

const stripHtml = (s: string) =>
  s
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8211;|&#8212;/g, "-")
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/&#\d+;|&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

async function idFor(link: string) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(link));
  return Array.from(new Uint8Array(buf).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function readFeeds(): Promise<RawItem[]> {
  const parser = new XMLParser({ ignoreAttributes: true, processEntities: true });
  const out: RawItem[] = [];
  for (const src of FEEDS) {
    for (const feed of src.feeds) {
      try {
        const res = await fetch(feed, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
        if (!res.ok) continue;
        const xml = parser.parse(await res.text());
        const raw = xml?.rss?.channel?.item ?? [];
        const items = Array.isArray(raw) ? raw : [raw];
        for (const it of items) {
          const link = String(it.link ?? "").trim();
          if (!link.startsWith("http")) continue;
          const html = String(it["content:encoded"] ?? it.description ?? "");
          const body = stripHtml(html);
          out.push({
            id: await idFor(link),
            source: src.name,
            url: link,
            title: stripHtml(String(it.title ?? "")),
            text: body.slice(0, 2500),
            freeEmail: usesFreeEmail(html),
            postedAt: new Date(it.pubDate ?? Date.now()).toISOString(),
          });
        }
      } catch (e) {
        console.error("[jobs] feed failed", feed, e);
      }
    }
  }
  out.push(...(await readAjiraList()));
  return out;
}

const decode = (s: string) => stripHtml(s);

/** Reads the newest adverts from ajira.co.tz's job list pages (title, employer, place and category only). */
async function readAjiraList(): Promise<RawItem[]> {
  const out: RawItem[] = [];
  for (const page of AJIRA_PAGES) {
    try {
      const res = await fetch(page, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
      if (!res.ok) continue;
      const html = await res.text();
      for (const card of html.match(/<article class="maf-card[\s\S]*?<\/article>/g) ?? []) {
        const link = card.match(/class="maf-card-t" href="(https:\/\/ajira\.co\.tz\/jobs\/[^"]+)">([\s\S]*?)<\/a>/);
        if (!link) continue;
        const company = decode(card.match(/class="maf-card-co"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? "");
        const chips = Array.from(card.matchAll(/class="maf-chip[^"]*"[^>]*>([\s\S]*?)<\/(?:a|span)>/g), (m) => decode(m[1]));
        out.push({
          id: await idFor(link[1]),
          source: "Ajira.co.tz",
          url: link[1],
          title: decode(link[2]),
          text: [company && `Employer: ${company}`, chips.length && `Details: ${chips.join(" · ")}`].filter(Boolean).join("\n"),
          postedAt: new Date().toISOString(),
          needsDetail: true,
        });
      }
    } catch (e) {
      console.error("[jobs] page failed", page, e);
    }
  }
  return out;
}

/** Opens one ajira.co.tz advert to get its full text and real posting date. */
async function addDetail(item: RawItem): Promise<RawItem> {
  try {
    const res = await fetch(item.url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return item;
    const html = await res.text();
    const posted = html.match(/"datePosted"\s*:\s*"([^"]+)"/)?.[1];
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html;
    const body = stripHtml(main).replace(/\bAdvertisement\b/g, " ").replace(/\s+/g, " ");
    const date = posted ? new Date(posted) : null;
    return {
      ...item,
      text: `${item.text}\n${body}`.slice(0, 2500),
      freeEmail: item.freeEmail || usesFreeEmail(main),
      postedAt: date && !isNaN(date.getTime()) ? date.toISOString() : item.postedAt,
    };
  } catch {
    return item;
  }
}

/** Opens a listed job's advert and notes whether applications go to a free email address. */
async function checkAdvertEmail(j: Job) {
  try {
    const res = await fetch(j.url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
    j.emailChecked = true; // checked once, even if the advert page is gone
    if (!res.ok) return;
    const html = await res.text();
    // Only the advert itself, not the site's menus and footer.
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html.match(/<article[\s\S]*?<\/article>/)?.[0] ?? html;
    j.freeEmail = usesFreeEmail(main);
  } catch {
    j.emailChecked = true;
  }
}

/* ------------------------------ sorting with Claude ------------------------------ */

const client = new Anthropic();

const industryNames = INDUSTRIES.map((i) => i.en) as [string, ...string[]];

const ClassifiedSchema = z.object({
  jobs: z.array(
    z.object({
      ref: z.string(),
      isJobAdvert: z.boolean(),
      title: z.string(),
      company: z.string(),
      industry: z.enum(industryNames),
      region: z.enum(ALL_REGION_VALUES),
      deadline: z.string().describe("Application deadline as YYYY-MM-DD, or empty string if not stated"),
      positions: z.number().int(),
      summary_sw: z.string(),
      summary_en: z.string(),
      requirements: z.array(z.string()),
    }),
  ),
});

const CLASSIFY_SYSTEM = `You sort job adverts from Tanzanian job websites for a job board.
For each advert:
- isJobAdvert: true only for a real job vacancy (or a post announcing several vacancies at one employer). False for news, interview lists, "names called for work", scholarships, tips articles, etc.
- title: the clean job title only (e.g. "Senior Accountant"). If the post announces several different positions at one employer, write "Various positions".
- company: the employer's name.
- industry: the single best match from the allowed list.
- region: the Tanzanian region where the job is based. Use "Zanzibar" for Unguja/Pemba. Use "Mikoa mbalimbali" if several regions or nationwide, "Haijabainishwa" if not stated, "Nje ya Tanzania" if the job is outside Tanzania.
- deadline: YYYY-MM-DD if a deadline is stated, else "".
- positions: number of open posts (1 if not stated).
- summary_sw / summary_en: one short, plain sentence (max 25 words) describing the role, in Kiswahili and in English. Write in your own words.
- requirements: up to 5 key requirements (qualifications, experience, skills), short phrases in your own words, in English.
Never invent facts that are not in the advert.`;

type Classified = z.infer<typeof ClassifiedSchema>["jobs"][number];

async function classify(batch: RawItem[]): Promise<Classified[]> {
  const listing = batch
    .map((b) => `<advert ref="${b.id}">\nTitle: ${b.title}\nText: ${b.text}\n</advert>`)
    .join("\n\n");
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "low", format: betaZodOutputFormat(ClassifiedSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: CLASSIFY_SYSTEM,
    messages: [{ role: "user", content: `Sort these ${batch.length} adverts. Return one entry per advert, using its ref.\n\n${listing}` }],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason !== "end_turn") throw new Error(`classify stopped: ${msg.stop_reason}`);
  const text = msg.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return ClassifiedSchema.parse(JSON.parse(text)).jobs;
}

/* ------------------------------ refresh ------------------------------ */

function stillOpen(j: Job) {
  const today = new Date().toISOString().slice(0, 10);
  if (j.deadline && /^\d{4}-\d{2}-\d{2}$/.test(j.deadline) && j.deadline < today) return false;
  return Date.now() - new Date(j.postedAt).getTime() < KEEP_DAYS * 86_400_000;
}

/**
 * Combines the listed jobs with newly found ones. The same vacancy is often posted on several sites,
 * or re-posted on one site under a new address: the copy already listed is kept (so its ID and links
 * stay the same) and the other copy's ID becomes an alias of it. Jobs that leave the list are added
 * to `gone`, so old links can still say the job has closed. Changes `aliases` and `gone` in place.
 */
export function mergeJobs(existing: Job[], added: Job[], aliases: Record<string, string>, gone: Record<string, GoneJob>) {
  const kept = new Map<string, Job>();
  const unique: Job[] = [];
  for (const j of [...existing, ...added].filter(stillOpen)) {
    const k = jobKey(j);
    const first = j.title === "Various positions" ? undefined : kept.get(k);
    if (!first) {
      kept.set(k, j);
      unique.push(j);
      continue;
    }
    aliases[j.id] = first.id;
    // A re-post on the same site may have a new address or a new deadline: use the newest details.
    if (j.source === first.source && added.includes(j)) {
      Object.assign(first, { url: j.url, deadline: j.deadline || first.deadline, positions: j.positions, freeEmail: first.freeEmail || j.freeEmail });
    }
  }
  const all = unique.sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, MAX_JOBS);
  const listed = new Set(all.map((j) => j.id));
  for (const j of existing) {
    if (!listed.has(j.id) && !aliases[j.id]) gone[j.id] = { title: j.title, company: j.company, key: jobKey(j), at: Date.now() };
  }
  return all;
}

/** Reads the feeds, sorts any new adverts, and saves the list. Safe to call often: it locks and skips if busy. */
export async function refreshJobs(): Promise<{ added: number; total: number } | null> {
  if (!(await takeLock())) return null;
  try {
    const { jobs: existing } = await getJobs();
    const rejected = new Set((await kvGet<string[]>("jobs:rejected")) ?? []);
    const known = new Set(existing.map((j) => j.id));

    const seen = new Set<string>();
    const fresh = (await readFeeds())
      .filter((r) => !known.has(r.id) && !rejected.has(r.id) && !seen.has(r.id) && seen.add(r.id))
      .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
      .slice(0, MAX_NEW_PER_REFRESH);
    // ajira.co.tz list cards are short, so open each new advert for the full text (5 at a time).
    for (let i = 0; i < fresh.length; i += 5) {
      const part = await Promise.all(fresh.slice(i, i + 5).map((r) => (r.needsDetail ? addDetail(r) : r)));
      fresh.splice(i, part.length, ...part);
    }

    const added: Job[] = [];
    for (let i = 0; i < fresh.length; i += 10) {
      const batch = fresh.slice(i, i + 10);
      try {
        const results = await classify(batch);
        await noteClaudeOk("jobs");
        for (const raw of batch) {
          const c = results.find((r) => r.ref === raw.id);
          if (!c || !c.isJobAdvert || c.region === OUTSIDE_TZ) {
            rejected.add(raw.id);
            continue;
          }
          added.push({
            id: raw.id,
            source: raw.source,
            url: raw.url,
            title: c.title || raw.title,
            company: c.company,
            industry: c.industry,
            region: c.region,
            deadline: /^\d{4}-\d{2}-\d{2}$/.test(c.deadline) ? c.deadline : "",
            positions: Math.max(1, c.positions || 1),
            summary: { sw: c.summary_sw, en: c.summary_en },
            requirements: c.requirements.slice(0, 5),
            postedAt: raw.postedAt,
            freeEmail: !!raw.freeEmail,
            emailChecked: true,
          });
        }
      } catch (e) {
        console.error("[jobs] classify failed", e);
        await noteClaudeError("jobs", e);
      }
    }

    // Jobs listed before the free-email check existed: open their adverts and check (up to 20 per refresh).
    const unchecked = existing.filter((j) => !j.emailChecked).slice(0, 20);
    for (let i = 0; i < unchecked.length; i += 5) {
      await Promise.all(unchecked.slice(i, i + 5).map(checkAdvertEmail));
    }

    const aliases = (await kvGet<Record<string, string>>("jobs:aliases")) ?? {};
    const gone = (await kvGet<Record<string, GoneJob>>("jobs:gone")) ?? {};
    const all = mergeJobs(existing, added, aliases, gone);
    const newest = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).slice(-5000));
    await kvSet("jobs:aliases", newest(aliases));
    await kvSet("jobs:gone", newest(gone));
    await kvSet("jobs:list", all);
    await kvSet("jobs:rejected", Array.from(rejected).slice(-1000));
    await kvSet("jobs:meta", { updatedAt: Date.now() });
    return { added: added.length, total: all.length };
  } finally {
    await releaseLock();
  }
}

// ---- Daily WhatsApp post: remembers which jobs were already posted, so each day's post only has new ones.
export async function getPostedJobIds(): Promise<string[]> {
  return (await kvGet<string[]>("wa:posted")) ?? [];
}
export async function markJobsPosted(ids: string[]) {
  const all = [...new Set([...(await getPostedJobIds()), ...ids])].slice(-3000);
  await kvSet("wa:posted", all);
}
