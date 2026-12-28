// Owner's dashboard: analytics, sales, contact list and partners.
// Open /admin and sign in with your ADMIN_SECRET password. Kiswahili or English follows the SW / EN switch.
import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Download, Lock, LogOut } from "lucide-react";
import { Header } from "@/components/Header";
import { AffiliateReport } from "@/components/AffiliateReport";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { AFFILIATES } from "@/lib/affiliates-config";
import { partnerKey } from "@/lib/affiliates";
import { getClaudeHealth } from "@/lib/health";
import { getConfirmedEmployers, getJobs, getPostedJobIds, getPublicJobs, hiddenRuleFor, HIDDEN_EMPLOYERS } from "@/lib/jobs";
import { buildPost, pickJobs } from "@/lib/whatsapp-post";
import { WhatsAppPost } from "@/components/WhatsAppPost";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";
import { adminLang, adminT, type AdminDict, type AdminLang } from "@/lib/admin-i18n";
import { markPosted, signIn, signOut, toggleEmployer, toggleSale } from "./actions";

export const metadata: Metadata = {
  title: "Dashboard · Pata Ajira",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
  // Its own manifest: adding the dashboard to a phone's home screen opens /admin.
  manifest: "/admin/manifest.webmanifest",
};

type SP = Promise<{ key?: string; days?: string; e?: string }>;
const RANGES = [1, 7, 30, 90];

function SignInForm({ L, error }: { L: AdminDict; error?: string }) {
  if (!adminConfigured()) {
    return <p className="max-w-xl rounded-2xl bg-card p-6 text-sm leading-relaxed ring-1 ring-line">{L.notSetUp}</p>;
  }
  return (
    <form action={signIn} className="max-w-sm rounded-3xl bg-card p-6 ring-1 ring-line">
      <div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
        <Lock className="h-5 w-5" />
      </div>
      <h2 className="text-xl font-extrabold tracking-tight">{L.signInTitle}</h2>
      <p className="mt-1 text-sm text-muted">{L.signInHelp}</p>
      <label className="mt-5 block text-sm font-semibold" htmlFor="password">{L.password}</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        className="mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 text-base outline-none focus:border-brand"
      />
      {error && <p className="mt-3 text-sm font-medium text-red-600">{error === "wait" ? L.tooMany : L.wrongPassword}</p>}
      <button className="mt-5 w-full rounded-full bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">{L.signIn}</button>
    </form>
  );
}

