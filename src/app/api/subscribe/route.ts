// Job alerts sign-up: saves the phone/email with the person's consent.
import { z } from "zod";
import { normalizeTzPhone } from "@/lib/payments";
import { addSubscriber } from "@/lib/subscribers";

const Body = z.object({
  phone: z.string().max(30),
  email: z.union([z.literal(""), z.email().max(120)]).default(""),
  industry: z.string().max(80).default(""),
  region: z.string().max(40).default(""),
  lang: z.enum(["sw", "en"]).default("sw"),
  consent: z.literal(true),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const phone = normalizeTzPhone(parsed.data.phone);
  if (!phone) return Response.json({ error: "bad_phone" }, { status: 400 });
  const { email, industry, region, lang } = parsed.data;
  await addSubscriber({ phone, email, industry, region, lang, source: "job_alerts", consentAt: new Date().toISOString() });
  return Response.json({ ok: true });
}
