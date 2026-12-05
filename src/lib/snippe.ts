// Snippe: sends a mobile money payment prompt (USSD push) to the customer's phone.
// Works with M-Pesa, Airtel Money, Mixx by Yas and Halotel. Docs: https://docs.snippe.sh
import { createHmac, timingSafeEqual } from "node:crypto";

const BASE = process.env.SNIPPE_API_BASE || "https://api.snippe.sh"; // override only for testing
const KEY = process.env.SNIPPE_API_KEY;
const WEBHOOK_SECRET = process.env.SNIPPE_WEBHOOK_SECRET;

export const snippeConfigured = Boolean(KEY);

type SnippeResponse<T> = { status: string; code: number; data: T; message?: string; error_code?: string };

export async function snippeCreatePayment(opts: {
  amount: number;
  phone: string; // 255XXXXXXXXX
  idempotencyKey: string; // max 30 characters
  orderId: string;
  customer: { firstname: string; lastname: string; email: string };
  webhookUrl?: string;
}): Promise<{ reference: string }> {
  const res = await fetch(`${BASE}/v1/payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": opts.idempotencyKey.slice(0, 30),
    },
    body: JSON.stringify({
      payment_type: "mobile",
      details: { amount: opts.amount, currency: "TZS" },
      phone_number: opts.phone,
      customer: opts.customer,
      ...(opts.webhookUrl ? { webhook_url: opts.webhookUrl } : {}),
      metadata: { order_id: opts.orderId },
    }),
  });
  const body = (await res.json().catch(() => null)) as SnippeResponse<{ reference: string }> | null;
  if (!res.ok || !body?.data?.reference) {
    throw new Error(`Snippe payment request failed (${res.status}): ${body?.message ?? "unknown error"}`);
  }
  return { reference: body.data.reference };
}

export type SnippeState = "paid" | "pending" | "failed";

export async function snippeCheckPayment(reference: string, expectedAmount: number): Promise<SnippeState> {
  const res = await fetch(`${BASE}/v1/payments/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${KEY}` },
    cache: "no-store",
  });
  if (res.status === 404) return "pending";
  if (!res.ok) throw new Error(`Snippe status check failed (${res.status})`);
  const body = (await res.json()) as SnippeResponse<{ status: string; amount?: { value: number } }>;
  return snippeStateOf(body.data.status, body.data.amount?.value, expectedAmount);
}

export function snippeStateOf(status: string, paidAmount: number | undefined, expectedAmount: number): SnippeState {
  if (status === "completed") return (paidAmount ?? expectedAmount) >= expectedAmount ? "paid" : "failed";
  if (status === "failed" || status === "voided" || status === "expired") return "failed";
  return "pending";
}

/** Checks that a webhook really came from Snippe (HMAC-SHA256 of "{timestamp}.{raw body}"). */
export function verifySnippeWebhook(rawBody: string, timestamp: string | null, signature: string | null): boolean {
  if (!WEBHOOK_SECRET || !timestamp || !signature) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false; // older than 5 minutes: reject (replay protection)
  const expected = createHmac("sha256", WEBHOOK_SECRET).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
