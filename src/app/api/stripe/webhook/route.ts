import { NextResponse } from "next/server";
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
        await payload.update({
          collection: "orders",
          id: order.id,
          data: { status: "refunded" },
          overrideAccess: true,
        });
        // A full refund closes the access that this order opened.
        await payload.delete({
          collection: "enrollments",
          where: { order: { equals: order.id } },
          overrideAccess: true,
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
