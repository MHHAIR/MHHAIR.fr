"use server";

import { revalidatePath } from "next/cache";
import { completedOf, getCurrentUser, payloadClient } from "@/lib/data";

/** Ticks or unticks a lesson for the signed-in student. The enrollment is looked up from the session, not the form. */
export async function toggleLesson(formData: FormData) {
  const courseId = Number(formData.get("courseId"));
  const lessonId = String(formData.get("lessonId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(courseId) || !lessonId) return;

  const payload = await payloadClient();
  const found = await payload.find({
    collection: "enrollments",
    where: { user: { equals: user.id }, course: { equals: courseId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const enrollment = found.docs[0];
  if (!enrollment) return;

  const completed = new Set(completedOf(enrollment));
  if (completed.has(lessonId)) completed.delete(lessonId);
  else completed.add(lessonId);

  await payload.update({
    collection: "enrollments",
    id: enrollment.id,
    data: { completedLessons: [...completed] },
    overrideAccess: true,
  });

  revalidatePath(`/espace-eleve/${slug}`);
  revalidatePath("/espace-eleve");
}
