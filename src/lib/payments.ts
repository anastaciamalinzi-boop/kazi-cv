// One place for payments. Uses Snippe if SNIPPE_API_KEY is set, otherwise ClickPesa if its keys are set.
// Without either, demo mode is available on your own computer (or online with ALLOW_DEMO_PAYMENTS=true).
import * as clickpesa from "./clickpesa";
import { snippeCheckPayment, snippeConfigured, snippeCreatePayment } from "./snippe";
import { recordSale } from "./affiliates";
import { saveOrder, type Order } from "./store";
import { saveOrderSummary, track } from "./analytics";
import { SITE_URL } from "./site";

export const provider: "snippe" | "clickpesa" | null = snippeConfigured
  ? "snippe"
  : clickpesa.paymentsConfigured
    ? "clickpesa"
    : null;

export const paymentsConfigured = provider !== null;
export const demoPayments =
  !paymentsConfigured && (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_PAYMENTS === "true");

export const normalizeTzPhone = clickpesa.normalizeTzPhone;

/** Snippe needs a customer name and email: we use the ones from the CV preview, with safe fallbacks. */
function customerFor(order: Order) {
  const parts = (order.preview?.fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const email = order.preview?.email?.trim() ?? "";
  return {
    firstname: parts[0] ?? "Mteja",
    lastname: parts.slice(1).join(" ") || "Pata Ajira",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : process.env.PAYMENT_FALLBACK_EMAIL || "wateja@pataajira.co.tz",
  };
}

/** Sends the payment prompt for a (new or retried) order and remembers the payment reference on it. */
export async function startPayment(order: Order, siteOrigin: string) {
  order.payAttempt = (order.payAttempt ?? 0) + 1;
  if (provider === "snippe") {
    const { reference } = await snippeCreatePayment({
      amount: order.amount,
      phone: order.phone,
      idempotencyKey: `${order.id}-${order.payAttempt}`,
      orderId: order.id,
      customer: customerFor(order),
      // Always the main address, so the notification never goes to a preview or a redirecting address.
      // On a computer (http://localhost) there is no webhook: the site asks Snippe for the status instead.
      webhookUrl: siteOrigin.startsWith("https://") ? `${SITE_URL}/api/payments/snippe` : undefined,
    });
    order.paymentRef = reference;
  } else if (provider === "clickpesa") {
    // ClickPesa needs a new unique reference (max 20 letters/numbers) for every attempt.
    const ref = order.payAttempt === 1 ? order.id : `${order.id}R${order.payAttempt}`.slice(0, 20);
    await clickpesa.requestPayment({ amount: order.amount, orderReference: ref, phone: order.phone });
    order.paymentRef = ref;
  }
}

export async function checkPayment(order: Order): Promise<"paid" | "pending" | "failed"> {
  const ref = order.paymentRef ?? order.id;
  if (provider === "snippe") return snippeCheckPayment(ref, order.amount);
  if (provider === "clickpesa") return clickpesa.checkPayment(ref, order.amount);
  return "pending";
}

/** Marks an order as paid (once) and credits the partner who referred the customer, if any. */
export async function markPaid(order: Order) {
  if (order.status === "paid") return order;
  order.status = "paid";
  order.paidAt = Date.now();
  await saveOrder(order);
  await recordSale(order);
  await Promise.all([
    saveOrderSummary(order),
    order.vid ? track({ event: "paid", vid: order.vid, props: { plan: order.plan, lang: order.language } }) : null,
  ]).catch((e) => console.error("[analytics]", e));
  return order;
}

/** Marks an order as failed and updates its summary. */
export async function markFailed(order: Order) {
  order.status = "failed";
  await saveOrder(order);
  await saveOrderSummary(order).catch(() => {});
}
