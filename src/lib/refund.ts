import type { Enrollment, Order } from "@/payload-types";
import { finishedBeyondFirstChapter } from "./progress";
import { completedOf, relationId } from "./records";

/**
 * The "satisfait ou remboursé" guarantee of the terms of sale (/legal, section 6):
 * a full refund within 14 days of the purchase, as long as the student has not started the
 * second chapter of any course of the order.
 * Change the rule here and in the legal page together.
 */
export const REFUND_DAYS = 14;

export type RefundCheck = {
  eligible: boolean;
  /** Why the guarantee does not apply; "ok" when it does. */
  reason: "ok" | "not-paid" | "late" | "progress";
  deadline: Date;
};

type RefundEnrollment = Pick<Enrollment, "order" | "course" | "completedLessons"> & {
  secondSectionAt?: string | null;
};

/**
 * A student has started the second chapter once she opened one of its lessons (the lesson page
 * records the date) or finished one, which also covers progress made before that date was kept.
 */
export function startedSecondChapter(enrollment: RefundEnrollment) {
  if (enrollment.secondSectionAt) return true;
  const modules = typeof enrollment.course === "object" && enrollment.course ? (enrollment.course.modules ?? []) : [];
  return finishedBeyondFirstChapter(modules, new Set(completedOf(enrollment)));
}

/** An order is refunded as a whole: one started second chapter among its courses closes the guarantee. */
export function checkRefund(
  order: Pick<Order, "id" | "status" | "paidAt" | "createdAt">,
  enrollments: RefundEnrollment[],
  now = new Date(),
): RefundCheck {
  const deadline = new Date(new Date(order.paidAt ?? order.createdAt).getTime() + REFUND_DAYS * 86_400_000);
  const started = enrollments.some(
    (enrollment) => relationId(enrollment.order) === order.id && startedSecondChapter(enrollment),
  );

  let reason: RefundCheck["reason"] = "ok";
  if (order.status !== "paid") reason = "not-paid";
  else if (now > deadline) reason = "late";
  else if (started) reason = "progress";

  return { eligible: reason === "ok", reason, deadline };
}

/** One request per order: the subject is how a second click finds the first one. */
export const refundSubject = (orderId: number) => `Demande de remboursement · commande n°${orderId}`;
