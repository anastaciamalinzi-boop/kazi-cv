// Simple, private analytics stored in the same Upstash database (no outside tracking company).
// Counts visits and each step of the CV builder per day, plus a short summary of every order,
// so the owner's dashboard can show the funnel, sources, sales and repeat customers.
import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import type { Order } from "./store";

export const EVENTS = [
  "session_start",
  "page_view",
  "builder_start",
  "cv_added",
  "target_set",
  "preview_viewed",
  "order_created",
  "pay_retry",
  "paid",
  "cv_ready",
  "download_pdf",
  "download_word",
  "copy_letter",
  "job_click",
  "job_cv_start",
  "retrieve",
  "alert_signup",
] as const;
export type EventName = (typeof EVENTS)[number];

export type OrderSummary = {
  id: string;
  createdAt: number;
  paidAt?: number;
  plan: "single" | "pack10";
  language: string;
  amount: number;
  status: string;
  demo: boolean;
  ref?: string;
  source: string;
  device: string;
  photo: boolean;
  phoneHash: string;
  phoneMasked: string;
};

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const KEEP_SECONDS = 400 * 86_400; // keep daily numbers ~13 months

/* ------------------------------ local fallback (your own computer) ------------------------------ */
const g = globalThis as unknown as { __an?: Map<string, Map<string, number> | Set<string> | Map<string, string>> };
const mem = (g.__an ??= new Map());
const memHash = (k: string) => {
  if (!mem.has(k)) mem.set(k, new Map<string, number>());
  return mem.get(k) as Map<string, number>;
};
const memSet = (k: string) => {
  if (!mem.has(k)) mem.set(k, new Set<string>());
  return mem.get(k) as Set<string>;
};

/** Today's date in Tanzania (UTC+3), e.g. "2026-12-05". */
export function tzDay(t = Date.now()) {
  return new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);
}

export async function track(e: {
  event: EventName;
  vid: string;
  path?: string;
  source?: string;
  device?: string;
  props?: Record<string, string>;
  at?: number;
}) {
  const day = tzDay(e.at);
  const p = `an:${day}`;
  const details = Object.entries(e.props ?? {}).map(([k, v]) => `${e.event}|${k}=${v}`);
  if (redis) {
    const pipe = redis.pipeline();
    pipe.hincrby(`${p}:ev`, e.event, 1);
    pipe.pfadd(`${p}:u:${e.event}`, e.vid);
    pipe.expire(`${p}:u:${e.event}`, KEEP_SECONDS);
    if (e.event === "page_view") {
      pipe.pfadd(`${p}:u`, e.vid);
      pipe.expire(`${p}:u`, KEEP_SECONDS);
      if (e.path) pipe.hincrby(`${p}:path`, e.path, 1);
      pipe.expire(`${p}:path`, KEEP_SECONDS);
    }
    if (e.event === "session_start") {
      pipe.hincrby(`${p}:src`, e.source || "Moja kwa moja", 1);
      pipe.hincrby(`${p}:dev`, e.device || "?", 1);
      pipe.expire(`${p}:src`, KEEP_SECONDS);
      pipe.expire(`${p}:dev`, KEEP_SECONDS);
    }
    for (const d of details) pipe.hincrby(`${p}:detail`, d, 1);
    if (details.length) pipe.expire(`${p}:detail`, KEEP_SECONDS);
    pipe.expire(`${p}:ev`, KEEP_SECONDS);
    await pipe.exec();
    return;
  }
  const inc = (k: string, f: string) => memHash(k).set(f, (memHash(k).get(f) ?? 0) + 1);
  inc(`${p}:ev`, e.event);
  memSet(`${p}:u:${e.event}`).add(e.vid);
  if (e.event === "page_view") {
    memSet(`${p}:u`).add(e.vid);
    if (e.path) inc(`${p}:path`, e.path);
  }
  if (e.event === "session_start") {
    inc(`${p}:src`, e.source || "Moja kwa moja");
    inc(`${p}:dev`, e.device || "?");
  }
  for (const d of details) inc(`${p}:detail`, d);
}

/* ------------------------------ orders ------------------------------ */

const phoneHash = (phone: string) => createHash("sha256").update(`pk:${phone}`).digest("hex").slice(0, 16);
const maskPhone = (phone: string) => `${phone.slice(0, 5)}•••${phone.slice(-3)}`;

function summarize(order: Order): OrderSummary {
  return {
    id: order.id,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    plan: order.plan,
    language: order.language,
    amount: order.amount,
    status: order.status,
    demo: order.demo,
    ref: order.ref,
    source: order.source || (order.ref ? order.ref : "Moja kwa moja"),
    device: order.device || "?",
    photo: Boolean(order.photo),
    phoneHash: phoneHash(order.phone),
    phoneMasked: maskPhone(order.phone),
  };
}

/** Saves/updates the order's summary (no CV text, no full phone number). Called on create, paid and failed. */
export async function saveOrderSummary(order: Order) {
  const s = summarize(order);
  if (redis) {
    await redis.pipeline().hset("an:orders", { [s.id]: JSON.stringify(s) }).zadd("an:orders:t", { score: s.createdAt, member: s.id }).exec();
  } else {
    (mem as Map<string, unknown>).set(`an:order:${s.id}`, s);
  }
}

async function allOrders(): Promise<OrderSummary[]> {
  if (redis) {
    const h = (await redis.hgetall<Record<string, unknown>>("an:orders")) ?? {};
    return Object.values(h).map((v) => (typeof v === "string" ? JSON.parse(v) : v) as OrderSummary);
  }
  return [...(mem as Map<string, unknown>).entries()].filter(([k]) => k.startsWith("an:order:")).map(([, v]) => v as OrderSummary);
}

