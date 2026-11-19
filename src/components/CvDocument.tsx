// The finished CV laid out as an A4 page. Same layout is used on screen and in the PDF.
import type { CV } from "@/lib/cv-schema";
import { cvLabels } from "@/lib/i18n";
import type { Lang } from "@/lib/pricing";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className="mb-2 border-b border-[#d7e3dd] pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CvDocument({ cv, lang }: { cv: CV; lang: Lang }) {
  const L = cvLabels[lang];
  const contact = [cv.contact.location, cv.contact.phone, cv.contact.email, cv.contact.linkedin].filter(Boolean);
  return (
    <article className="doc-page mx-auto w-full max-w-[210mm] rounded-lg border border-line bg-white px-8 py-9 font-doc text-[12.5px] leading-[1.5] text-ink shadow-xl shadow-ink/5 sm:px-12 sm:py-12">
      <header className="border-b-2 border-brand pb-3">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight">{cv.fullName}</h1>
        {cv.headline && <p className="mt-0.5 text-[13.5px] font-semibold text-brand">{cv.headline}</p>}
        {contact.length > 0 && <p className="mt-1.5 text-[11.5px] text-muted">{contact.join("  ·  ")}</p>}
      </header>

      {cv.summary && (
        <Section title={L.profile}>
          <p className="text-ink/85">{cv.summary}</p>
        </Section>
      )}

      {cv.experience.length > 0 && (
        <Section title={L.experience}>
          <div className="space-y-3.5">
            {cv.experience.map((x, i) => (
              <div key={i} className="doc-avoid-break">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="font-semibold">
                    {x.role}
                    {x.organization && <span className="font-normal text-ink/70"> · {x.organization}</span>}
                  </p>
                  <p className="text-[11.5px] text-muted">
                    {[x.startDate, x.endDate].filter(Boolean).join(" – ")}
                    {x.location ? ` · ${x.location}` : ""}
                  </p>
                </div>
                {x.achievements.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 marker:text-brand">
                    {x.achievements.map((a, j) => (
                      <li key={j} className="text-ink/85">{a}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {cv.education.length > 0 && (
        <Section title={L.education}>
          <div className="space-y-2">
            {cv.education.map((e, i) => (
              <div key={i} className="doc-avoid-break">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="font-semibold">
                    {e.qualification}
                    {e.institution && <span className="font-normal text-ink/70"> · {e.institution}</span>}
                  </p>
                  <p className="text-[11.5px] text-muted">{e.year}</p>
                </div>
                {e.details && <p className="text-ink/75">{e.details}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {cv.skills.length > 0 && (
        <Section title={L.skills}>
          <div className="space-y-1">
            {cv.skills.map((s, i) => (
              <p key={i}>
                <span className="font-semibold">{s.category}: </span>
                <span className="text-ink/85">{s.items.join(", ")}</span>
              </p>
            ))}
          </div>
        </Section>
      )}

      {cv.certifications.length > 0 && (
        <Section title={L.certifications}>
          <ul className="space-y-0.5">
            {cv.certifications.map((c, i) => (
              <li key={i}>
                <span className="font-semibold">{c.name}</span>
                <span className="text-ink/70">{[c.issuer, c.year].filter(Boolean).length ? ` · ${[c.issuer, c.year].filter(Boolean).join(", ")}` : ""}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {cv.languages.length > 0 && (
        <Section title={L.languages}>
          <p className="text-ink/85">{cv.languages.map((l) => (l.level ? `${l.language} (${l.level})` : l.language)).join("  ·  ")}</p>
        </Section>
      )}

      {cv.referees.length > 0 && (
        <Section title={L.referees}>
          <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
            {cv.referees.map((r, i) => (
              <div key={i} className="doc-avoid-break">
                <p className="font-semibold">{r.name}</p>
                <p className="text-ink/75">{[r.title, r.organization].filter(Boolean).join(", ")}</p>
                <p className="text-ink/75">{r.contact}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </article>
  );
}

export function LetterDocument({ cv }: { cv: CV }) {
  const contact = [cv.contact.phone, cv.contact.email, cv.contact.location].filter(Boolean);
  return (
    <article className="doc-page mx-auto w-full max-w-[210mm] rounded-lg border border-line bg-white px-8 py-9 font-doc text-[13px] leading-[1.65] text-ink shadow-xl shadow-ink/5 sm:px-14 sm:py-14">
      <header className="mb-8 border-b-2 border-brand pb-3">
        <p className="text-xl font-bold">{cv.fullName}</p>
        <p className="text-[11.5px] text-muted">{contact.join("  ·  ")}</p>
      </header>
      {cv.coverLetter.split(/\n\s*\n/).map((p, i) => (
        <p key={i} className="mb-4 whitespace-pre-line text-ink/90">{p.trim()}</p>
      ))}
    </article>
  );
}
