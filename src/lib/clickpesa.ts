// ClickPesa: sends a mobile money payment prompt (USSD push) to the customer's phone.
// Works with M-Pesa, Mixx by Yas (Tigo Pesa), Airtel Money and HaloPesa.
// Docs: https://docs.clickpesa.com
const BASE = "https://api.clickpesa.com/third-parties";

const CLIENT_ID = process.env.CLICKPESA_CLIENT_ID;
const API_KEY = process.env.CLICKPESA_API_KEY;

export const paymentsConfigured = Boolean(CLIENT_ID && API_KEY);

// Demo mode lets you test the whole flow without real money.
// It is ON automatically on your own computer when ClickPesa keys are missing,
// and OFF online unless you deliberately set ALLOW_DEMO_PAYMENTS=true.
export const demoPayments =
  !paymentsConfigured &&
  (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_PAYMENTS === "true");

let cachedToken: { value: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now()) return cachedToken.value;
  const res = await fetch(`${BASE}/generate-token`, {
    method: "POST",
    headers: { "client-id": CLIENT_ID!, "api-key": API_KEY! },
  });
  if (!res.ok) throw new Error(`ClickPesa token failed (${res.status})`);
  const data = (await res.json()) as { success: boolean; token: string };
  // Token lasts 1 hour; refresh a bit early.
  cachedToken = { value: data.token, expires: Date.now() + 50 * 60 * 1000 };
  return data.token;
}

export async function requestPayment(opts: { amount: number; orderReference: string; phone: string }) {
  const token = await getToken();
  const res = await fetch(`${BASE}/payments/initiate-ussd-push-request`, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: String(opts.amount),
      currency: "TZS",
      orderReference: opts.orderReference,
      phoneNumber: opts.phone,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`ClickPesa payment request failed (${res.status}): ${text.slice(0, 300)}`);
  }
  return (await res.json()) as { id: string; status: string };
}

export type PaymentState = "paid" | "pending" | "failed";

export async function checkPayment(orderReference: string, expectedAmount: number): Promise<PaymentState> {
  const token = await getToken();
  const res = await fetch(`${BASE}/payments/${encodeURIComponent(orderReference)}`, {
    headers: { Authorization: token },
    cache: "no-store",
  });
  if (res.status === 404) return "pending";
  if (!res.ok) throw new Error(`ClickPesa status check failed (${res.status})`);
  const list = (await res.json()) as { status: string; collectedAmount?: string }[];
  const payments = Array.isArray(list) ? list : [list];
  const ok = payments.find(
    (p) =>
      (p.status === "SUCCESS" || p.status === "SETTLED") &&
      Number(p.collectedAmount ?? expectedAmount) >= expectedAmount,
  );
  if (ok) return "paid";
  if (payments.length && payments.every((p) => p.status === "FAILED")) return "failed";
  return "pending";
}

/** Turns 0712 345 678 / +255712345678 / 712345678 into 255712345678. Returns null if invalid. */
export function normalizeTzPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("255")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  if (!/^[67]\d{8}$/.test(d)) return null;
  return "255" + d;
}
