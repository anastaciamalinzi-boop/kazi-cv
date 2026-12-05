// Sales and commission report for one partner (used on the admin page and the partner's own page).
import { AFFILIATES, COST_DEDUCTION } from "@/lib/affiliates-config";
import { getStats } from "@/lib/affiliates";
import { formatTZS } from "@/lib/pricing";

const monthName = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  const names = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];
  return `${names[m - 1]} ${y}`;
};

export async function AffiliateReport({ code }: { code: string }) {
  const a = AFFILIATES[code];
  const { clicks, sales } = await getStats(code);
  const real = sales.filter((s) => !s.test);
  const tests = sales.length - real.length;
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
          ["Waliobofya kiungo", clicks.toLocaleString("en-US")],
          ["Mauzo yaliyolipwa", real.length.toLocaleString("en-US")],
          ["Thamani ya mauzo", formatTZS(total)],
          ["Kamisheni", formatTZS(commission)],
        ].map(([label, value], i) => (
          <div key={label} className={`rounded-2xl p-5 ${i === 3 ? "bg-ink text-white" : "bg-white ring-1 ring-line"}`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${i === 3 ? "text-white/60" : "text-muted"}`}>{label}</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted">
        Kamisheni = {Math.round(a.commission * 100)}% ya kila mauzo baada ya kutoa TZS {COST_DEDUCTION.single.toLocaleString("en-US")} ya gharama (AI, hosting n.k.).
      </p>

      <h3 className="mt-8 font-bold">Kwa mwezi</h3>
      {monthRows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Bado hakuna mauzo yaliyolipwa.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Mwezi</th><th className="px-4 py-3">Mauzo</th><th className="px-4 py-3">Thamani</th><th className="px-4 py-3">Kamisheni</th></tr>
            </thead>
            <tbody>
              {monthRows.map(([ym, m]) => (
                <tr key={ym} className="border-t border-line">
                  <td className="px-4 py-3 font-semibold">{monthName(ym)}</td>
                  <td className="px-4 py-3">{m.count}</td>
                  <td className="px-4 py-3">{formatTZS(m.total)}</td>
                  <td className="px-4 py-3 font-bold">{formatTZS(m.commission)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="mt-8 font-bold">Mauzo ya hivi karibuni</h3>
      {real.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Hakuna bado.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">Tarehe</th><th className="px-4 py-3">Oda</th><th className="px-4 py-3">Bei</th><th className="px-4 py-3">Kamisheni</th></tr>
            </thead>
            <tbody>
              {[...real].reverse().slice(0, 50).map((s) => (
                <tr key={s.orderId} className="border-t border-line">
                  <td className="px-4 py-3">{new Date(s.paidAt).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.orderId.slice(0, 6)}…</td>
                  <td className="px-4 py-3">{formatTZS(s.amount)}</td>
                  <td className="px-4 py-3 font-semibold">{formatTZS(s.commission)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tests > 0 && <p className="mt-3 text-xs text-muted">Pia kuna mauzo {tests} ya majaribio (demo) ambayo hayahesabiwi.</p>}
    </div>
  );
}
