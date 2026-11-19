// The exact shape of a finished CV. Claude must fill in this structure,
// which is how we can lay it out beautifully and turn it into PDF / Word.
import { z } from "zod";

export const CvSchema = z.object({
  fullName: z.string(),
  headline: z.string().describe("Short professional title under the name, e.g. 'Certified Accountant (CPA-T)'"),
  contact: z.object({
    phone: z.string(),
    email: z.string(),
    location: z.string(),
    linkedin: z.string(),
  }),
  summary: z.string(),
  experience: z.array(
    z.object({
      role: z.string(),
      organization: z.string(),
      location: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      achievements: z.array(z.string()),
    }),
  ),
  education: z.array(
    z.object({
      qualification: z.string(),
      institution: z.string(),
      year: z.string(),
      details: z.string(),
    }),
  ),
  skills: z.array(z.object({ category: z.string(), items: z.array(z.string()) })),
  languages: z.array(z.object({ language: z.string(), level: z.string() })),
  certifications: z.array(z.object({ name: z.string(), issuer: z.string(), year: z.string() })),
  referees: z.array(
    z.object({ name: z.string(), title: z.string(), organization: z.string(), contact: z.string() }),
  ),
  coverLetter: z.string(),
  tips: z.array(z.string()).describe("2-5 private tips for the job seeker, never shown on the CV"),
});

export type CV = z.infer<typeof CvSchema>;
