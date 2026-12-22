// Writes one CV (one target, one language) for a paid order.
import { z } from "zod";
import { generateCv } from "@/lib/generate";
import { langsFor } from "@/lib/pricing";
import { getOrder, getResults, incrAttempts, profileFor, resultKey, saveResult } from "@/lib/store";
import { noteClaudeError, noteClaudeOk } from "@/lib/health";

export const maxDuration = 300; // allow up to 5 minutes

const Body = z.object({
  orderId: z.string(),
  index: z.number().int().min(0).max(9),
  lang: z.enum(["sw", "en"]),
  regenerate: z.boolean().optional(),
});

const MAX_ATTEMPTS = 3; // first try + 2 free "rewrite" attempts per CV

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { orderId, index, lang, regenerate } = parsed.data;

  const order = await getOrder(orderId);
  if (!order) return Response.json({ error: "not_found" }, { status: 404 });
  if (order.status !== "paid") return Response.json({ error: "not_paid" }, { status: 402 });
  if (index >= order.targets.length || !langsFor(order.language).includes(lang)) {
    return Response.json({ error: "not_in_order" }, { status: 403 });
  }

  const key = resultKey(index, lang);
  if (!regenerate) {
    const existing = await getResults(order.id, [key]);
    if (existing[key]) return Response.json({ key, cv: existing[key] });
  }

  const attempts = await incrAttempts(order.id, key);
  if (attempts > MAX_ATTEMPTS) return Response.json({ error: "too_many_attempts" }, { status: 429 });

  try {
    // Keep the free-preview profile the customer already saw (first target, same language).
    const approved = index === 0 ? profileFor(order.preview, lang) : undefined;
    const cv = await generateCv(order.cvText, order.targets[index], lang, approved);
    await saveResult(order.id, key, cv);
    await noteClaudeOk("cv");
    return Response.json({ key, cv });
  } catch (e) {
    console.error("generation failed", e);
    await noteClaudeError("cv", e);
    return Response.json({ error: "generation_failed" }, { status: 500 });
  }
}
