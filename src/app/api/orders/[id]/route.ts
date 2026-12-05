// GET: check an order (and its payment) — POST: add a new target to a 10-CV package.
import { TargetInput } from "@/lib/order-input";
import { langsFor, PACK_SIZE } from "@/lib/pricing";
import { getOrder, getResults, resultKey, saveOrder, type Order } from "@/lib/store";
import { checkPayment, requestPayment } from "@/lib/clickpesa";


type Ctx = { params: Promise<{ id: string }> };

async function refreshStatus(order: Order): Promise<Order> {
  if (order.status !== "pending") return order;
  if (order.demo) {
    // Demo: pretend the customer approved the payment after 4 seconds.
    if (Date.now() - order.createdAt > 4000) {
      order.status = "paid";
      order.paidAt = Date.now();
      await saveOrder(order);
    }
    return order;
  }
  try {
    const state = await checkPayment(order.id, order.amount);
    if (state !== "pending") {
      order.status = state;
      if (state === "paid") order.paidAt = Date.now();
      await saveOrder(order);
    }
  } catch (e) {
    console.error(e);
  }
  return order;
}

async function publicView(order: Order) {
  const langs = langsFor(order.language);
  const keys = order.targets.flatMap((_, i) => langs.map((l) => resultKey(i, l)));
  const results = order.status === "paid" ? await getResults(order.id, keys) : {};
  return {
    id: order.id,
    plan: order.plan,
    language: order.language,
    amount: order.amount,
    status: order.status,
    demo: order.demo,
    phoneEnding: order.phone.slice(-3),
    targets: order.targets,
    preview: order.preview ?? null,
    photo: order.photo ?? null,
    results,
  };
}

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(await publicView(await refreshStatus(order)));
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) return Response.json({ error: "not_found" }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { action?: string; target?: unknown } | null;

  // Resend the payment prompt (e.g. customer missed it).
  if (body?.action === "retryPayment") {
    if (order.status === "paid") return Response.json(await publicView(order));
    order.status = "pending";
    if (order.demo) {
      order.createdAt = Date.now();
    } else {
      try {
        // ClickPesa needs a unique reference per attempt, so we create a new order id.
        const { newOrderId } = await import("@/lib/store");
        const fresh = { ...order, id: newOrderId(), createdAt: Date.now() };
        await requestPayment({ amount: fresh.amount, orderReference: fresh.id, phone: fresh.phone });
        await saveOrder(fresh);
        return Response.json(await publicView(fresh));
      } catch (e) {
        console.error(e);
        return Response.json({ error: "payment_request_failed" }, { status: 502 });
      }
    }
    await saveOrder(order);
    return Response.json(await publicView(order));
  }

  if (body?.action === "addTarget") {
    if (order.plan !== "pack10" || order.status !== "paid") {
      return Response.json({ error: "not_allowed" }, { status: 403 });
    }
    if (order.targets.length >= PACK_SIZE) return Response.json({ error: "pack_full" }, { status: 400 });
    const t = TargetInput.safeParse(body.target);
    if (!t.success) return Response.json({ error: "invalid" }, { status: 400 });
    order.targets.push(t.data);
    await saveOrder(order);
    return Response.json(await publicView(order));
  }

  return Response.json({ error: "unknown_action" }, { status: 400 });
}