// Employers whose jobs are hidden until the owner confirms them.
async function HiddenEmployers({ L }: { L: AdminDict }) {
  const [{ jobs }, confirmed] = await Promise.all([getJobs(), getConfirmedEmployers()]);
  return (
    <section className="mt-6 rounded-3xl bg-card p-6 ring-1 ring-line">
      <h2 className="text-xl font-extrabold tracking-tight">{L.hidden.title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">{L.hidden.help}</p>
      <ul className="mt-4 divide-y divide-line">
        {HIDDEN_EMPLOYERS.map((name) => {
          const theirs = jobs.filter((j) => hiddenRuleFor(j.company) === name);
          const shown = confirmed.includes(name);
          return (
            <li key={name} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{name}</p>
                <p className="text-sm text-muted">
                  {L.hidden.count(theirs.length)} · {shown ? L.hidden.shown : L.hidden.hiddenNow}
                </p>
                {theirs.length > 0 && <p className="mt-1 text-xs text-muted">{theirs.map((j) => j.title).join(" · ")}</p>}
              </div>
              <form action={toggleEmployer}>
                <input type="hidden" name="name" value={name} />
                <input type="hidden" name="confirm" value={shown ? "0" : "1"} />
                <button className={`rounded-full px-4 py-2 text-sm font-semibold ${shown ? "border border-line text-muted hover:text-fg" : "bg-brand text-white hover:bg-brand-dark"}`}>
                  {shown ? L.hidden.hide : L.hidden.confirm}
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function TodaysPost({ L }: { L: AdminDict }) {
  await connection();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "kazi-cv.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const [{ jobs }, posted] = await Promise.all([getPublicJobs(), getPostedJobIds()]);
  const picked = pickJobs(jobs, posted);
  const { count, ...labels } = L.wa;
  return <WhatsAppPost text={buildPost(picked, `${proto}://${host}`)} ids={picked.map((j) => j.id)} L={labels} countLabel={count(picked.length)} markPosted={markPosted} />;
}

async function SystemStatus({ L, lang }: { L: AdminDict; lang: AdminLang }) {
  const [h, { jobs, updatedAt }] = await Promise.all([getClaudeHealth(), getJobs()]);
  const when = (t: number) =>
    new Date(t).toLocaleString(lang === "en" ? "en-GB" : "sw-TZ", { timeZone: "Africa/Dar_es_Salaam", dateStyle: "medium", timeStyle: "short" });
  const newest = jobs[0]?.postedAt;
  return (
    <div className="mb-8 grid gap-3 sm:grid-cols-2">
      <div className={`rounded-2xl p-5 text-sm ring-1 ${h && !h.ok ? "bg-red-50 text-red-900 ring-red-200 dark:bg-red-950 dark:text-red-100 dark:ring-red-800" : "bg-card ring-line"}`}>
        <p className="font-bold">{L.aiTitle}</p>
        {!h && <p className="mt-1 text-muted">{L.noInfo}</p>}
        {h?.ok && <p className="mt-1">✅ {L.working} · {when(h.at)}</p>}
        {h && !h.ok && (
          <>
            <p className="mt-1 font-semibold">⚠️ {L.reasons[h.reason ?? "other"] ?? L.reasons.other}</p>
            <p className="mt-1 opacity-75">{when(h.at)} · {h.where}</p>
            {h.detail && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs font-semibold">{L.details}</summary>
                <p className="mt-1 break-all font-mono text-xs opacity-80">{h.detail}</p>
              </details>
            )}
          </>
        )}
      </div>
      <div className="rounded-2xl bg-card p-5 text-sm ring-1 ring-line">
        <p className="font-bold">{L.jobsTitle}</p>
        <p className="mt-1">{L.jobsShown(jobs.length)}{newest ? ` · ${L.newest}: ${when(new Date(newest).getTime())}` : ""}</p>
        <p className="mt-1 text-muted">{L.updated}: {updatedAt ? when(updatedAt) : L.notYet}</p>
      </div>
    </div>
  );
}

async function AdminContent({ searchParams }: { searchParams: SP }) {
  const [{ key, days: d, e }, lang] = await Promise.all([searchParams, adminLang()]);
  const L = adminT[lang];
  if (!(await isAdmin(key))) return <SignInForm L={L} error={e} />;

  const days = RANGES.some((n) => String(n) === d) ? Number(d) : 7;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-card p-1 ring-1 ring-line">
          {RANGES.map((n) => (
            <Link
              key={n}
              href={`/admin?days=${n}`}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${n === days ? "bg-fg text-paper" : "text-muted hover:text-fg"}`}
            >
              {L.ranges[n]}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/admin/subscribers" className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
            <Download className="h-4 w-4" /> {L.downloadList}
          </a>
          <form action={signOut}>
            <button className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold text-muted hover:text-fg">
              <LogOut className="h-4 w-4" /> {L.signOut}
            </button>
          </form>
        </div>
      </div>

      <SystemStatus L={L} lang={lang} />

      <TodaysPost L={L} />

      <HiddenEmployers L={L} />

      <AnalyticsDashboard days={days} L={L} />

      <h2 className="mb-4 mt-14 text-2xl font-extrabold tracking-tight">{L.partnersTitle}</h2>
      <div className="space-y-12">
        {Object.entries(AFFILIATES).map(([code, a]) => (
          <section key={code}>
            <h3 className="text-xl font-extrabold tracking-tight">{a.name}</h3>
            <div className="mt-3 space-y-2 rounded-2xl bg-card p-5 text-sm ring-1 ring-line">
              <p><span className="font-semibold">{L.shareLink}:</span> <span className="font-mono">{origin}/{code}</span></p>
              <p className="break-all"><span className="font-semibold">{L.reportLink}:</span> <span className="font-mono">{origin}/washirika/{code}?key={partnerKey(code)}</span></p>
            </div>
            <div className="mt-5">
              <AffiliateReport
                code={code}
                L={L}
                manage={(orderId, remove) => (
                  <form action={toggleSale}>
                    <input type="hidden" name="code" value={code} />
                    <input type="hidden" name="orderId" value={orderId} />
                    <input type="hidden" name="removed" value={remove ? "1" : "0"} />
                    <button className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted no-underline hover:text-fg" title={remove ? L.removeHelp : undefined}>
                      {remove ? L.remove : L.restore}
                    </button>
                  </form>
                )}
              />
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

async function Title() {
  const L = adminT[await adminLang()];
  return <h1 className="mb-6 text-3xl font-extrabold tracking-tight">{L.title}</h1>;
}

export default function AdminPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <Header minimal />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <Suspense fallback={<div className="mb-6 h-9" />}>
          <Title />
        </Suspense>
        <Suspense fallback={<p className="text-muted">…</p>}>
          <AdminContent searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
