"use client";
import Link from "next/link";
import { ArrowRight, Check, FileText, Languages, ShieldCheck, Smartphone, Sparkles, Target, Timer } from "lucide-react";
import { Header, Logo } from "@/components/Header";
import { useLang } from "@/components/LangProvider";
import { formatTZS, PRICES } from "@/lib/pricing";

export default function Home() {
  const { d } = useLang();
  return (
    <>
      <Header />
      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-brand-soft blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 md:grid-cols-[1.1fr_1fr] md:pt-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-3 py-1 text-xs font-semibold text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" /> {d.hero.badge}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
                {d.hero.title1}
                <br />
                <span className="text-brand">{d.hero.title2}</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{d.hero.sub}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/tengeneza"
                  className="group inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-dark"
                >
                  {d.hero.cta}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
                <a href="#pricing" className="rounded-full border border-line bg-white px-6 py-3.5 font-semibold hover:border-ink/30">
                  {d.hero.cta2}
                </a>
              </div>
              <ul className="mt-8 grid gap-2.5 text-sm text-muted sm:grid-cols-1">
                <li className="flex items-center gap-2"><Smartphone className="h-4 w-4 text-brand" />{d.hero.trust1}</li>
                <li className="flex items-center gap-2"><Timer className="h-4 w-4 text-brand" />{d.hero.trust2}</li>
                <li className="flex items-center gap-2"><FileText className="h-4 w-4 text-brand" />{d.hero.trust3}</li>
              </ul>
            </div>
            <HeroVisual />
          </div>
        </section>

        {/* HOW */}
        <section id="how" className="border-y border-line bg-white py-20">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-3xl font-extrabold tracking-tight">{d.how.title}</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {d.how.steps.map((s, i) => (
                <div key={i} className="rounded-2xl border border-line p-6">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</div>
                  <h3 className="mt-5 text-lg font-bold">{s.t}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHY */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-3xl font-extrabold tracking-tight">{d.why.title}</h2>
            <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
              {d.why.items.map((it, i) => {
                const Icon = [Sparkles, ShieldCheck, Target, Languages][i];
                return (
                  <div key={i} className="flex gap-4">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold">{it.t}</h3>
                      <p className="mt-1 leading-relaxed text-muted">{it.d}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="border-y border-line bg-white py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-extrabold tracking-tight">{d.pricing.title}</h2>
              <p className="mt-3 text-muted">{d.pricing.sub}</p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              <PriceCard title={d.pricing.sw} price={PRICES.single.sw} note={d.pricing.perCv} href="/tengeneza?lang=sw" />
              <PriceCard title={d.pricing.both} price={PRICES.single.both} note={d.pricing.bothNote} href="/tengeneza?lang=both" tag={d.pricing.popular} />
              <PriceCard title={d.pricing.en} price={PRICES.single.en} note={d.pricing.perCv} href="/tengeneza?lang=en" />
              <PriceCard title={d.pricing.pack} price={PRICES.pack10} note={d.pricing.packNote} href="/tengeneza?plan=pack10" tag={d.pricing.best} dark />
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {d.pricing.includes.map((x) => (
                <li key={x} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-brand" />{x}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20">
          <div className="mx-auto max-w-3xl px-4">
            <h2 className="text-3xl font-extrabold tracking-tight">{d.faq.title}</h2>
            <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-white">
              {d.faq.items.map((f) => (
                <details key={f.q} className="group p-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                    {f.q}
                    <span className="ml-4 text-xl text-muted transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
            <div className="mt-12 rounded-3xl bg-ink p-8 text-center text-white sm:p-12">
              <h3 className="text-2xl font-extrabold sm:text-3xl">{d.hero.title1} {d.hero.title2}</h3>
              <Link href="/tengeneza" className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold text-ink hover:brightness-95">
                {d.hero.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-muted sm:flex-row">
          <Logo />
          <p>© 2026 KaziCV · {d.footer}</p>
        </div>
      </footer>
    </>
  );
}

function PriceCard(props: { title: string; price: number; note: string; href: string; tag?: string; dark?: boolean }) {
  const { d } = useLang();
  return (
    <div className={`relative flex flex-col rounded-2xl border p-6 ${props.dark ? "border-ink bg-ink text-white" : "border-line bg-paper"}`}>
      {props.tag && (
        <span className={`absolute -top-3 left-6 rounded-full px-3 py-1 text-xs font-bold ${props.dark ? "bg-accent text-ink" : "bg-brand text-white"}`}>
          {props.tag}
        </span>
      )}
      <h3 className="font-semibold">{props.title}</h3>
      <p className="mt-4 text-3xl font-extrabold tracking-tight">{formatTZS(props.price)}</p>
      <p className={`mt-2 flex-1 text-sm ${props.dark ? "text-white/70" : "text-muted"}`}>{props.note}</p>
      <Link
        href={props.href}
        className={`mt-6 rounded-full py-2.5 text-center text-sm font-semibold transition ${
          props.dark ? "bg-white text-ink hover:bg-accent" : "border border-ink/15 bg-white hover:border-brand hover:text-brand"
        }`}
      >
        {d.pricing.choose}
      </Link>
    </div>
  );
}

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* Old CV, faded behind */}
      <div className="absolute -left-6 top-8 hidden w-[78%] rotate-[-6deg] rounded-xl border border-line bg-white p-5 opacity-60 shadow-sm sm:block">
        <div className="h-3 w-24 rounded bg-gray-300" />
        <div className="mt-4 space-y-2">
          {[90, 70, 85, 60, 75, 50, 80].map((w, i) => (
            <div key={i} className="h-2 rounded bg-gray-200" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      {/* New CV */}
      <div className="relative ml-auto w-[88%] rotate-[2deg] rounded-xl border border-line bg-white p-6 font-doc shadow-2xl shadow-ink/10">
        <div className="border-b-2 border-brand pb-3">
          <p className="text-lg font-bold">Asha J. Mwakyusa</p>
          <p className="text-xs font-semibold text-brand">Mhasibu · CPA(T)</p>
          <p className="mt-1 text-[10px] text-muted">Dar es Salaam · 0712 345 678 · asha@email.com</p>
        </div>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-brand">Wasifu</p>
        <p className="mt-1 text-[10.5px] leading-snug text-ink/80">
          Mhasibu mwenye uzoefu wa miaka 3 katika kuandaa taarifa za fedha, kusimamia malipo na kuhakikisha kodi inalipwa kwa wakati.
        </p>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-brand">Uzoefu wa Kazi</p>
        <p className="mt-1 text-[11px] font-semibold">Mhasibu Msaidizi · ABC Ltd</p>
        <ul className="mt-1 space-y-1 text-[10px] text-ink/75">
          <li>• Niliandaa ripoti za fedha za kila mwezi kwa wakati kwa miezi 24 mfululizo</li>
          <li>• Nilipunguza muda wa kufunga hesabu kutoka siku 10 hadi 6</li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-1">
          {["Excel", "QuickBooks", "IFRS", "TRA e-Filing"].map((s) => (
            <span key={s} className="rounded bg-brand-soft px-1.5 py-0.5 text-[9px] font-semibold text-brand">{s}</span>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-5 left-2 flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold shadow-lg">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-white"><Check className="h-3 w-3" /></span>
        CV + Cover letter
      </div>
    </div>
  );
}
