// The finished CV laid out as an A4 page, in three designs.
// The same layout is used on screen, in the free preview and in the PDF.
import type { CV } from "@/lib/cv-schema";
import { cvLabels } from "@/lib/i18n";
import type { Lang } from "@/lib/pricing";

export type Template = "classic" | "modern" | "minimal";
export const TEMPLATES: Template[] = ["classic", "modern", "minimal"];

/**
 * Colours a customer can pick for the Classic and Modern designs (Minimal stays black and white).
 * main: headings and lines · dark: Modern's side column and name · line: thin rules · accent: headings on the dark column
 * · bar: Modern's small heading bar and bullets (green keeps its original gold).
 */
export const CV_COLOURS = {
  green: { main: "#0b6e4f", dark: "#0b3d2e", line: "#d7e3dd", accent: "#f2a541", bar: "#f2a541" },
  navy: { main: "#1f4e8c", dark: "#13294b", line: "#d6e0ee", accent: "#8ec0f5", bar: "#1f4e8c" },
  maroon: { main: "#8c1d40", dark: "#4a0f22", line: "#ecd5dc", accent: "#f2a7bc", bar: "#8c1d40" },
  purple: { main: "#5b3e96", dark: "#2e1f4d", line: "#e0d8ef", accent: "#c9b1f2", bar: "#5b3e96" },
  teal: { main: "#0f7280", dark: "#0b3a40", line: "#d2e8eb", accent: "#82d9e2", bar: "#0f7280" },
  brown: { main: "#a14e1a", dark: "#4a2a12", line: "#f0dfd2", accent: "#f6b27a", bar: "#a14e1a" },
  charcoal: { main: "#374151", dark: "#1f2937", line: "#dfe2e6", accent: "#cbd5e1", bar: "#374151" },
} as const;
export type CvColour = keyof typeof CV_COLOURS;
export const COLOURS = Object.keys(CV_COLOURS) as CvColour[];
const colourVars = (c: CvColour = "green") => {
  const k = CV_COLOURS[c] ?? CV_COLOURS.green;
  return { "--cv-main": k.main, "--cv-dark": k.dark, "--cv-line": k.line, "--cv-accent": k.accent, "--cv-bar": k.bar } as React.CSSProperties;
};

/** A CV where only the top part may be known (used for the free preview). */
export type PartialCv = Pick<CV, "fullName" | "headline" | "contact" | "summary"> & Partial<CV>;

type Props = { cv: PartialCv; lang: Lang; template?: Template; locked?: boolean; photo?: string | null; colour?: CvColour };

const PAGE =
  "doc-page mx-auto w-full max-w-[210mm] min-h-[297mm] rounded-lg border border-line bg-white font-doc text-[12.5px] leading-[1.5] text-ink shadow-xl shadow-ink/5";

export function CvDocument({ template = "classic", ...p }: Props) {
  if (template === "modern") return <Modern {...p} />;
  if (template === "minimal") return <Minimal {...p} />;
  return <Classic {...p} />;
}

/* ------------------------------ shared pieces ------------------------------ */

function Photo({ src, size, className = "" }: { src: string; size: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small photo stored inside the order, not a static file
    <img src={src} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size }} />
  );
}

function contactList(cv: PartialCv) {
  return [cv.contact.location, cv.contact.phone, cv.contact.email, cv.contact.linkedin].filter(Boolean);
}

/** Blurred placeholder lines shown in the free preview instead of the locked sections. */
export function LockedLines({ dark = false, rows = 22 }: { dark?: boolean; rows?: number }) {
  const widths = [38, 92, 85, 96, 70, 0, 34, 88, 95, 80, 90, 66, 0, 30, 94, 78, 86, 0, 28, 72, 64, 58];
  return (
    <div aria-hidden className="select-none space-y-2.5 blur-[3px]">
      {widths.slice(0, rows).map((w, i) =>
        w ? (
          <div
            key={i}
            className={`h-2.5 rounded ${w < 40 ? (dark ? "bg-white/50" : "bg-brand/40") : dark ? "bg-white/20" : "bg-gray-200"}`}
            style={{ width: `${w}%` }}
          />
        ) : (
          <div key={i} className="h-2" />
        ),
      )}
    </div>
  );
}

