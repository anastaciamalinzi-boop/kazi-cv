// Partner (affiliate) tracking: link clicks and paid sales, stored in the same Upstash database.
import { createHmac } from "node:crypto";
import { Redis } from "@upstash/redis";
import { REF_COOKIE, commissionFor, isAffiliate } from "./affiliates-config";
import type { Order } from "./store";

// removed = the owner took this sale off the partner's total (e.g. her own test purchase).
export type AffiliateSale = { orderId: string; amount: number; commission: number; paidAt: number; test: boolean; removed?: boolean };

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const g = globalThis as unknown as { __aff?: Map<string, unknown> };
const mem = (g.__aff ??= new Map<string, unknown>());

export async function countClick(code: string) {
  if (redis) await redis.incr(`aff:clicks:${code}`);
  else mem.set(`aff:clicks:${code}`, ((mem.get(`aff:clicks:${code}`) as number) ?? 0) + 1);
}

/** Records a paid sale for the order's partner. Safe to call twice: each order is counted once. */
export async function recordSale(order: Order) {
  if (!isAffiliate(order.ref)) return;
  const sale: AffiliateSale = {
    orderId: order.id,
    amount: order.amount,
    commission: commissionFor(order.ref, order.plan, order.amount),
    paidAt: order.paidAt ?? Date.now(),
    test: order.demo,
  };
  if (redis) {
    const first = await redis.set(`aff:sale:${order.id}`, 1, { nx: true });
    if (first !== "OK") return;
    await redis.rpush(`aff:sales:${order.ref}`, sale);
  } else {
    if (mem.get(`aff:sale:${order.id}`)) return;
    mem.set(`aff:sale:${order.id}`, true);
    mem.set(`aff:sales:${order.ref}`, [...((mem.get(`aff:sales:${order.ref}`) as AffiliateSale[]) ?? []), sale]);
  }
}

export async function getStats(code: string) {
  const [clicks, sales] = redis
    ? await Promise.all([redis.get<number>(`aff:clicks:${code}`), redis.lrange<AffiliateSale>(`aff:sales:${code}`, 0, -1)])
    : [mem.get(`aff:clicks:${code}`) as number, (mem.get(`aff:sales:${code}`) as AffiliateSale[]) ?? []];
  return { clicks: clicks ?? 0, sales: sales ?? [] };
}

/** Takes a sale off a partner's total, or puts it back. Only the owner can do this (from /admin). */
export async function setSaleRemoved(code: string, orderId: string, removed: boolean) {
  if (!isAffiliate(code)) return;
  const { sales } = await getStats(code);
  const i = sales.findIndex((s) => s.orderId === orderId);
  if (i < 0) return;
  const updated = { ...sales[i], removed };
  if (redis) await redis.lset(`aff:sales:${code}`, i, updated);
  else mem.set(`aff:sales:${code}`, sales.map((s, j) => (j === i ? updated : s)));
}

/** Reads the partner code from the visitor's cookie. */
export function refFromRequest(req: Request): string | undefined {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${REF_COOKIE}=([a-z0-9]+)`));
  return isAffiliate(m?.[1]) ? m![1] : undefined;
}

/** Secret key for a partner's own dashboard link, derived from ADMIN_SECRET (so nothing extra to store). */
export function partnerKey(code: string): string | null {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`partner:${code}`).digest("hex").slice(0, 20);
}
