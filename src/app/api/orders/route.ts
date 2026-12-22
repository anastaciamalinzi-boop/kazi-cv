// Creates an order and sends the mobile money payment prompt to the customer's phone.
import { OrderInput } from "@/lib/order-input";
import { priceFor } from "@/lib/pricing";
import { getPreview, newOrderId, saveOrder, type Order } from "@/lib/store";
import { demoPayments, normalizeTzPhone, paymentsConfigured, startPayment } from "@/lib/payments";
import { refFromRequest } from "@/lib/affiliates";
import { affiliateForPromo, discountedPrice } from "@/lib/affiliates-config";
import { saveOrderSummary, track } from "@/lib/analytics";
import { addSubscriber } from "@/lib/subscribers";


export async function POST(req: Request) {
  const parsed = OrderInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "invalid", details: parsed.error.issues[0]?.message }, { status: 400 });
  }
  const input = parsed.data;
  const phone = normalizeTzPhone(input.phone);
  if (!phone) return Response.json({ error: "bad_phone" }, { status: 400 });

  if (!paymentsConfigured && !demoPayments) {
    return Response.json({ error: "payments_unavailable" }, { status: 503 });
  }

  // A typed promo code wins; otherwise the partner link the customer clicked in the last 30 days.
  const ref = affiliateForPromo(input.promo) ?? refFromRequest(req);

  const order: Order = {
    id: newOrderId(),
    plan: input.plan,
    language: input.language,
    amount: discountedPrice(priceFor(input.plan, input.language), ref, input.plan),
    phone,
    status: "pending",
    demo: demoPayments,
    createdAt: Date.now(),
    cvText: input.cvText,
    targets: input.targets,
    preview: (input.previewId && (await getPreview(input.previewId))) || undefined,
    photo: input.photo,
    ref,
    vid: input.vid,
    source: input.source,
    device: input.device,
  };

  if (!order.demo) {
    try {
      await startPayment(order, new URL(req.url).origin);
    } catch (e) {
      console.error(e);
      return Response.json({ error: "payment_request_failed" }, { status: 502 });
    }
  }

  await saveOrder(order);
  // Analytics and the opt-in contact list must never block a sale.
  await Promise.all([
    saveOrderSummary(order),
    order.vid ? track({ event: "order_created", vid: order.vid, props: { plan: order.plan, lang: order.language } }) : null,
    input.marketingOptIn
      ? addSubscriber({ phone, email: order.preview?.email ?? "", industry: order.targets[0]?.industry ?? "", region: "", source: "checkout", lang: order.language, consentAt: new Date().toISOString() })
      : null,
  ]).catch((e) => console.error("[analytics]", e));
  return Response.json({ id: order.id, amount: order.amount, demo: order.demo });
}
