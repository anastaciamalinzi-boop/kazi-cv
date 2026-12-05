// People who agreed to receive job alerts / updates (WhatsApp, SMS or email). Stored with their consent time.
import { Redis } from "@upstash/redis";

export type Subscriber = {
  phone: string; // 255XXXXXXXXX
  email: string;
  industry: string;
  region: string;
  source: "job_alerts" | "checkout";
  lang: string;
  consentAt: string; // ISO time they ticked the consent box
};

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const g = globalThis as unknown as { __subs?: Map<string, Subscriber> };
const mem = (g.__subs ??= new Map<string, Subscriber>());

export async function addSubscriber(s: Subscriber) {
  // One entry per phone number; a newer sign-up updates their preferences.
  if (redis) await redis.hset("subs", { [s.phone]: JSON.stringify(s) });
  else mem.set(s.phone, s);
}

export async function listSubscribers(): Promise<Subscriber[]> {
  if (redis) {
    const h = (await redis.hgetall<Record<string, unknown>>("subs")) ?? {};
    return Object.values(h).map((v) => (typeof v === "string" ? JSON.parse(v) : v) as Subscriber);
  }
  return [...mem.values()];
}

export function toCsv(list: Subscriber[]) {
  const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["phone", "email", "industry", "region", "source", "language", "consent_time"]];
  for (const s of list) rows.push([`+${s.phone}`, s.email, s.industry, s.region, s.source, s.lang, s.consentAt]);
  return rows.map((r) => r.map(esc).join(",")).join("\n");
}
