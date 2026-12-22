// Sign-in for the owner's dashboard. The password is ADMIN_SECRET (set in Vercel).
// After signing in, the browser keeps a secure cookie for 30 days, so you don't need to type it every time.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { Redis } from "@upstash/redis";

export const ADMIN_COOKIE = "pk_admin";
const MAX_AGE = 60 * 60 * 24 * 30;

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const g = globalThis as unknown as { __loginTries?: Map<string, number> };
const tries = (g.__loginTries ??= new Map<string, number>());

export const adminConfigured = () => (process.env.ADMIN_SECRET ?? "").length > 0;

/** The cookie value: a fingerprint of the password, so the password itself is never stored in the browser. */
function sessionValue(): string {
  return createHmac("sha256", process.env.ADMIN_SECRET ?? "").update("pata-kazi-admin-session").digest("hex");
}

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(input: string) {
  return adminConfigured() && same(input, process.env.ADMIN_SECRET as string);
}

/** True when this request comes from the signed-in owner (cookie), or carries the old ?key= link. */
export async function isAdmin(key?: string | null): Promise<boolean> {
  if (!adminConfigured()) return false;
  if (key && passwordMatches(key)) return true;
  const c = (await cookies()).get(ADMIN_COOKIE)?.value;
  return !!c && same(c, sessionValue());
}

export async function startSession() {
  (await cookies()).set(ADMIN_COOKIE, sessionValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** Allows 10 wrong passwords per 15 minutes from one address, to stop guessing. */
export async function loginAllowed(ip: string): Promise<boolean> {
  const k = `admin:login:${ip}`;
  if (redis) {
    const n = await redis.incr(k);
    if (n === 1) await redis.expire(k, 900);
    return n <= 10;
  }
  const n = (tries.get(k) ?? 0) + 1;
  tries.set(k, n);
  if (n === 1) setTimeout(() => tries.delete(k), 900_000);
  return n <= 10;
}
