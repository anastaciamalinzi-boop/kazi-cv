import { z } from "zod";
import { PACK_SIZE } from "./pricing";

const clean = (max: number) => z.string().trim().max(max).default("");

export const TargetInput = z
  .object({
    industry: clean(120),
    company: clean(120),
    role: clean(120),
    jobDescription: clean(8000),
  })
  .refine((t) => t.industry || t.company || t.role, { message: "target_empty" });

export const OrderInput = z
  .object({
    plan: z.enum(["single", "pack10"]),
    language: z.enum(["sw", "en", "both"]),
    phone: z.string().max(30),
    cvText: z.string().trim().min(150).max(30000),
    targets: z.array(TargetInput).min(1).max(PACK_SIZE),
    previewId: z.string().max(20).optional(),
    vid: z.string().regex(/^[a-z0-9]{8,40}$/).optional(),
    source: z.string().max(40).optional(),
    device: z.enum(["mobile", "desktop"]).optional(),
    marketingOptIn: z.boolean().optional(),
    promo: z.string().trim().max(30).optional(),
    // Optional photo: a small square JPEG made in the browser (about 30-60 KB).
    photo: z
      .string()
      .max(300_000)
      .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/)
      .optional(),
  })
  .refine((o) => o.plan === "pack10" || o.targets.length === 1, { message: "single_one_target" });
