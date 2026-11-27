import "server-only";
import config from "@payload-config";
import { cookies, headers } from "next/headers";
import { getPayload } from "payload";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { CONTENT_TAG } from "./contentCache";
import { relationId } from "./records";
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

/**
 * Public content is the same for every visitor, so it is read from the database once and kept:
 * a visitor who is not signed in opens no database connection at all (the plan allows only five).
 * Saving in the admin drops the copy at once (see refreshContent); the five minutes are a safety
 * net for changes made outside the site, such as the seed script.
 */
function publicContent<Args extends unknown[], Result>(key: string, read: (...args: Args) => Promise<Result>) {
  return cache(unstable_cache(read, [key], { tags: [CONTENT_TAG], revalidate: 300 }));
}

export const getSiteConfig = publicContent("site-config", async () => {
  const payload = await payloadClient();
  return payload.findGlobal({ slug: "site-config" });
});

export const getTheme = publicContent("theme", async () => {
  const payload = await payloadClient();
  return payload.findGlobal({ slug: "theme" });
});

export const getHome = publicContent("home", async () => {
  const payload = await payloadClient();
  return payload.findGlobal({ slug: "home", depth: 2 });
});

/** Published catalogue, without any video link (field access strips them). */
export const getCourses = publicContent("courses", async () => {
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

export const getCourseBySlug = publicContent("course", async (slug: string) => {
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

export { completedOf, formatPrice, lessonCount, mediaOf, relationId } from "./records";
