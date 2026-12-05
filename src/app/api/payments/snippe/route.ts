// Snippe calls this the moment a customer pays (or the payment fails), so the CV can start right away.
// The site also checks payment status itself, so nothing breaks if a webhook is missed.
import { verifySnippeWebhook, snippeStateOf } from "@/lib/snippe";
import { markFailed, markPaid } from "@/lib/payments";
import { getOrder } from "@/lib/store";

type Event = {
  type?: string;
  data?: { reference?: string; status?: string; amount?: { value?: number }; metadata?: { order_id?: string } };
};

export async function POST(req: Request) {
  const raw = await req.text(); // must stay exactly as received for the signature check
  if (!verifySnippeWebhook(raw, req.headers.get("x-webhook-timestamp"), req.headers.get("x-webhook-signature"))) {
    return Response.json({ error: "invalid_signature" }, { status: 401 });
  }
  const event = JSON.parse(raw) as Event;
  const orderId = event.data?.metadata?.order_id;
  const order = orderId ? await getOrder(orderId) : null;
  if (!order || order.status === "paid") return Response.json({ ok: true });
  // Only act on the latest payment attempt for this order.
  if (order.paymentRef && event.data?.reference && event.data.reference !== order.paymentRef) return Response.json({ ok: true });

  const state = snippeStateOf(event.data?.status ?? "", event.data?.amount?.value, order.amount);
  if (state === "paid") await markPaid(order);
  else if (state === "failed") {
    await markFailed(order);
  }
  return Response.json({ ok: true });
}
