import "server-only";
import config from "@payload-config";
import { cookies, headers } from "next/headers";
import { getPayload } from "payload";
import { cache } from "react";
import type { Course, Enrollment, Media } from "@/payload-types";
import { parseUnivers, UNIVERS_COOKIE } from "./univers";

export const payloadClient = cache(() => getPayload({ config }));

/** The look the visitor chose in the header (Femme by default). */
export const getUnivers = cache(async () => parseUnivers((await cookies()).get(UNIVERS_COOKIE)?.value));

/** The signed-in account with its role, or null. One lookup per request. */
export const getCurrentUser = cache(async () => {
  const payload = await payloadClient();
  const { user } = await payload.auth({ headers: await headers() });
  return user ?? null;
});

export const getSiteConfig = cache(async () => {
  const payload = await payloadClient();
  return payload.findGlobal({ slug: "site-config" });
});

export const getTheme = cache(async () => {
  const payload = await payloadClient();
  return payload.findGlobal({ slug: "theme" });
});

export const getHome = cache(async () => {
  const payload = await payloadClient();
  return payload.findGlobal({ slug: "home", depth: 2 });
});

/** Published catalogue, without any video link (field access strips them). */
export const getCourses = cache(async () => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "courses",
    where: { published: { equals: true } },
    sort: "order",
    limit: 50,
    depth: 1,
    overrideAccess: false,
  });
  return result.docs;
});

export const getCourseBySlug = cache(async (slug: string) => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "courses",
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
  });
  return result.docs[0] ?? null;
});

export const getEnrollments = cache(async (userId: number) => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "enrollments",
    where: { user: { equals: userId } },
    limit: 100,
    depth: 2,
    overrideAccess: true,
  });
  return result.docs;
});

/** Ids of the courses the account can already watch. */
export async function ownedCourseIds(userId: number) {
  const enrollments = await getEnrollments(userId);
  return new Set(enrollments.map((enrollment) => relationId(enrollment.course)));
}

export function relationId(value: number | { id: number } | null | undefined) {
  if (value == null) return -1;
  return typeof value === "number" ? value : value.id;
}

export function mediaOf(value: number | Media | null | undefined): Media | null {
  return value && typeof value === "object" ? value : null;
}

export function completedOf(enrollment: Enrollment): string[] {
  const value = enrollment.completedLessons;
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function lessonCount(course: Course) {
  return (course.modules ?? []).reduce((total, module) => total + (module.lessons?.length ?? 0), 0);
}

export function formatPrice(amount: number) {
  return `${amount.toLocaleString("fr-FR")} €`;
}
