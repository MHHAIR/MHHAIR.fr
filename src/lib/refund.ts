import type { Enrollment, Order } from "@/payload-types";
import { completedOf, lessonCount, relationId } from "./records";

/**
 * The "satisfait ou remboursé" guarantee of the terms of sale (/legal, section 6):
 * a full refund within 14 days of the purchase when less than 20 % of the lessons were followed.
 * Change the numbers here and in the legal page together.
 */
export const REFUND_DAYS = 14;
export const REFUND_MAX_PERCENT = 20;

export type RefundCheck = {
  eligible: boolean;
  /** Why the guarantee does not apply; "ok" when it does. */
  reason: "ok" | "not-paid" | "late" | "progress";
  deadline: Date;
  /** Share of the lessons of the order marked as done, 0 to 100. */
  percent: number;
};

/** An order is refunded as a whole, so the progress is counted over every course it opened. */
export function checkRefund(
  order: Pick<Order, "id" | "status" | "paidAt" | "createdAt">,
  enrollments: Pick<Enrollment, "order" | "course" | "completedLessons">[],
  now = new Date(),
): RefundCheck {
  const deadline = new Date(new Date(order.paidAt ?? order.createdAt).getTime() + REFUND_DAYS * 86_400_000);

  let total = 0;
  let done = 0;
  for (const enrollment of enrollments) {
    if (relationId(enrollment.order) !== order.id) continue;
    const lessons = typeof enrollment.course === "object" ? lessonCount(enrollment.course) : 0;
    total += lessons;
    // A lesson deleted since it was marked done must not count against the student.
    done += Math.min(completedOf(enrollment).length, lessons);
  }
  const percent = total ? Math.floor((done / total) * 100) : 0;

  let reason: RefundCheck["reason"] = "ok";
  if (order.status !== "paid") reason = "not-paid";
  else if (now > deadline) reason = "late";
  else if (done * 100 >= REFUND_MAX_PERCENT * total && total > 0) reason = "progress";

  return { eligible: reason === "ok", reason, deadline, percent };
}

/** One request per order: the subject is how a second click finds the first one. */
export const refundSubject = (orderId: number) => `Demande de remboursement · commande n°${orderId}`;
