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

export type FulfillResult =
  | { fulfilled: true; orderId: number }
  | { fulfilled: false; reason: "unpaid" | "unknown-order" | "refunded" };

/**
 * Turns a paid Checkout session into access to the courses.
 * Called by the webhook (which Stripe may deliver several times) and by the success page,
 * so it must be safe to run twice and in parallel.
 *
 * The order only becomes "paid" once every access exists. If anything fails midway the order
 * stays "pending", this function throws, and the next Stripe retry finishes the job.
 */
export async function fulfillCheckout(payload: Payload, session: Stripe.Checkout.Session): Promise<FulfillResult> {
  if (session.payment_status !== "paid") return { fulfilled: false, reason: "unpaid" };

  const found = await payload.find({
    collection: "orders",
    where: { stripeSessionId: { equals: session.id } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  const order = found.docs[0];
  const userId = order ? relationId(order.user) : -1;
  if (!order || userId < 0) return { fulfilled: false, reason: "unknown-order" };

  // Stripe still reports a refunded session as "paid". Without this stop, a webhook retry or the
  // buyer reloading the success page would mark the order paid again and reopen the courses.
  if (order.status === "refunded") return { fulfilled: false, reason: "refunded" };

  // Already handled: do nothing, so an access the owner removed by hand is not silently recreated.
  if (order.status === "paid") return { fulfilled: true, orderId: order.id };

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
  courseIds.delete(-1);

  const hasAccess = async (courseId: number) => {
    const existing = await payload.find({
      collection: "enrollments",
      where: { user: { equals: userId }, course: { equals: courseId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    return existing.docs.length > 0;
  };

  for (const courseId of courseIds) {
    if (await hasAccess(courseId)) continue;
    try {
      await payload.create({
        collection: "enrollments",
        data: { user: userId, course: courseId, source: "achat", order: order.id, completedLessons: [] },
        overrideAccess: true,
      });
    } catch (error) {
      // The unique (user, course) index rejects the duplicate when webhook and success page overlap:
      // that is fine. Any other failure (database busy...) must not be swallowed, or the buyer
      // would end up with a paid order and no course.
      if (!(await hasAccess(courseId))) throw error;
    }
  }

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

  return { fulfilled: true, orderId: order.id };
}
