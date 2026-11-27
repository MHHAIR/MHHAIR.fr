import "server-only";
import type { Payload } from "payload";
import Stripe from "stripe";
import { relationId } from "./data";

let client: Stripe | null = null;

export function stripeConfigured() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  return key.startsWith("sk_") || key.startsWith("rk_");
}

export function getStripe() {
  if (!stripeConfigured()) throw new Error("STRIPE_SECRET_KEY manquante");
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY as string);
  return client;
}

/**
 * Turns a paid Checkout session into access to the courses.
 * Called by the webhook and by the success page, so it must be safe to run twice.
 */
export async function fulfillCheckout(payload: Payload, session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") return { fulfilled: false as const };

  const found = await payload.find({
    collection: "orders",
    where: { stripeSessionId: { equals: session.id } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  const order = found.docs[0];
  if (!order) return { fulfilled: false as const };

  const userId = relationId(order.user);

  if (order.status !== "paid") {
    await payload.update({
      collection: "orders",
      id: order.id,
      data: {
        status: "paid",
        paidAt: new Date().toISOString(),
        stripePaymentIntentId:
          typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
      },
      overrideAccess: true,
    });
  }

  // A pack opens each course it contains; a single course opens itself.
  const courseIds = new Set<number>();
  for (const item of order.items) {
    if (typeof item !== "object") continue;
    if (item.isBundle) {
      for (const included of item.includes ?? []) courseIds.add(relationId(included));
    } else {
      courseIds.add(item.id);
    }
  }

  const existing = await payload.find({
    collection: "enrollments",
    where: { user: { equals: userId } },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  });
  const owned = new Set(existing.docs.map((enrollment) => relationId(enrollment.course)));

  for (const courseId of courseIds) {
    if (owned.has(courseId)) continue;
    try {
      await payload.create({
        collection: "enrollments",
        data: { user: userId, course: courseId, source: "achat", order: order.id, completedLessons: [] },
        overrideAccess: true,
      });
    } catch (error) {
      // The unique (user, course) index rejects the duplicate when webhook and success page overlap.
      payload.logger.warn({ err: error }, "enrollment already exists");
    }
  }

  return { fulfilled: true as const, orderId: order.id };
}
