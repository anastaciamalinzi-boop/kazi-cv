// Builds a Word (.docx) file from a CV, right in the browser.
import { AlignmentType, BorderStyle, Document, ImageRun, Packer, Paragraph, TextRun, TabStopType } from "docx";
import type { CV } from "./cv-schema";
import { cvLabels } from "./i18n";
import type { Lang } from "./pricing";

// The CV's chosen colour (headings and lines); green unless the customer picked another.
let GREEN = "0B6E4F";
const GREY = "5B6763";
const FONT = "Calibri";

const heading = (text: string) =>
  new Paragraph({
    spacing: { before: 240, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "D7E3DD", space: 2 } },
    children: [new TextRun({ text: text.toUpperCase(), bold: true, color: GREEN, size: 19, font: FONT, characterSpacing: 30 })],
  });

const body = (text: string, opts: { color?: string; after?: number } = {}) =>
  new Paragraph({
    spacing: { after: opts.after ?? 60 },
    children: [new TextRun({ text, size: 21, font: FONT, color: opts.color })],
  });

// Left text + right-aligned dates on the same line.
const titleLine = (left: string, leftSub: string, right: string) =>
  new Paragraph({
    spacing: { before: 100, after: 30 },
    tabStops: [{ type: TabStopType.RIGHT, position: 9600 }],
    children: [
      new TextRun({ text: left, bold: true, size: 21, font: FONT }),
      new TextRun({ text: leftSub ? ` · ${leftSub}` : "", size: 21, font: FONT, color: GREY }),
      new TextRun({ text: right ? `\t${right}` : "", size: 19, font: FONT, color: GREY }),
    ],
  });

const bullet = (text: string) =>
  new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: [new TextRun({ text, size: 21, font: FONT })] });

export async function cvToDocx(cv: CV, lang: Lang, photo?: string | null, colour = "#0b6e4f"): Promise<Blob> {
  GREEN = colour.replace("#", "").toUpperCase();
  const L = cvLabels[lang];
  const kids: Paragraph[] = [];

  if (photo) {
    const bytes = Uint8Array.from(atob(photo.split(",")[1]), (c) => c.charCodeAt(0));
    kids.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [new ImageRun({ type: "jpg", data: bytes, transformation: { width: 96, height: 96 } })],
      }),
    );
  }

  kids.push(new Paragraph({ children: [new TextRun({ text: cv.fullName, bold: true, size: 44, font: FONT })] }));
  if (cv.headline) kids.push(new Paragraph({ children: [new TextRun({ text: cv.headline, bold: true, color: GREEN, size: 24, font: FONT })] }));
  const contact = [cv.contact.location, cv.contact.phone, cv.contact.email, cv.contact.linkedin].filter(Boolean).join("  ·  ");
  kids.push(
    new Paragraph({
      spacing: { after: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GREEN, space: 6 } },
      children: [new TextRun({ text: contact, size: 19, color: GREY, font: FONT })],
    }),
  );

  if (cv.summary) kids.push(heading(L.profile), body(cv.summary));

  if (cv.experience.length) {
    kids.push(heading(L.experience));
    for (const x of cv.experience) {
      const dates = [x.startDate, x.endDate].filter(Boolean).join(" – ") + (x.location ? ` · ${x.location}` : "");
      kids.push(titleLine(x.role, x.organization, dates));
      x.achievements.forEach((a) => kids.push(bullet(a)));
    }
  }

  if (cv.education.length) {
    kids.push(heading(L.education));
    for (const e of cv.education) {
      kids.push(titleLine(e.qualification, e.institution, e.year));
      if (e.details) kids.push(body(e.details, { color: GREY }));
    }
  }

  if (cv.skills.length) {
    kids.push(heading(L.skills));
    cv.skills.forEach((s) =>
      kids.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `${s.category}: `, bold: true, size: 21, font: FONT }),
            new TextRun({ text: s.items.join(", "), size: 21, font: FONT }),
          ],
        }),
      ),
    );
  }

  if (cv.certifications.length) {
    kids.push(heading(L.certifications));
    cv.certifications.forEach((c) => kids.push(bullet([c.name, c.issuer, c.year].filter(Boolean).join(" · "))));
  }

  if (cv.languages.length) {
    kids.push(heading(L.languages));
    kids.push(body(cv.languages.map((l) => (l.level ? `${l.language} (${l.level})` : l.language)).join("  ·  ")));
  }

  if (cv.referees.length) {
    kids.push(heading(L.referees));
    cv.referees.forEach((r) => {
      kids.push(new Paragraph({ spacing: { before: 80 }, children: [new TextRun({ text: r.name, bold: true, size: 21, font: FONT })] }));
      const line = [r.title, r.organization].filter(Boolean).join(", ");
      if (line) kids.push(body(line, { color: GREY, after: 0 }));
      if (r.contact) kids.push(body(r.contact, { color: GREY }));
    });
  }

  // Cover letter on its own page.
  kids.push(new Paragraph({ pageBreakBefore: true, children: [new TextRun({ text: cv.fullName, bold: true, size: 32, font: FONT })] }));
  kids.push(
    new Paragraph({
      spacing: { after: 360 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GREEN, space: 6 } },
      children: [new TextRun({ text: [cv.contact.phone, cv.contact.email, cv.contact.location].filter(Boolean).join("  ·  "), size: 19, color: GREY, font: FONT })],
    }),
  );
  cv.coverLetter
    .split(/\n\s*\n/)
    .forEach((p) =>
      kids.push(new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 200, line: 300 }, children: [new TextRun({ text: p.trim(), size: 22, font: FONT })] })),
    );

  const doc = new Document({
    sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children: kids }],
  });
  return Packer.toBlob(doc);
}