function Experience({ cv, accent }: { cv: PartialCv; accent: string }) {
  return (
    <div className="space-y-3.5">
      {(cv.experience ?? []).map((x, i) => (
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
            <ul className={`mt-1 list-disc space-y-0.5 pl-4 ${accent}`}>
              {x.achievements.map((a, j) => (
                <li key={j} className="text-ink/85">{a}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function Education({ cv }: { cv: PartialCv }) {
  return (
    <div className="space-y-2">
      {(cv.education ?? []).map((e, i) => (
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
  );
}

function Referees({ cv, cols = 2 }: { cv: PartialCv; cols?: 1 | 2 }) {
  return (
    <div className={`grid gap-3 ${cols === 2 ? "sm:grid-cols-2 print:grid-cols-2" : ""}`}>
      {(cv.referees ?? []).map((r, i) => (
        <div key={i} className="doc-avoid-break">
          <p className="font-semibold">{r.name}</p>
          <p className="text-ink/75">{[r.title, r.organization].filter(Boolean).join(", ")}</p>
          <p className="text-ink/75">{r.contact}</p>
        </div>
      ))}
    </div>
  );
}

const certLine = (c: CV["certifications"][number]) =>
  [c.issuer, c.year].filter(Boolean).length ? ` · ${[c.issuer, c.year].filter(Boolean).join(", ")}` : "";
const langLine = (cv: PartialCv) =>
  (cv.languages ?? []).map((l) => (l.level ? `${l.language} (${l.level})` : l.language)).join("  ·  ");

type SectionProps = { title: string; children: React.ReactNode };

function ClassicSection({ title, children }: SectionProps) {
  return (
    <section className="mt-5">
      <h2 className="mb-2 border-b border-[var(--cv-line)] pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--cv-main)]">{title}</h2>
      {children}
    </section>
  );
}

function Side({ title, children }: SectionProps) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--cv-accent)]">{title}</h2>
      {children}
    </section>
  );
}

function Main({ title, children }: SectionProps) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--cv-dark)]">
        <span className="h-[2px] w-5 bg-[var(--cv-bar)]" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function MinimalSection({ title, children }: SectionProps) {
  return (
    <section className="mt-6 grid gap-1 sm:grid-cols-[120px_1fr] sm:gap-6 print:grid-cols-[120px_1fr] print:gap-6">
      <h2 className="pt-0.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

/* ------------------------------ 1. Classic ------------------------------ */

function Classic({ cv, lang, locked, photo, colour }: Omit<Props, "template">) {
  const L = cvLabels[lang];
  return (
    <article className={`${PAGE} px-8 py-9 sm:px-12 sm:py-12`} style={colourVars(colour)}>
      <header className="flex items-center justify-between gap-6 border-b-2 border-[var(--cv-main)] pb-3">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight">{cv.fullName}</h1>
          {cv.headline && <p className="mt-0.5 text-[13.5px] font-semibold text-[var(--cv-main)]">{cv.headline}</p>}
          <p className="mt-1.5 text-[11.5px] text-muted">{contactList(cv).join("  ·  ")}</p>
        </div>
        {photo && <Photo src={photo} size={88} className="ring-2 ring-[var(--cv-line)]" />}
      </header>
      {cv.summary && (
        <ClassicSection title={L.profile}>
          <p className="text-ink/85">{cv.summary}</p>
        </ClassicSection>
      )}
      {locked ? (
        <div className="mt-6"><LockedLines /></div>
      ) : (
        <>
          {!!cv.experience?.length && <ClassicSection title={L.experience}><Experience cv={cv} accent="marker:text-[var(--cv-main)]" /></ClassicSection>}
          {!!cv.education?.length && <ClassicSection title={L.education}><Education cv={cv} /></ClassicSection>}
          {!!cv.skills?.length && (
            <ClassicSection title={L.skills}>
              <div className="space-y-1">
                {cv.skills.map((s, i) => (
                  <p key={i}><span className="font-semibold">{s.category}: </span><span className="text-ink/85">{s.items.join(", ")}</span></p>
                ))}
              </div>
            </ClassicSection>
          )}
          {!!cv.certifications?.length && (
            <ClassicSection title={L.certifications}>
              <ul className="space-y-0.5">
                {cv.certifications.map((c, i) => (
                  <li key={i}><span className="font-semibold">{c.name}</span><span className="text-ink/70">{certLine(c)}</span></li>
                ))}
              </ul>
            </ClassicSection>
          )}
          {!!cv.languages?.length && <ClassicSection title={L.languages}><p className="text-ink/85">{langLine(cv)}</p></ClassicSection>}
          {!!cv.referees?.length && <ClassicSection title={L.referees}><Referees cv={cv} /></ClassicSection>}
        </>
      )}
    </article>
  );
}

/* ------------------------------ 2. Modern (sidebar) ------------------------------ */

function Modern({ cv, lang, locked, photo, colour }: Omit<Props, "template">) {
  const L = cvLabels[lang];
  return (
    <article className={`${PAGE} grid grid-cols-[34%_66%] overflow-hidden`} style={colourVars(colour)}>
      <aside className="bg-[var(--cv-dark)] px-6 py-10 text-[11.5px] text-white/85">
        {photo ? (
          <Photo src={photo} size={112} className="mx-auto ring-4 ring-white/15" />
        ) : (
          <div className="grid h-14 w-14 place-items-center rounded-full bg-white/10 text-lg font-bold text-white">
            {cv.fullName.split(" ").filter(Boolean).slice(0, 2).map((n) => n[0]).join("")}
          </div>
        )}
        <Side title={L.contact}>
          <ul className="space-y-1.5 break-words">
            {contactList(cv).map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </Side>
        {locked ? (
          <div className="mt-8"><LockedLines dark rows={14} /></div>
        ) : (
          <>
            {!!cv.skills?.length && (
              <Side title={L.skills}>
                <div className="space-y-3">
                  {cv.skills.map((s, i) => (
                    <div key={i}>
                      <p className="font-semibold text-white">{s.category}</p>
                      <ul className="mt-0.5 space-y-0.5">{s.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
                    </div>
                  ))}
                </div>
              </Side>
            )}
            {!!cv.languages?.length && (
              <Side title={L.languages}>
                <ul className="space-y-0.5">
                  {cv.languages.map((l, i) => <li key={i}>{l.language}{l.level ? ` · ${l.level}` : ""}</li>)}
                </ul>
              </Side>
            )}
            {!!cv.certifications?.length && (
              <Side title={L.certifications}>
                <ul className="space-y-1">
                  {cv.certifications.map((c, i) => <li key={i}><span className="text-white">{c.name}</span>{certLine(c)}</li>)}
                </ul>
              </Side>
            )}
          </>
        )}
      </aside>
      <div className="px-8 py-10">
        <h1 className="text-[27px] font-extrabold leading-tight tracking-tight text-[var(--cv-dark)]">{cv.fullName}</h1>
        {cv.headline && <p className="mt-1 text-[13.5px] font-semibold text-ink/70">{cv.headline}</p>}
        {cv.summary && <Main title={L.profile}><p className="text-ink/85">{cv.summary}</p></Main>}
        {locked ? (
          <div className="mt-7"><LockedLines /></div>
        ) : (
          <>
            {!!cv.experience?.length && <Main title={L.experience}><Experience cv={cv} accent="marker:text-[var(--cv-bar)]" /></Main>}
            {!!cv.education?.length && <Main title={L.education}><Education cv={cv} /></Main>}
            {!!cv.referees?.length && <Main title={L.referees}><Referees cv={cv} /></Main>}
          </>
        )}
      </div>
    </article>
  );
}

/* ------------------------------ 3. Minimal ------------------------------ */

function Minimal({ cv, lang, locked, photo }: Omit<Props, "template">) {
  const L = cvLabels[lang];
  return (
    <article className={`${PAGE} px-8 py-10 sm:px-14 sm:py-14`}>
      <header className="text-center">
        {photo && <Photo src={photo} size={84} className="mx-auto mb-4 grayscale-[15%]" />}
        <h1 className="font-serif text-[30px] uppercase leading-tight tracking-[0.12em]" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
          {cv.fullName}
        </h1>
        {cv.headline && <p className="mt-1 text-[12.5px] uppercase tracking-[0.2em] text-ink/60">{cv.headline}</p>}
        <p className="mt-3 text-[11.5px] text-muted">{contactList(cv).join("   |   ")}</p>
        <div className="mx-auto mt-5 h-px w-full bg-ink/80" />
      </header>
      {cv.summary && <MinimalSection title={L.profile}><p className="text-ink/85">{cv.summary}</p></MinimalSection>}
      {locked ? (
        <div className="mt-7"><LockedLines /></div>
      ) : (
        <>
          {!!cv.experience?.length && <MinimalSection title={L.experience}><Experience cv={cv} accent="marker:text-ink/50" /></MinimalSection>}
          {!!cv.education?.length && <MinimalSection title={L.education}><Education cv={cv} /></MinimalSection>}
          {!!cv.skills?.length && (
            <MinimalSection title={L.skills}>
              <div className="space-y-1">
                {cv.skills.map((s, i) => <p key={i}><span className="font-semibold">{s.category}: </span><span className="text-ink/85">{s.items.join(", ")}</span></p>)}
              </div>
            </MinimalSection>
          )}
          {!!cv.certifications?.length && (
            <MinimalSection title={L.certifications}>
              <ul className="space-y-0.5">{cv.certifications.map((c, i) => <li key={i}><span className="font-semibold">{c.name}</span><span className="text-ink/70">{certLine(c)}</span></li>)}</ul>
            </MinimalSection>
          )}
          {!!cv.languages?.length && <MinimalSection title={L.languages}><p className="text-ink/85">{langLine(cv)}</p></MinimalSection>}
          {!!cv.referees?.length && <MinimalSection title={L.referees}><Referees cv={cv} /></MinimalSection>}
        </>
      )}
    </article>
  );
}

/* ------------------------------ Cover letter ------------------------------ */

export function LetterDocument({ cv }: { cv: CV }) {
  const contact = [cv.contact.phone, cv.contact.email, cv.contact.location].filter(Boolean);
  return (
    <article className={`${PAGE} px-8 py-9 text-[13px] leading-[1.65] sm:px-14 sm:py-14`}>
      <header className="mb-8 border-b-2 border-brand pb-3">
        <p className="text-xl font-bold">{cv.fullName}</p>
        <p className="text-[11.5px] text-muted">{contact.join("  ·  ")}</p>
      </header>
      {cv.coverLetter.split(/\n\s*\n/).map((para, i) => (
        <p key={i} className="mb-4 whitespace-pre-line text-ink/90">{para.trim()}</p>
      ))}
    </article>
  );
}

/** A small, scaled-down copy of an A4 CV (for showcases and design thumbnails). */
export function MiniCv({ scale, children, className = "" }: { scale: number; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden ${className}`} style={{ width: 794 * scale, height: 1123 * scale }}>
      <div className="origin-top-left" style={{ width: 794, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
