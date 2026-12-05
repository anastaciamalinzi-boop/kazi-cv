// Creates an order and sends the mobile money payment prompt to the customer's phone.
import { OrderInput } from "@/lib/order-input";
import { priceFor } from "@/lib/pricing";
import { getPreview, newOrderId, saveOrder, type Order } from "@/lib/store";
import { demoPayments, normalizeTzPhone, paymentsConfigured, requestPayment } from "@/lib/clickpesa";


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

  const order: Order = {
    id: newOrderId(),
    plan: input.plan,
    language: input.language,
    amount: priceFor(input.plan, input.language),
    phone,
    status: "pending",
    demo: demoPayments,
    createdAt: Date.now(),
    cvText: input.cvText,
    targets: input.targets,
    preview: (input.previewId && (await getPreview(input.previewId))) || undefined,
    photo: input.photo,
  };

  if (!order.demo) {
    try {
      await requestPayment({ amount: order.amount, orderReference: order.id, phone });
    } catch (e) {
      console.error(e);
      return Response.json({ error: "payment_request_failed" }, { status: 502 });
    }
  }

  await saveOrder(order);
  return Response.json({ id: order.id, amount: order.amount, demo: order.demo });
}
