// This file talks to Claude and turns a rough CV into a polished, targeted one.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CvSchema, type CV } from "./cv-schema";
import type { Lang } from "./pricing";
import type { Preview, Profile, Target } from "./store";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY automatically

const MODEL = "claude-opus-5-5";

const SYSTEM = `You are a senior Tanzanian recruiter and professional CV writer. You have screened thousands of applications for banks, telecoms, NGOs, mining companies, government agencies, hospitals, schools and startups in Tanzania and East Africa. You know what Tanzanian hiring managers and HR officers look for, and what makes them put a CV aside.

Your job: rewrite the candidate's existing CV into one that gets them shortlisted for the target they chose.

TRUTH RULES (most important):
- Never invent employers, job titles, dates, degrees, certificates, referees, numbers or achievements. Everything on the CV must come from what the candidate gave you.
- You may rephrase, reorder, merge, group and sharpen. You may describe the realistic scope of a job the candidate actually held, but do not add numbers that are not in their text.
- Do not invent reasons or causes that link facts together (for example why an award was given, or what a duty led to) unless the candidate stated them.
- If something important is missing (dates, measurable results, contact details), leave the field empty ("") or the list empty, and mention it in "tips" so the candidate can add it.
- Keep the candidate's real contact details exactly as given.

WRITING STYLE:
- Write like a thoughtful human professional, not like AI. Plain, confident, specific.
- Banned words and phrases (English): results-driven, dynamic, passionate, synergy, leverage(d), spearheaded, go-getter, team player, hard-working, detail-oriented, proven track record, fast-paced environment, think outside the box, seasoned, adept, utilize, "I am writing to express my interest".
- Lead every achievement with a strong, concrete verb and show the result or the purpose. One line each, ideally under 25 words. 3-6 achievements for recent roles, 1-3 for older ones.
- Summary: 3-4 sentences, written in implied first person (no "I", no name), naming the candidate's level, core strengths, and what they bring to the target role.
- Order experience newest first. Group skills into 2-4 clear categories relevant to the target.
- Tailor everything to the target: put the most relevant experience and skills first, use the vocabulary of that industry, and drop or shorten things that do not help.
- Tanzanian conventions: include referees if the candidate provided them (2-3 is normal in Tanzania). Do not include date of birth, marital status, religion, tribe or a photo. Use Tanzanian qualification names correctly (e.g. CSEE / Form Four, ACSEE / Form Six, Diploma, Bachelor's, CPA(T), NTA levels).

LANGUAGE:
- "sw" means write ALL content (headline, summary, achievements, skill categories, cover letter, tips) in natural, standard Kiswahili as used by professionals in Dar es Salaam: not a word-for-word translation. Keep proper names, company names, software names and widely used English technical terms (e.g. Microsoft Excel, QuickBooks, KPI) as they are.
- "en" means write everything in clear, professional English that reads naturally to a Tanzanian or international recruiter.

COVER LETTER: 220-320 words, in the CV's language, addressed to the hiring manager at the target company (or "Hiring Manager" if none). Open with something specific about why this role and this organisation, connect 2-3 real strengths from the CV to what the role needs, and close with a confident, polite request for an interview. Use plain paragraphs separated by blank lines. Sign off with the candidate's name. Do not invent facts about the company; speak only to what is generally known about its sector.

TIPS: 2-5 short, practical private tips for the candidate (in the CV's language), e.g. which missing numbers to add, or what to prepare for interviews in this industry.`;

function describeTarget(t: Target) {
  return [
    t.industry && `Industry: ${t.industry}`,
    t.company && `Company / organisation: ${t.company}`,
    t.role && `Role applied for: ${t.role}`,
    t.jobDescription && `Job advert / description:\n${t.jobDescription}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function textOf(message: Anthropic.Beta.BetaMessage): string {
  if (message.stop_reason === "refusal") {
    throw new Error("The AI could not process this CV. Please check the text and try again.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("The CV was too long to finish. Please shorten the input and try again.");
  }
  return message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

const PreviewSchema = z.object({
  fullName: z.string(),
  phone: z.string(),
  email: z.string(),
  location: z.string(),
  sw_headline: z.string(),
  sw_summary: z.string(),
  en_headline: z.string(),
  en_summary: z.string(),
});

/** The free preview: only the name, contact line, and headline + profile ("Wasifu") in each chosen language. */
export async function generatePreview(cvText: string, target: Target, langs: Lang[]): Promise<Preview> {
  const wanted = langs.map((l) => (l === "sw" ? "Kiswahili (sw_headline, sw_summary)" : "English (en_headline, en_summary)")).join(" and ");
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "low", format: betaZodOutputFormat(PreviewSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `<candidate_cv>\n${cvText}\n</candidate_cv>\n\n<target>\n${describeTarget(target)}\n</target>\n\nFor now, write ONLY the candidate's full name, their contact details exactly as given, and the headline and profile summary in ${wanted}, following all the rules above. If both languages are requested, the two versions must say the same thing, each written naturally in its own language (not a word-for-word translation). Leave the fields of any language not requested as "". This is the free preview the candidate sees before paying, so make the summary excellent.`,
      },
    ],
  });
  const d = PreviewSchema.parse(JSON.parse(textOf(await stream.finalMessage())));
  const profiles: Preview["profiles"] = {};
  if (langs.includes("sw") && d.sw_summary) profiles.sw = { headline: d.sw_headline, summary: d.sw_summary };
  if (langs.includes("en") && d.en_summary) profiles.en = { headline: d.en_headline, summary: d.en_summary };
  return { fullName: d.fullName, phone: d.phone, email: d.email, location: d.location, profiles };
}

export async function generateCv(cvText: string, target: Target, lang: Lang, approved?: Profile): Promise<CV> {
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    output_config: { effort: "medium", format: betaZodOutputFormat(CvSchema) },
    // If Claude ever declines, automatically retry on a fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content:
          `<candidate_cv>\n${cvText}\n</candidate_cv>\n\n<target>\n${describeTarget(target)}\n</target>\n\nWrite the CV language: ${lang}` +
          (approved
            ? `\n\n<approved_profile>\nHeadline: ${approved.headline}\nSummary: ${approved.summary}\n</approved_profile>\nThe candidate already saw and paid for this headline and profile summary. Use both exactly as written.`
            : ""),
      },
    ],
  });

  return CvSchema.parse(JSON.parse(textOf(await stream.finalMessage())));
}
