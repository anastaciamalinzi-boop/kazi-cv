// Free preview: writes only the name, headline and profile ("Wasifu") so the customer
// can see the quality before paying. Limited per visitor per day to control Claude costs.
import { z } from "zod";
import { generatePreview } from "@/lib/generate";
import { TargetInput } from "@/lib/order-input";
import { langsFor } from "@/lib/pricing";
import { noteClaudeError, noteClaudeOk } from "@/lib/health";
import { allowFreePreview, newOrderId, savePreview } from "@/lib/store";

export const maxDuration = 120;

const FREE_PREVIEWS_PER_DAY = 5;

const Body = z.object({
  cvText: z.string().trim().min(150).max(30000),
  target: TargetInput,
  language: z.enum(["sw", "en", "both"]),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });

  const visitor = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (!(await allowFreePreview(visitor, FREE_PREVIEWS_PER_DAY))) {
    return Response.json({ error: "limit" }, { status: 429 });
  }

  const { cvText, target, language } = parsed.data;
  try {
    const preview = await generatePreview(cvText, target, langsFor(language));
    await noteClaudeOk("preview");
    const previewId = newOrderId();
    await savePreview(previewId, preview);
    return Response.json({ previewId, preview });
  } catch (e) {
    console.error("preview failed", e);
    await noteClaudeError("preview", e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
