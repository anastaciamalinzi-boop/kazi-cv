// Where orders and generated CVs are saved.
// - Online (Vercel): uses Upstash Redis, a small free database you connect with one click.
// - On your own computer: falls back to memory (wiped when you restart the app).
import { Redis } from "@upstash/redis";
import type { CV } from "./cv-schema";
import type { Lang, LanguageChoice, Plan } from "./pricing";

export type Target = {
  industry: string;
  company: string;
  role: string;
  jobDescription: string;
};

export type OrderStatus = "pending" | "paid" | "failed";

export type Order = {
  id: string;
  plan: Plan;
  language: LanguageChoice;
  amount: number;
  phone: string;
  status: OrderStatus;
  demo: boolean;
  createdAt: number;
  paidAt?: number;
  cvText: string;
  targets: Target[];
};

const TTL_SECONDS = 60 * 60 * 24 * 30; // keep data 30 days, then delete automatically

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const g = globalThis as unknown as { __orders?: Map<string, Order> };
const memory = (g.__orders ??= new Map<string, Order>());

if (!redis && process.env.NODE_ENV === "production") {
  console.warn("[store] No Redis configured: orders are kept in memory and WILL be lost. Connect Upstash Redis.");
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!/^[A-Z0-9]{8,20}$/.test(id)) return null;
  if (redis) return (await redis.get<Order>(`order:${id}`)) ?? null;
  return memory.get(id) ?? null;
}

export async function saveOrder(order: Order): Promise<void> {
  if (redis) {
    await redis.set(`order:${order.id}`, order, { ex: TTL_SECONDS });
  } else {
    memory.set(order.id, order);
  }
}

// Each finished CV is stored separately so several can be saved at the same time safely.
const mem = (globalThis as unknown as { __kv?: Map<string, unknown> });
const kv = (mem.__kv ??= new Map<string, unknown>());

export async function getResults(id: string, keys: string[]): Promise<Record<string, CV>> {
  const out: Record<string, CV> = {};
  if (!keys.length) return out;
  const fullKeys = keys.map((k) => `result:${id}:${k}`);
  const values = redis ? await redis.mget<(CV | null)[]>(...fullKeys) : fullKeys.map((k) => (kv.get(k) as CV) ?? null);
  keys.forEach((k, i) => {
    if (values[i]) out[k] = values[i] as CV;
  });
  return out;
}

export async function saveResult(id: string, key: string, cv: CV) {
  if (redis) await redis.set(`result:${id}:${key}`, cv, { ex: TTL_SECONDS });
  else kv.set(`result:${id}:${key}`, cv);
}

/** Counts generation attempts so nobody can regenerate endlessly on one payment. */
export async function incrAttempts(id: string, key: string): Promise<number> {
  const k = `attempts:${id}:${key}`;
  if (redis) {
    const n = await redis.incr(k);
    if (n === 1) await redis.expire(k, TTL_SECONDS);
    return n;
  }
  const n = ((kv.get(k) as number) ?? 0) + 1;
  kv.set(k, n);
  return n;
}

export function newOrderId(): string {
  // 16 random letters/numbers: unguessable, and fits ClickPesa's 20-character limit.
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "KC" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function resultKey(index: number, lang: Lang) {
  return `${index}-${lang}`;
}