/* ------------------------------ dashboard ------------------------------ */

export async function getAnalytics(days: number) {
  const now = Date.now();
  const dayList = Array.from({ length: days }, (_, i) => tzDay(now - i * 86_400_000)).reverse();
  const sumHashes = (hs: (Record<string, number | string> | null)[]) => {
    const out: Record<string, number> = {};
    for (const h of hs) for (const [k, v] of Object.entries(h ?? {})) out[k] = (out[k] ?? 0) + Number(v);
    return out;
  };

  let ev: Record<string, number>, paths: Record<string, number>, sources: Record<string, number>, devices: Record<string, number>, details: Record<string, number>;
  let daily: { day: string; visitors: number }[];
  const unique: Record<string, number> = {};

  if (redis) {
    const pipe = redis.pipeline();
    for (const d of dayList) for (const kind of ["ev", "path", "src", "dev", "detail"]) pipe.hgetall(`an:${d}:${kind}`);
    for (const d of dayList) pipe.pfcount(`an:${d}:u`);
    const funnelEvents: string[] = ["builder_start", "cv_added", "target_set", "preview_viewed", "order_created", "paid", "cv_ready", "download_pdf", "download_word", "job_click"];
    pipe.pfcount(...(dayList.map((d) => `an:${d}:u`) as [string, ...string[]]));
    for (const e of funnelEvents) pipe.pfcount(...(dayList.map((d) => `an:${d}:u:${e}`) as [string, ...string[]]));
    const r = (await pipe.exec()) as unknown[];
    const n = dayList.length;
    const hashes = (offset: number) => dayList.map((_, i) => r[i * 5 + offset] as Record<string, number> | null);
    ev = sumHashes(hashes(0));
    paths = sumHashes(hashes(1));
    sources = sumHashes(hashes(2));
    devices = sumHashes(hashes(3));
    details = sumHashes(hashes(4));
    daily = dayList.map((day, i) => ({ day, visitors: Number(r[n * 5 + i] ?? 0) }));
    unique.visitors = Number(r[n * 6] ?? 0);
    funnelEvents.forEach((e, i) => (unique[e] = Number(r[n * 6 + 1 + i] ?? 0)));
  } else {
    const hashOf = (k: string) => Object.fromEntries((mem.get(k) as Map<string, number> | undefined) ?? new Map());
    ev = sumHashes(dayList.map((d) => hashOf(`an:${d}:ev`)));
    paths = sumHashes(dayList.map((d) => hashOf(`an:${d}:path`)));
    sources = sumHashes(dayList.map((d) => hashOf(`an:${d}:src`)));
    devices = sumHashes(dayList.map((d) => hashOf(`an:${d}:dev`)));
    details = sumHashes(dayList.map((d) => hashOf(`an:${d}:detail`)));
    daily = dayList.map((day) => ({ day, visitors: (mem.get(`an:${day}:u`) as Set<string> | undefined)?.size ?? 0 }));
    const union = (k: (d: string) => string) => new Set(dayList.flatMap((d) => [...((mem.get(k(d)) as Set<string>) ?? [])])).size;
    unique.visitors = union((d) => `an:${d}:u`);
    for (const e of ["builder_start", "cv_added", "target_set", "preview_viewed", "order_created", "paid", "cv_ready", "download_pdf", "download_word", "job_click"])
      unique[e] = union((d) => `an:${d}:u:${e}`);
  }

  const startMs = new Date(`${dayList[0]}T00:00:00+03:00`).getTime();
  const orders = await allOrders();
  const real = orders.filter((o) => !o.demo);
  const inRange = real.filter((o) => o.createdAt >= startMs);
  const paidInRange = real.filter((o) => o.status === "paid" && (o.paidAt ?? o.createdAt) >= startMs);

  // Customers across all time (grouped by phone number, stored only as a code).
  const byCustomer = new Map<string, OrderSummary[]>();
  for (const o of real.filter((o) => o.status === "paid")) byCustomer.set(o.phoneHash, [...(byCustomer.get(o.phoneHash) ?? []), o]);
  const customers = [...byCustomer.values()].map((list) => list.sort((a, b) => (a.paidAt ?? 0) - (b.paidAt ?? 0)));
  const upgraded = customers.filter((l) => {
    const firstSingle = l.findIndex((o) => o.plan === "single");
    return firstSingle >= 0 && l.slice(firstSingle + 1).some((o) => o.plan === "pack10");
  }).length;

  const dailySales = dayList.map((day) => {
    const list = paidInRange.filter((o) => tzDay(o.paidAt ?? o.createdAt) === day);
    return { day, count: list.length, revenue: list.reduce((n, o) => n + o.amount, 0) };
  });

  return {
    dayList,
    events: ev,
    unique,
    paths,
    sources,
    devices,
    details,
    daily: daily.map((d, i) => ({ ...d, sales: dailySales[i].count, revenue: dailySales[i].revenue })),
    ordersInRange: inRange,
    paidInRange,
    customers: {
      total: customers.length,
      repeat: customers.filter((l) => l.length > 1).length,
      upgraded,
      lifetimeRevenue: real.filter((o) => o.status === "paid").reduce((n, o) => n + o.amount, 0),
    },
    recentOrders: [...orders].sort((a, b) => b.createdAt - a.createdAt).slice(0, 30),
  };
}
