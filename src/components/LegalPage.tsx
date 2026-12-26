"use client";
// Shows the Privacy Policy or Terms of Use in the visitor's language.
import { useLang } from "./LangProvider";
import { LEGAL_UPDATED, PRIVACY, TERMS } from "@/lib/legal";
import { waDisplay } from "@/lib/contact";

export function LegalPage({ doc }: { doc: "privacy" | "terms" }) {
  const { lang, d } = useLang();
  const D = (doc === "privacy" ? PRIVACY : TERMS)[lang];
  const wa = waDisplay() || d.legalFooter.helpButton;
  const fill = (s: string) => s.replaceAll("{wa}", wa);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{D.title}</h1>
      <p className="mt-2 text-sm text-muted">{d.legalFooter.updated}: {LEGAL_UPDATED[lang]}</p>
      <p className="mt-6 text-lg leading-relaxed text-fg/85">{fill(D.intro)}</p>
      {D.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-xl font-bold">{s.h}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-fg/85 marker:text-brand">
            {s.p.map((p, i) => <li key={i}>{fill(p)}</li>)}
          </ul>
        </section>
      ))}
    </main>
  );
}
