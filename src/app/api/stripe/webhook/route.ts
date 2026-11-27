import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { payloadClient } from "@/lib/data";
import { fulfillCheckout, getStripe, stripeConfigured } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !stripeConfigured()) {
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 500 });
  }

  const stripe = getStripe();
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return NextResponse.json({ error: "Signature refusée" }, { status: 400 });
  }

  const payload = await payloadClient();

  try {
    await handle(payload, event);
  } catch (error) {
    // A non-2xx answer makes Stripe deliver the event again later; every branch is safe to replay.
    payload.logger.error({ err: error, eventId: event.id, type: event.type }, "stripe webhook");
    return NextResponse.json({ error: "Traitement interrompu" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function handle(payload: Awaited<ReturnType<typeof payloadClient>>, event: Stripe.Event) {
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await fulfillCheckout(payload, event.data.object);
  }

  if (event.type === "charge.refunded") {
    const intent = event.data.object.payment_intent;
    const intentId = typeof intent === "string" ? intent : intent?.id;
    if (intentId && event.data.object.refunded) {
      const orders = await payload.find({
        collection: "orders",
        where: { stripePaymentIntentId: { equals: intentId } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      });
      const order = orders.docs[0];
      if (order) {
        // A full refund closes the access that this order opened. Access goes first: if the second
        // step fails, the retry still finds the order and finishes, and no one keeps a refunded course.
        await payload.delete({
          collection: "enrollments",
          where: { order: { equals: order.id } },
          overrideAccess: true,
        });
        await payload.update({
          collection: "orders",
          id: order.id,
          data: { status: "refunded" },
          overrideAccess: true,
        });
      }
    }
  }
}
