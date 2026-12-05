// Receives anonymous visit/step events from the browser for the owner's analytics dashboard.
import { z } from "zod";
import { EVENTS, track } from "@/lib/analytics";

const Body = z.object({
  event: z.enum(EVENTS),
  vid: z.string().regex(/^[a-z0-9]{8,40}$/),
  path: z.string().max(100).optional(),
  source: z.string().max(40).optional(),
  device: z.enum(["mobile", "desktop"]).optional(),
  props: z.record(z.string().max(20), z.string().max(40)).optional(),
});

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse/i;

export async function POST(req: Request) {
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const text = await req.text();
  if (text.length > 2000) return new Response(null, { status: 413 });
  let json: unknown = null;
  try { json = JSON.parse(text); } catch {}
  const parsed = Body.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });
  const props = parsed.data.props ? Object.fromEntries(Object.entries(parsed.data.props).slice(0, 5)) : undefined;
  try {
    await track({ ...parsed.data, props, path: parsed.data.path?.split("?")[0] });
  } catch (e) {
    console.error("[track]", e);
  }
  return new Response(null, { status: 204 });
}
