// Remembers whether the last calls to Claude worked, so the owner's dashboard can show a clear
// warning (for example "out of credit") instead of the problem staying hidden in the logs.
import Anthropic from "@anthropic-ai/sdk";
import { Redis } from "@upstash/redis";

export type ClaudeHealth = { ok: boolean; at: number; where: string; reason?: string; detail?: string };

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const g = globalThis as unknown as { __health?: ClaudeHealth };
const KEY = "health:claude";

/** Turns an error from the Claude API into a short reason the owner can act on. */
function reasonFor(e: unknown): { reason: string; detail: string } {
  const detail = e instanceof Error ? e.message.slice(0, 300) : String(e).slice(0, 300);
  if (e instanceof Anthropic.AuthenticationError) return { reason: "key", detail };
  if (e instanceof Anthropic.PermissionDeniedError) return { reason: "key", detail };
  if (/usage limit|spend limit|workspace.*limit/i.test(detail)) return { reason: "limit", detail };
  if (e instanceof Anthropic.NotFoundError) return { reason: "model", detail };
  if (e instanceof Anthropic.RateLimitError) return { reason: "busy", detail };
  if (e instanceof Anthropic.BadRequestError && /credit|balance|billing/i.test(detail)) return { reason: "credit", detail };
  if (/credit balance|billing/i.test(detail)) return { reason: "credit", detail };
  return { reason: "other", detail };
}

async function save(h: ClaudeHealth) {
  try {
    if (redis) await redis.set(KEY, h);
    else g.__health = h;
  } catch {
    /* the dashboard warning is a nice-to-have; never break the request because of it */
  }
}

export async function noteClaudeOk(where: string) {
  await save({ ok: true, at: Date.now(), where });
}

export async function noteClaudeError(where: string, e: unknown) {
  // A schema mismatch in one answer is not an account problem, so only API errors count.
  if (!(e instanceof Anthropic.APIError)) return;
  await save({ ok: false, at: Date.now(), where, ...reasonFor(e) });
}

export async function getClaudeHealth(): Promise<ClaudeHealth | null> {
  try {
    return redis ? ((await redis.get<ClaudeHealth>(KEY)) ?? null) : (g.__health ?? null);
  } catch {
    return null;
  }
}
