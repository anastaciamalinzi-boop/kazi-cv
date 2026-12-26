"use client";
// Job listings with industry + region filters. Each job has a button that opens the CV builder
// already filled in for that job.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Briefcase, CalendarClock, ExternalLink, Loader2, MapPin, Search, Sparkles } from "lucide-react";
import { useLang } from "./LangProvider";
import { INDUSTRIES } from "@/lib/i18n";
import { regionLabel } from "@/lib/regions";
import type { Job } from "@/lib/jobs";
import { track } from "@/lib/track-client";

const industryLabel = (en: string, lang: "sw" | "en") => INDUSTRIES.find((i) => i.en === en)?.[lang] ?? en;

const select =
  "w-full appearance-none rounded-full border border-line bg-card px-4 py-2.5 text-sm font-medium outline-none focus:border-brand focus:ring-4 focus:ring-brand/10";

export function JobBoard({ limit, showSearch = false }: { limit?: number; showSearch?: boolean }) {
  const { d, lang } = useLang();
  const J = d.jobs;
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [industry, setIndustry] = useState("");
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((data) => {
        setNow(Date.now());
        setJobs(data.jobs ?? []);
      })
      .catch(() => setJobs([]));
  }, []);

  // Only offer filter options that actually have jobs, with counts.
  const options = useMemo(() => {
    const ind = new Map<string, number>();
    const reg = new Map<string, number>();
    (jobs ?? []).forEach((j) => {
      ind.set(j.industry, (ind.get(j.industry) ?? 0) + 1);
      reg.set(j.region, (reg.get(j.region) ?? 0) + 1);
    });
    const sort = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);
    return { ind: sort(ind), reg: sort(reg) };
  }, [jobs]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (jobs ?? []).filter(
      (j) =>
        (!industry || j.industry === industry) &&
        (!region || j.region === region) &&
        (!needle || `${j.title} ${j.company}`.toLowerCase().includes(needle)),
    );
  }, [jobs, industry, region, q]);

  const shown = limit ? filtered.slice(0, limit) : filtered;

  const ago = (iso: string) => {
    const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
    if (days <= 0) return J.today;
    if (days === 1) return J.yesterday;
    return J.daysAgo.replace("{n}", String(days));
  };

  return (
    <div>
      <div className={`grid gap-2.5 ${showSearch ? "sm:grid-cols-[1fr_220px_220px]" : "sm:grid-cols-2 lg:max-w-xl"}`}>
        {showSearch && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={J.search} className={`${select} pl-10`} />
          </div>
        )}
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={select} aria-label={J.allIndustries}>
          <option value="">{J.allIndustries}</option>
          {options.ind.map(([v, n]) => (
            <option key={v} value={v}>{industryLabel(v, lang)} ({n})</option>
          ))}
        </select>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className={select} aria-label={J.allRegions}>
          <option value="">{J.allRegions}</option>
          {options.reg.map(([v, n]) => (
            <option key={v} value={v}>{regionLabel(v, lang)} ({n})</option>
          ))}
        </select>
      </div>

      {jobs === null ? (
        <p className="mt-10 flex items-center gap-2 text-muted"><Loader2 className="h-4 w-4 animate-spin" /> {J.loading}</p>
      ) : jobs.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-card p-6 text-muted ring-1 ring-line">{J.collecting}</p>
      ) : shown.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-card p-6 text-muted ring-1 ring-line">{J.empty}</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((j) => (
            <article key={j.id} className="flex min-w-0 flex-col break-words rounded-3xl bg-card p-4 [overflow-wrap:anywhere] ring-1 ring-line transition hover:shadow-lg hover:shadow-ink/5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-base font-extrabold text-brand">
                  {(j.company || j.title).trim().charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold leading-snug">{j.title}</h3>
                  <p className="truncate text-sm text-muted">{j.company}</p>
                </div>
                {j.positions > 1 && (
                  <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-[#b86e0a]">
                    {j.positions} {J.positions}
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-fg/70">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-brand" />{regionLabel(j.region, lang)}</span>
                <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5 text-brand" />{industryLabel(j.industry, lang)}</span>
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5 text-brand" />
                  {j.deadline ? `${J.deadline}: ${j.deadline}` : ago(j.postedAt)}
                </span>
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-fg/75">{j.summary[lang] || j.summary.en}</p>
              {j.freeEmail && (
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2 text-xs font-medium text-fg/85">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b86e0a]" /> {J.freeEmail}
                </p>
              )}
              {/* On phones the two buttons stack, full width; side by side from tablet size up. */}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                <Link
                  href={`/tengeneza?job=${j.id}`}
                  onClick={() => track("job_click", { industry: j.industry.slice(0, 40), region: j.region.slice(0, 40) })}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-brand"
                >
                  <Sparkles className="h-4 w-4" /> {J.make}
                </Link>
                <a
                  href={j.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center justify-center gap-1 rounded-full py-2 text-sm font-medium text-muted ring-1 ring-line hover:text-fg sm:py-0 sm:ring-0"
                >
                  {J.read} <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <span className="text-center text-[11px] text-muted sm:ml-auto">{J.source}: {j.source}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {limit && filtered.length > limit && (
        <div className="mt-8 text-center">
          <Link href="/kazi" className="inline-flex items-center gap-2 rounded-full border-2 border-fg px-6 py-3 font-semibold transition hover:bg-fg hover:text-paper">
            {J.seeAll} ({filtered.length}) <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
      <p className="mt-6 text-xs text-muted">{J.note}</p>
    </div>
  );
}
