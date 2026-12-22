// Sales and commission report for one partner (used on the admin page and the partner's own page).
import { AFFILIATES, COST_DEDUCTION } from "@/lib/affiliates-config";
import { getStats } from "@/lib/affiliates";
import { formatTZS } from "@/lib/pricing";
import type { AdminDict } from "@/lib/admin-i18n";

const monthName = (ym: string, names: string[]) => {
  const [y, m] = ym.split("-").map(Number);
  return `${names[m - 1]} ${y}`;
};

// manage: on the owner's dashboard, show buttons to remove a wrongly counted sale (not shown to the partner).
export async function AffiliateReport({ code, L, manage }: { code: string; L: AdminDict; manage?: (orderId: string, removed: boolean) => React.ReactNode }) {
  const a = AFFILIATES[code];
  const { clicks, sales } = await getStats(code);
  const real = sales.filter((s) => !s.test && !s.removed);
  const tests = sales.filter((s) => s.test).length;
  const removedCount = sales.filter((s) => !s.test && s.removed).length;
  const listed = manage ? sales.filter((s) => !s.test) : real;
  const total = real.reduce((n, s) => n + s.amount, 0);
  const commission = real.reduce((n, s) => n + s.commission, 0);

  const months = new Map<string, { count: number; total: number; commission: number }>();
  for (const s of real) {
    const ym = new Date(s.paidAt + 3 * 3_600_000).toISOString().slice(0, 7); // Tanzania time (UTC+3)
    const m = months.get(ym) ?? { count: 0, total: 0, commission: 0 };
    m.count++;
    m.total += s.amount;
    m.commission += s.commission;
    months.set(ym, m);
  }
  const monthRows = [...months.entries()].sort((x, y) => y[0].localeCompare(x[0]));

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [L.clicks, clicks.toLocaleString("en-US")],
          [L.paidSales, real.length.toLocaleString("en-US")],
          [L.salesValue, formatTZS(total)],
          [L.commission, formatTZS(commission)],
        ].map(([label, value], i) => (
          <div key={label} className={`rounded-2xl p-5 ${i === 3 ? "bg-ink text-white" : "bg-card ring-1 ring-line"}`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${i === 3 ? "text-white/60" : "text-muted"}`}>{label}</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted">
        {L.commissionRule(Math.round(a.commission * 100), formatTZS(COST_DEDUCTION.single))}
      </p>

      <h3 className="mt-8 font-bold">{L.byMonth}</h3>
      {monthRows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{L.noSales}</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-card ring-1 ring-line">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">{L.month}</th><th className="px-4 py-3">{L.sales}</th><th className="px-4 py-3">{L.value}</th><th className="px-4 py-3">{L.commission}</th></tr>
            </thead>
            <tbody>
              {monthRows.map(([ym, m]) => (
                <tr key={ym} className="border-t border-line">
                  <td className="px-4 py-3 font-semibold">{monthName(ym, L.months)}</td>
                  <td className="px-4 py-3">{m.count}</td>
                  <td className="px-4 py-3">{formatTZS(m.total)}</td>
                  <td className="px-4 py-3 font-bold">{formatTZS(m.commission)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="mt-8 font-bold">{L.recentSales}</h3>
      {listed.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{L.none}</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-card ring-1 ring-line">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">{L.date}</th><th className="px-4 py-3">{L.order}</th><th className="px-4 py-3">{L.price}</th><th className="px-4 py-3">{L.commission}</th>{manage && <th className="px-4 py-3" />}</tr>
            </thead>
            <tbody>
              {[...listed].reverse().slice(0, 50).map((s) => (
                <tr key={s.orderId} className={`border-t border-line ${s.removed ? "text-muted line-through" : ""}`}>
                  <td className="px-4 py-3">{new Date(s.paidAt).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.orderId.slice(0, 6)}…</td>
                  <td className="px-4 py-3">{formatTZS(s.amount)}</td>
                  <td className="px-4 py-3 font-semibold">{formatTZS(s.commission)}</td>
                  {manage && <td className="px-4 py-3 text-right">{manage(s.orderId, !s.removed)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {removedCount > 0 && <p className="mt-3 text-xs text-muted">{L.removedNote(removedCount)}</p>}
      {tests > 0 && <p className="mt-3 text-xs text-muted">{L.testSales(tests)}</p>}
    </div>
  );
}
