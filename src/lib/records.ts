import type { Course, Enrollment, Media } from "@/payload-types";

// Small readers of stored documents. No database and no server-only import here, so the money
// rules that use them (refund, checkout) can be tested without starting the site.

export function relationId(value: number | { id: number } | null | undefined) {
  if (value == null) return -1;
  return typeof value === "number" ? value : value.id;
}

export function mediaOf(value: number | Media | null | undefined): Media | null {
  return value && typeof value === "object" ? value : null;
}

export function completedOf(enrollment: Pick<Enrollment, "completedLessons">): string[] {
  const value = enrollment.completedLessons;
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function lessonCount(course: Pick<Course, "modules">) {
  return (course.modules ?? []).reduce((total, module) => total + (module.lessons?.length ?? 0), 0);
}

export function formatPrice(amount: number) {
  return `${amount.toLocaleString("fr-FR")} €`;
}
