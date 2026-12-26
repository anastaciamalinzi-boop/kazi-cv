"use client";
import Link from "next/link";
import { ArrowRight, Check, Languages, ShieldCheck, Sparkles, Target } from "lucide-react";
import { Header } from "@/components/Header";
import { useLang } from "@/components/LangProvider";
import { CvDocument, MiniCv, TEMPLATES } from "@/components/CvDocument";
import { formatTZS, PRICES, SINGLE_PRICE } from "@/lib/pricing";
import { SAMPLE_EN, SAMPLE_PHOTO, SAMPLE_SW } from "@/lib/samples";
import { JobBoard } from "@/components/JobBoard";
import { JobAlerts } from "@/components/JobAlerts";
import { LogoMark } from "@/components/LogoMark";

const PAY_METHODS = [
  { name: "M-Pesa", color: "#e60000" },
  { name: "Mixx by Yas", color: "#1e40af" },
  { name: "Airtel Money", color: "#ed1c24" },
  { name: "HaloPesa", color: "#f97316" },
];

export default function Home() {
  const { d, lang } = useLang();
  const sample = lang === "sw" ? SAMPLE_SW : SAMPLE_EN;

  return (
    <>
      <Header />
      <main className="flex-1 bg-card">
        {/* HERO */}
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-14 text-center sm:pt-20">
          <p className="text-sm font-medium text-fg/70">
            Pata Ajira <span className="mx-2 text-line">|</span>
            <span className="text-brand">{d.hero.badge}</span>
          </p>
          <h1 className="mx-auto mt-5 max-w-4xl text-[42px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-6xl md:text-7xl">
            {d.hero.title1}{" "}
            {/* On phones and tablets the highlighted words may wrap onto two lines (the highlight follows each line). */}
            <span className="relative lg:inline-block lg:whitespace-nowrap">
              <span className="absolute inset-x-[-4px] bottom-[0.06em] hidden h-[0.32em] -rotate-1 rounded-full bg-accent/80 lg:block" aria-hidden />
              <span className="relative bg-[linear-gradient(transparent_64%,rgb(242_165_65/0.8)_64%,rgb(242_165_65/0.8)_94%,transparent_94%)] [box-decoration-break:clone] lg:bg-none">
                {d.hero.titleMark}
              </span>
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-fg/65">{d.hero.sub}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/tengeneza"
              className="group inline-flex items-center gap-2 rounded-full bg-fg px-7 py-3.5 font-semibold text-paper transition hover:bg-brand"
            >
              {d.hero.cta}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <a href="#designs" className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-semibold text-ink transition hover:brightness-95">
              {d.hero.cta2}
            </a>
          </div>
          <p className="mt-5 text-sm text-muted">
            {d.hero.from} <b className="text-fg">{formatTZS(SINGLE_PRICE)}</b> · {d.hero.note}
          </p>
        </section>

        {/* SHOWCASE */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0f1a17] via-[#123327] to-[#0b6e4f] px-4 pb-8 pt-10 sm:px-10 sm:pt-14">
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
            <div className="relative flex items-end justify-center gap-5">
              <div className="hidden -rotate-3 rounded-md shadow-2xl shadow-black/40 md:block">
                <MiniCv scale={0.34}><CvDocument cv={sample} lang={lang} template="modern" photo={SAMPLE_PHOTO} /></MiniCv>
              </div>
              <div className="z-10 rounded-md shadow-2xl shadow-black/50">
                <MiniCv scale={0.4} className="hidden sm:block"><CvDocument cv={sample} lang={lang} template="classic" photo={SAMPLE_PHOTO} /></MiniCv>
                <MiniCv scale={0.36} className="sm:hidden"><CvDocument cv={sample} lang={lang} template="classic" photo={SAMPLE_PHOTO} /></MiniCv>
              </div>
              <div className="hidden rotate-3 rounded-md shadow-2xl shadow-black/40 md:block">
                <MiniCv scale={0.34}><CvDocument cv={sample} lang={lang} template="minimal" /></MiniCv>
              </div>
            </div>
            <div className="relative mx-auto mt-8 flex max-w-md items-center gap-3 rounded-full bg-card px-5 py-3 text-left text-sm shadow-lg">
              <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">{d.showcase.label}</span>
              <span className="truncate font-medium text-fg/80">{d.showcase.target}</span>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="border-b border-line">
          <div className="mx-auto grid max-w-6xl grid-cols-2 px-4 md:grid-cols-4">
            {d.stats.map((s, i) => (
              <div key={i} className={`py-8 pr-4 md:py-10 ${i > 0 ? "md:border-l md:border-line md:pl-8" : ""} ${i % 2 === 1 ? "border-l border-line pl-4 md:pl-8" : ""}`}>
                <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{s.big}</p>
                <p className="mt-1.5 text-sm leading-snug text-muted">{s.small}</p>
              </div>
            ))}
          </div>
        </section>

        {/* JOBS */}
        <section id="jobs" className="scroll-mt-20 bg-soft py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{d.jobs.title}</h2>
              <p className="mt-4 text-lg text-muted">{d.jobs.sub}</p>
            </div>
            <div className="mt-8">
              <JobBoard limit={6} />
            </div>
            <div className="mt-10">
              <JobAlerts />
            </div>
          </div>
        </section>

        {/* HOW */}
        <section id="how" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="grid gap-4 md:grid-cols-[1fr_1fr] md:items-end">
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{d.how.title}</h2>
              <p className="text-lg text-muted md:text-right">{d.how.sub}</p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {d.how.steps.map((s, i) => (
                <div key={i} className="rounded-3xl bg-soft p-7">
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-[#b86e0a]">0{i + 1}</span>
                  <h3 className="mt-5 text-xl font-bold">{s.t}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* DESIGNS */}
        <section id="designs" className="scroll-mt-20 bg-soft py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{d.designs.title}</h2>
              <p className="mt-4 text-lg text-muted">{d.designs.sub}</p>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATES.map((tpl) => (
                <Link key={tpl} href="/tengeneza" className="group min-w-0 rounded-3xl bg-card p-4 transition hover:shadow-xl hover:shadow-ink/5 sm:p-5">
                  <div className="flex justify-center overflow-hidden rounded-2xl bg-soft2 px-3 pt-6 sm:px-6">
                    <div className="rounded-t-md shadow-lg transition group-hover:-translate-y-1">
                      <MiniCv scale={0.32}><CvDocument cv={sample} lang={lang} template={tpl} photo={tpl === "minimal" ? null : SAMPLE_PHOTO} /></MiniCv>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">{d.designs.names[tpl]}</h3>
                      <p className="text-sm text-muted">{d.designs.desc[tpl]}</p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-brand" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* WHY */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{d.why.title}</h2>
            <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
              {d.why.items.map((it, i) => {
                const Icon = [Sparkles, ShieldCheck, Target, Languages][i];
                return (
                  <div key={i} className="flex gap-4">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{it.t}</h3>
                      <p className="mt-1 leading-relaxed text-muted">{it.d}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="scroll-mt-20 bg-soft py-20">
          <div className="mx-auto max-w-4xl px-4">
            <div className="text-center">
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{d.pricing.title}</h2>
              <p className="mt-4 text-lg text-muted">{d.pricing.sub}</p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              <div className="flex flex-col rounded-3xl bg-card p-8">
                <h3 className="text-lg font-bold">{d.pricing.single}</h3>
                <p className="mt-1 text-sm text-muted">{d.pricing.singleNote}</p>
                <p className="mt-6 text-5xl font-extrabold tracking-tight">{formatTZS(SINGLE_PRICE)}</p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {d.pricing.includes.map((x) => (
                    <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{x}</li>
                  ))}
                </ul>
                <Link href="/tengeneza" className="mt-8 rounded-full bg-fg py-3.5 text-center font-semibold text-paper transition hover:bg-brand">
                  {d.pricing.choose}
                </Link>
              </div>
              <div className="relative flex flex-col rounded-3xl bg-ink p-8 text-white">
                <span className="absolute right-6 top-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-ink">{d.pricing.best}</span>
                <h3 className="text-lg font-bold">{d.pricing.pack}</h3>
                <p className="mt-1 pr-24 text-sm text-white/65">{d.pricing.packNote}</p>
                <p className="mt-6 text-5xl font-extrabold tracking-tight">{formatTZS(PRICES.pack10)}</p>
                <p className="mt-2 text-sm font-semibold text-accent">
                  {d.pricing.save} · {formatTZS(PRICES.pack10 / 10)} {d.pricing.perCv}
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm text-white/85">
                  {d.pricing.includes.map((x) => (
                    <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{x}</li>
                  ))}
                </ul>
                <Link href="/tengeneza?plan=pack10" className="mt-8 rounded-full bg-white py-3.5 text-center font-semibold text-ink transition hover:bg-accent">
                  {d.pricing.choose}
                </Link>
              </div>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
              <span className="mr-1 text-sm font-medium text-muted">{d.pricing.payWith}</span>
              {PAY_METHODS.map((m) => (
                <span key={m.name} className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold ring-1 ring-line">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />
                  {m.name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-3xl px-4">
            <h2 className="text-center text-4xl font-extrabold tracking-tight sm:text-5xl">{d.faq.title}</h2>
            <div className="mt-10 divide-y divide-line border-y border-line">
              {d.faq.items.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                    {f.q}
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-soft text-xl text-muted transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 pr-12 leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="px-4 pb-20">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-ink px-6 py-14 text-center text-white sm:py-20">
            <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-brand/40 blur-3xl" />
            <LogoMark size={56} className="relative mx-auto mb-6" />
            <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-5xl">{d.final.title}</h2>
            <p className="relative mt-4 text-lg text-white/70">{d.final.sub}</p>
            <Link href="/tengeneza" className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-semibold text-ink hover:brightness-95">
              {d.hero.cta} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
