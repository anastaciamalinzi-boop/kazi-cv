// Owner's dashboard: analytics, sales, contact list and partners. Open with  /admin?key=YOUR_ADMIN_SECRET
import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { Header } from "@/components/Header";
import { AffiliateReport } from "@/components/AffiliateReport";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { AFFILIATES } from "@/lib/affiliates-config";
import { partnerKey } from "@/lib/affiliates";

export const metadata: Metadata = { title: "Dashibodi · Pata Kazi", robots: { index: false, follow: false } };

type SP = Promise<{ key?: string; days?: string }>;
const RANGES: [number, string][] = [[1, "Leo"], [7, "Siku 7"], [30, "Siku 30"], [90, "Siku 90"]];

async function AdminContent({ searchParams }: { searchParams: SP }) {
  const { key, days: d } = await searchParams;
  const secret = process.env.ADMIN_SECRET;
  if (!secret || key !== secret) {
    return <p className="rounded-2xl bg-white p-6 ring-1 ring-line">Ukurasa huu unahitaji ufunguo sahihi.</p>;
  }
  const days = RANGES.some(([n]) => String(n) === d) ? Number(d) : 7;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const k = encodeURIComponent(key);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-line">
          {RANGES.map(([n, label]) => (
            <Link
              key={n}
              href={`/admin?key=${k}&days=${n}`}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${n === days ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
            >
              {label}
            </Link>
          ))}
        </div>
        <a href={`/api/admin/subscribers?key=${k}`} className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
          <Download className="h-4 w-4" /> Pakua orodha ya mawasiliano (Excel/CSV)
        </a>
      </div>

      <AnalyticsDashboard days={days} />

      <h2 className="mb-4 mt-14 text-2xl font-extrabold tracking-tight">Washirika na kamisheni</h2>
      <div className="space-y-12">
        {Object.entries(AFFILIATES).map(([code, a]) => (
          <section key={code}>
            <h3 className="text-xl font-extrabold tracking-tight">{a.name}</h3>
            <div className="mt-3 space-y-2 rounded-2xl bg-white p-5 text-sm ring-1 ring-line">
              <p><span className="font-semibold">Kiungo cha kushiriki (kwa wafuasi wao):</span> <span className="font-mono">{origin}/{code}</span></p>
              <p className="break-all"><span className="font-semibold">Ukurasa wao wa ripoti (wape wao tu):</span> <span className="font-mono">{origin}/washirika/{code}?key={partnerKey(code)}</span></p>
            </div>
            <div className="mt-5"><AffiliateReport code={code} /></div>
          </section>
        ))}
      </div>
    </>
  );
}

export default function AdminPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <Header minimal />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight">Dashibodi</h1>
        <Suspense fallback={<p className="text-muted">Inapakia…</p>}>
          <AdminContent searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
