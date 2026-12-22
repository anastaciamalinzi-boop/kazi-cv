// The owner's analytics dashboard (server component, shown on /admin).
import { connection } from "next/server";
import { getAnalytics } from "@/lib/analytics";
import { listSubscribers } from "@/lib/subscribers";
import { AFFILIATES, commissionFor, isAffiliate } from "@/lib/affiliates-config";
import { formatTZS } from "@/lib/pricing";
import type { AdminDict } from "@/lib/admin-i18n";

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
const num = (n: number) => n.toLocaleString("en-US");

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-card p-6 ring-1 ring-line ${className}`}>
      <h2 className="mb-4 text-lg font-extrabold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Table({ rows, head, empty }: { head: string[]; rows: (string | number)[][]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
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

export async function AnalyticsDashboard({ days, L }: { days: number; L: AdminDict }) {
  await connection(); // always show live numbers
  const [a, subs] = await Promise.all([getAnalytics(days), listSubscribers()]);
  const u = a.unique;
  const gross = a.paidInRange.reduce((n, o) => n + o.amount, 0);
  const partnerOwed = a.paidInRange.reduce((n, o) => n + (isAffiliate(o.ref) ? commissionFor(o.ref, o.plan, o.amount) : 0), 0);
  const fromPartners = a.paidInRange.filter((o) => isAffiliate(o.ref));

  const counts = [u.visitors, u.builder_start, u.cv_added, u.target_set, u.preview_viewed, u.order_created, u.paid, u.cv_ready];
  const funnel: [string, number][] = L.funnel.map((label, i) => [label, counts[i] ?? 0]);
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
  const names = L.templateNames;
  const statusLabel = L.status;
  const E = L.noData;

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          [L.visitors, num(u.visitors ?? 0)],
          [L.pageViews, num(a.events.page_view ?? 0)],
          [L.sawPreview, num(u.preview_viewed ?? 0)],
          [L.sales, num(a.paidInRange.length)],
          [L.revenue, formatTZS(gross)],
          [L.conversion, pct(u.paid ?? 0, u.visitors ?? 0)],
        ].map(([l, v], i) => (
          <div key={l} className={`rounded-2xl p-4 ${i === 4 ? "bg-ink text-white" : "bg-card ring-1 ring-line"}`}>
            <p className={`text-[11px] font-semibold uppercase tracking-wider ${i === 4 ? "text-white/60" : "text-muted"}`}>{l}</p>
            <p className="mt-1.5 text-2xl font-extrabold tracking-tight">{v}</p>
          </div>
        ))}
      </div>

      {/* Revenue split */}
      <Card title={L.split}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-paper p-4"><p className="text-xs text-muted">{L.allRevenue}</p><p className="text-xl font-extrabold">{formatTZS(gross)}</p></div>
          <div className="rounded-2xl bg-paper p-4"><p className="text-xs text-muted">{L.partnerCommission(fromPartners.length)}</p><p className="text-xl font-extrabold">{formatTZS(partnerOwed)}</p></div>
          <div className="rounded-2xl bg-brand-soft p-4"><p className="text-xs text-brand">{L.yourShare}</p><p className="text-xl font-extrabold text-brand">{formatTZS(gross - partnerOwed)}</p></div>
        </div>
        <p className="mt-3 text-xs text-muted">{L.beforeFees}</p>
      </Card>

      {/* Funnel */}
      <Card title={L.funnelTitle}>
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
                {i > 0 && lost > 0 && <p className="mt-0.5 text-[11px] text-red-600">{L.droppedOff(num(lost), pct(lost, prev))}</p>}
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted">
          {L.downloads(num(u.download_pdf ?? 0), num(u.download_word ?? 0), num(u.job_click ?? 0))}
        </p>
      </Card>

      {/* Daily */}
      <Card title={L.daily}>
        <div className="flex h-40 items-end gap-1">
          {a.daily.map((d) => (
            <div key={d.day} className="group relative flex flex-1 flex-col items-center justify-end" title={L.dailyTip(d.day, d.visitors, d.sales)}>
              {d.sales > 0 && <span className="mb-0.5 text-[10px] font-bold text-brand">{d.sales}</span>}
              <div className="w-full rounded-t bg-brand/70" style={{ height: `${Math.max(2, (d.visitors / maxDaily) * 120)}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-muted">
          <span>{a.dayList[0]}</span>
          <span>{L.dailyLegend}</span>
          <span>{a.dayList[a.dayList.length - 1]}</span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={L.sourcesTitle}>
          <Table empty={E} head={[L.source, L.visits, L.sales]} rows={sorted(a.sources).map(([s, n]) => [s, num(n), salesBySource[s] ?? 0])} />
        </Card>
        <Card title={L.devicesTitle}>
          <Table empty={E} head={[L.device, L.visits]} rows={sorted(a.devices).map(([d, n]) => [d === "mobile" ? L.mobile : d === "desktop" ? L.desktop : d, num(n)])} />
        </Card>
        <Card title={L.productsTitle}>
          <Table
            empty={E}
            head={[L.product, L.sales, L.revenue]}
            rows={[
              [L.single, paidSingles.length, formatTZS(paidSingles.reduce((n, o) => n + o.amount, 0))],
              [L.pack, paidPacks.length, formatTZS(paidPacks.reduce((n, o) => n + o.amount, 0))],
            ]}
          />
          <p className="mt-3 text-xs text-muted">
            {L.langLine(langCount("sw"), langCount("en"), langCount("both"), pct(a.paidInRange.filter((o) => o.photo).length, a.paidInRange.length))}
          </p>
          {templateDownloads.length > 0 && (
            <p className="mt-1 text-xs text-muted">{L.templates}: {templateDownloads.map(([t, n]) => `${names[t] ?? t} ${n}`).join(" · ")}</p>
          )}
        </Card>
        <Card title={L.customersTitle}>
          <Table
            empty={E}
            head={["", ""]}
            rows={[
              [L.paidCustomers, num(a.customers.total)],
              [L.repeat, `${num(a.customers.repeat)} (${pct(a.customers.repeat, a.customers.total)})`],
              [L.upgraded, num(a.customers.upgraded)],
              [L.lifetime, formatTZS(a.customers.lifetimeRevenue)],
              [L.average, formatTZS(a.customers.total ? Math.round(a.customers.lifetimeRevenue / a.customers.total) : 0)],
            ]}
          />
        </Card>
        <Card title={L.pagesTitle}>
          <Table empty={E} head={[L.page, L.times]} rows={sorted(a.paths).slice(0, 10).map(([p, n]) => [p, num(n)])} />
        </Card>
        <Card title={L.contactsTitle}>
          <p className="text-3xl font-extrabold">{num(subs.length)}</p>
          <p className="text-sm text-muted">
            {L.contactsLine(subs.filter((s) => s.source === "job_alerts").length, subs.filter((s) => s.source === "checkout").length, subs.filter((s) => s.email).length)}
          </p>
        </Card>
      </div>

      <Card title={L.ordersTitle}>
        <Table
          empty={E}
          head={L.orderHead}
          rows={a.recentOrders.map((o) => [
            new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam", dateStyle: "short", timeStyle: "short" }),
            o.id.slice(0, 8),
            o.plan === "pack10" ? L.packShort : L.single,
            o.language,
            formatTZS(o.amount),
            `${statusLabel[o.status] ?? o.status}${o.demo ? ` (${L.test})` : ""}`,
            isAffiliate(o.ref) ? AFFILIATES[o.ref].name : o.source,
            o.phoneMasked,
          ])}
        />
      </Card>
    </div>
  );
}
