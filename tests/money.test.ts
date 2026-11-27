// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Payload } from "payload";
import type Stripe from "stripe";
import { checkRefund, REFUND_DAYS } from "../src/lib/refund";
import { fulfillCheckout } from "../src/lib/fulfill";

const DAY = 86_400_000;
const paidAt = "2026-01-01T10:00:00.000Z";
const order = { id: 7, status: "paid" as const, paidAt, createdAt: paidAt };

/** One enrollment of the order, on a course of ten lessons, with `done` of them finished. */
function enrollment(done: number, orderId = 7) {
  const lessons = Array.from({ length: 10 }, (_, index) => ({ id: `l${index}`, title: `Leçon ${index}` }));
  return {
    order: orderId,
    course: { id: 1, modules: [{ title: "Module", lessons }] } as never,
    completedLessons: lessons.slice(0, done).map((lesson) => lesson.id),
  };
}

const at = (days: number) => new Date(new Date(paidAt).getTime() + days * DAY);

test("refund: allowed inside the 14 days with little progress", () => {
  const check = checkRefund(order, [enrollment(1)], at(REFUND_DAYS - 1));
  assert.equal(check.eligible, true);
  assert.equal(check.percent, 10);
});

test("refund: refused once the 14 days are over", () => {
  assert.equal(checkRefund(order, [enrollment(0)], at(REFUND_DAYS)).eligible, true);
  assert.equal(checkRefund(order, [enrollment(0)], at(REFUND_DAYS + 0.01)).reason, "late");
});

test("refund: refused from 20 % of the lessons followed", () => {
  assert.equal(checkRefund(order, [enrollment(1)], at(1)).eligible, true);
  assert.equal(checkRefund(order, [enrollment(2)], at(1)).reason, "progress");
});

test("refund: refused for an order that is not paid, and other orders do not count", () => {
  assert.equal(checkRefund({ ...order, status: "pending" }, [], at(1)).reason, "not-paid");
  assert.equal(checkRefund({ ...order, status: "refunded" }, [], at(1)).reason, "not-paid");
  assert.equal(checkRefund(order, [enrollment(9, 99)], at(1)).eligible, true);
});

/** The few Payload calls fulfillCheckout makes, over lists kept in memory. */
function fakePayload(orderStatus: "pending" | "paid" | "refunded" = "pending") {
  const pack = { id: 3, isBundle: true, includes: [1, 2] };
  const orders = [{ id: 7, user: 42, status: orderStatus, stripeSessionId: "cs_1", items: [pack] }];
  const enrollments: { user: number; course: number; order: number }[] = [];
  const errors: unknown[] = [];
  const payload = {
    logger: { error: (...args: unknown[]) => errors.push(args) },
    find: async ({ collection, where }: { collection: string; where: Record<string, { equals: unknown }> }) => {
      if (collection === "orders") {
        return { docs: orders.filter((item) => item.stripeSessionId === where.stripeSessionId?.equals) };
      }
      return {
        docs: enrollments.filter((item) => item.user === where.user?.equals && item.course === where.course?.equals),
      };
    },
    create: async ({ data }: { data: { user: number; course: number; order: number } }) => {
      enrollments.push(data);
      return data;
    },
    update: async ({ data }: { data: object }) => Object.assign(orders[0]!, data),
  };
  return { payload: payload as unknown as Payload, orders, enrollments, errors };
}

const session = (id = "cs_1", paid = true) =>
  ({ id, payment_status: paid ? "paid" : "unpaid", payment_intent: "pi_1" }) as Stripe.Checkout.Session;

test("payment: a paid pack opens each of its courses, once, however often Stripe calls", async () => {
  const fake = fakePayload();
  assert.deepEqual(await fulfillCheckout(fake.payload, session()), { fulfilled: true, orderId: 7 });
  assert.deepEqual(await fulfillCheckout(fake.payload, session()), { fulfilled: true, orderId: 7 });
  assert.deepEqual(fake.enrollments.map((item) => item.course), [1, 2]);
  assert.equal(fake.orders[0]!.status, "paid");
});

test("payment: nothing opens while the payment is not confirmed", async () => {
  const fake = fakePayload();
  assert.deepEqual(await fulfillCheckout(fake.payload, session("cs_1", false)), { fulfilled: false, reason: "unpaid" });
  assert.equal(fake.enrollments.length, 0);
});

test("payment: a refunded order is never reopened", async () => {
  const fake = fakePayload("refunded");
  assert.deepEqual(await fulfillCheckout(fake.payload, session()), { fulfilled: false, reason: "refunded" });
  assert.equal(fake.enrollments.length, 0);
});

test("payment: a paid session without an order is reported, not ignored", async () => {
  const fake = fakePayload();
  assert.deepEqual(await fulfillCheckout(fake.payload, session("cs_unknown")), {
    fulfilled: false,
    reason: "unknown-order",
  });
  assert.equal(fake.errors.length, 1);
});
