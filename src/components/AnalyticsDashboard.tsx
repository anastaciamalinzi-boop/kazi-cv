// The owner's analytics dashboard (server component, shown on /admin).
import { connection } from "next/server";
import { getAnalytics } from "@/lib/analytics";
import { listSubscribers } from "@/lib/subscribers";
import { AFFILIATES, commissionFor, isAffiliate } from "@/lib/affiliates-config";
import { formatTZS } from "@/lib/pricing";

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
const num = (n: number) => n.toLocaleString("en-US");

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-6 ring-1 ring-line ${className}`}>
      <h2 className="mb-4 text-lg font-extrabold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Table({ rows, head }: { head: string[]; rows: (string | number)[][] }) {
  if (!rows.length) return <p className="text-sm text-muted">Bado hakuna data.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-[11px] uppercase tracking-wider text-muted">
          <tr>{head.map((h, i) => <th key={i} className="py-2 pr-4 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((c, j) => <td key={j} className={`py-2 pr-4 ${j === 0 ? "font-medium" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const sorted = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);

export async function AnalyticsDashboard({ days }: { days: number }) {
  await connection(); // always show live numbers
  const [a, subs] = await Promise.all([getAnalytics(days), listSubscribers()]);
  const u = a.unique;
  const gross = a.paidInRange.reduce((n, o) => n + o.amount, 0);
  const partnerOwed = a.paidInRange.reduce((n, o) => n + (isAffiliate(o.ref) ? commissionFor(o.ref, o.plan, o.amount) : 0), 0);
  const fromPartners = a.paidInRange.filter((o) => isAffiliate(o.ref));

  const funnel: [string, number][] = [
    ["Wageni (watu tofauti)", u.visitors ?? 0],
    ["Walifungua ukurasa wa kutengeneza CV", u.builder_start ?? 0],
    ["Waliweka CV yao", u.cv_added ?? 0],
    ["Walichagua kazi wanayoomba", u.target_set ?? 0],
    ["Waliona Wasifu wao bure", u.preview_viewed ?? 0],
    ["Walibofya kulipa", u.order_created ?? 0],
    ["Walilipa", u.paid ?? 0],
    ["CV iliandikwa", u.cv_ready ?? 0],
  ];
  const top = Math.max(1, funnel[0][1]);

  const maxDaily = Math.max(1, ...a.daily.map((d) => d.visitors));
  const paidSingles = a.paidInRange.filter((o) => o.plan === "single");
  const paidPacks = a.paidInRange.filter((o) => o.plan === "pack10");
  const langCount = (l: string) => a.paidInRange.filter((o) => o.language === l).length;
  const salesBySource: Record<string, number> = {};
  for (const o of a.paidInRange) salesBySource[o.source] = (salesBySource[o.source] ?? 0) + 1;
  const templateDownloads = Object.entries(a.details)
    .filter(([k]) => k.startsWith("download_pdf|template="))
    .map(([k, v]) => [k.split("=")[1], v] as [string, number]);
  const names: Record<string, string> = { classic: "Kawaida", modern: "Kisasa", minimal: "Rahisi" };
  const statusLabel: Record<string, string> = { paid: "Imelipwa", pending: "Inasubiri", failed: "Imeshindwa" };

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          ["Wageni", num(u.visitors ?? 0)],
          ["Kurasa zilizotazamwa", num(a.events.page_view ?? 0)],
          ["Walioona Wasifu bure", num(u.preview_viewed ?? 0)],
          ["Mauzo", num(a.paidInRange.length)],
          ["Mapato", formatTZS(gross)],
          ["Wageni → wanunuzi", pct(u.paid ?? 0, u.visitors ?? 0)],
        ].map(([l, v], i) => (
          <div key={l} className={`rounded-2xl p-4 ${i === 4 ? "bg-ink text-white" : "bg-white ring-1 ring-line"}`}>
            <p className={`text-[11px] font-semibold uppercase tracking-wider ${i === 4 ? "text-white/60" : "text-muted"}`}>{l}</p>
            <p className="mt-1.5 text-2xl font-extrabold tracking-tight">{v}</p>
          </div>
        ))}
      </div>

      {/* Revenue split */}
      <Card title="Mgawanyo wa mapato">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-paper p-4"><p className="text-xs text-muted">Mapato yote</p><p className="text-xl font-extrabold">{formatTZS(gross)}</p></div>
          <div className="rounded-2xl bg-paper p-4"><p className="text-xs text-muted">Kamisheni ya washirika ({fromPartners.length} mauzo)</p><p className="text-xl font-extrabold">{formatTZS(partnerOwed)}</p></div>
          <div className="rounded-2xl bg-brand-soft p-4"><p className="text-xs text-brand">Sehemu yako</p><p className="text-xl font-extrabold text-brand">{formatTZS(gross - partnerOwed)}</p></div>
        </div>
        <p className="mt-3 text-xs text-muted">Kabla ya ada za Snippe na gharama za Claude.</p>
      </Card>

      {/* Funnel */}
      <Card title="Safari ya mteja: wanaishia wapi?">
        <div className="space-y-2.5">
          {funnel.map(([label, n], i) => {
            const prev = i > 0 ? funnel[i - 1][1] : n;
            const lost = i > 0 && prev > 0 ? Math.max(0, prev - n) : 0;
            return (
              <div key={label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{i + 1}. {label}</span>
                  <span className="shrink-0 font-bold">
                    {num(n)} <span className="font-normal text-muted">({pct(n, top)})</span>
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(n / top) * 100}%` }} />
                </div>
                {i > 0 && lost > 0 && <p className="mt-0.5 text-[11px] text-red-600">{num(lost)} waliishia hatua iliyotangulia ({pct(lost, prev)})</p>}
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted">
          Walipakua: PDF {num(u.download_pdf ?? 0)} · Word {num(u.download_word ?? 0)} · Walibofya &quot;Tengeneza CV kwa kazi hii&quot;: {num(u.job_click ?? 0)}
        </p>
      </Card>

      {/* Daily */}
      <Card title="Kila siku">
        <div className="flex h-40 items-end gap-1">
          {a.daily.map((d) => (
            <div key={d.day} className="group relative flex flex-1 flex-col items-center justify-end" title={`${d.day}: wageni ${d.visitors}, mauzo ${d.sales}`}>
              {d.sales > 0 && <span className="mb-0.5 text-[10px] font-bold text-brand">{d.sales}</span>}
              <div className="w-full rounded-t bg-brand/70" style={{ height: `${Math.max(2, (d.visitors / maxDaily) * 120)}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-muted">
          <span>{a.dayList[0]}</span>
          <span>Urefu = wageni · Namba ya kijani = mauzo</span>
          <span>{a.dayList[a.dayList.length - 1]}</span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Wanatoka wapi">
          <Table head={["Chanzo", "Ziara", "Mauzo"]} rows={sorted(a.sources).map(([s, n]) => [s, num(n), salesBySource[s] ?? 0])} />
        </Card>
        <Card title="Simu au kompyuta">
          <Table head={["Kifaa", "Ziara"]} rows={sorted(a.devices).map(([d, n]) => [d === "mobile" ? "Simu" : d === "desktop" ? "Kompyuta" : d, num(n)])} />
        </Card>
        <Card title="Bidhaa">
          <Table
            head={["Bidhaa", "Mauzo", "Mapato"]}
            rows={[
              ["CV moja", paidSingles.length, formatTZS(paidSingles.reduce((n, o) => n + o.amount, 0))],
              ["Kifurushi cha CV 10", paidPacks.length, formatTZS(paidPacks.reduce((n, o) => n + o.amount, 0))],
            ]}
          />
          <p className="mt-3 text-xs text-muted">
            Lugha: Kiswahili {langCount("sw")} · Kiingereza {langCount("en")} · Zote mbili {langCount("both")} · Wenye picha:{" "}
            {pct(a.paidInRange.filter((o) => o.photo).length, a.paidInRange.length)}
          </p>
          {templateDownloads.length > 0 && (
            <p className="mt-1 text-xs text-muted">Muundo uliopakuliwa: {templateDownloads.map(([t, n]) => `${names[t] ?? t} ${n}`).join(" · ")}</p>
          )}
        </Card>
        <Card title="Wateja (tangu mwanzo)">
          <Table
            head={["", ""]}
            rows={[
              ["Wateja waliolipa", num(a.customers.total)],
              ["Walionunua zaidi ya mara moja", `${num(a.customers.repeat)} (${pct(a.customers.repeat, a.customers.total)})`],
              ["Walinunua CV moja kisha kifurushi", num(a.customers.upgraded)],
              ["Mapato yote tangu mwanzo", formatTZS(a.customers.lifetimeRevenue)],
              ["Wastani kwa mteja", formatTZS(a.customers.total ? Math.round(a.customers.lifetimeRevenue / a.customers.total) : 0)],
            ]}
          />
        </Card>
        <Card title="Kurasa zinazotembelewa zaidi">
          <Table head={["Ukurasa", "Mara"]} rows={sorted(a.paths).slice(0, 10).map(([p, n]) => [p, num(n)])} />
        </Card>
        <Card title="Orodha ya mawasiliano">
          <p className="text-3xl font-extrabold">{num(subs.length)}</p>
          <p className="text-sm text-muted">
            wamekubali kupokea ujumbe · kutoka &quot;Nafasi za kazi&quot;: {subs.filter((s) => s.source === "job_alerts").length} · kutoka malipo:{" "}
            {subs.filter((s) => s.source === "checkout").length} · wenye barua pepe: {subs.filter((s) => s.email).length}
          </p>
        </Card>
      </div>

      <Card title="Oda za hivi karibuni">
        <Table
          head={["Muda", "Oda", "Bidhaa", "Lugha", "Bei", "Hali", "Chanzo", "Simu"]}
          rows={a.recentOrders.map((o) => [
            new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam", dateStyle: "short", timeStyle: "short" }),
            o.id.slice(0, 8),
            o.plan === "pack10" ? "Kifurushi" : "CV moja",
            o.language,
            formatTZS(o.amount),
            `${statusLabel[o.status] ?? o.status}${o.demo ? " (majaribio)" : ""}`,
            isAffiliate(o.ref) ? AFFILIATES[o.ref].name : o.source,
            o.phoneMasked,
          ])}
        />
      </Card>
    </div>
  );
}
