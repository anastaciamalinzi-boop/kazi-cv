"use client";
// Job alerts sign-up: builds your WhatsApp/SMS/email contact list, with each person's consent.
import { useState } from "react";
import { BellRing, Check, Loader2 } from "lucide-react";
import { useLang } from "./LangProvider";
import { INDUSTRIES } from "@/lib/i18n";
import { REGIONS } from "@/lib/regions";
import { track } from "@/lib/track-client";

const field =
  "w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10";

export function JobAlerts() {
  const { d, lang } = useLang();
  const A = d.alerts;
  const [f, setF] = useState({ phone: "", email: "", industry: "", region: "", consent: false });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setErr(null);
    if (!f.consent) return setErr(A.needConsent);
    setState("busy");
    const res = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, lang }),
    }).catch(() => null);
    if (!res?.ok) {
      setState("idle");
      return setErr(A.badPhone);
    }
    track("alert_signup", { industry: f.industry.slice(0, 40) || "any" });
    setState("done");
  }

  return (
    <div className="rounded-3xl bg-ink p-6 text-white sm:p-8">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-accent">
          <BellRing className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-xl font-extrabold tracking-tight">{A.title}</h3>
          <p className="mt-1 text-sm text-white/70">{A.sub}</p>
        </div>
      </div>
      {state === "done" ? (
        <p className="mt-6 flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 font-semibold">
          <Check className="h-5 w-5 text-accent" /> {A.done}
        </p>
      ) : (
        <div className="mt-6 grid gap-2.5 text-ink sm:grid-cols-2">
          <input className={field} inputMode="tel" placeholder={A.phone} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <input className={field} type="email" placeholder={A.email} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <select className={field} value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })}>
            <option value="">{A.anyIndustry}</option>
            {INDUSTRIES.map((i) => <option key={i.en} value={i.en}>{i[lang]}</option>)}
          </select>
          <select className={field} value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>
            <option value="">{A.anyRegion}</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-white/75 sm:col-span-2">
            <input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[#f2a541]" />
            {A.consent}
          </label>
          {err && <p className="text-sm text-red-300 sm:col-span-2">{err}</p>}
          <button
            onClick={submit}
            disabled={state === "busy"}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-ink hover:brightness-95 disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
          >
            {state === "busy" && <Loader2 className="h-4 w-4 animate-spin" />} {A.submit}
          </button>
        </div>
      )}
    </div>
  );
}
