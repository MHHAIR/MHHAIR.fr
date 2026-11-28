"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { completedOf, getCurrentUser, payloadClient } from "@/lib/data";
import { chapterOf, lastOpenChapter } from "@/lib/progress";

/**
 * Marks a lesson as done (or not done) for the signed-in student.
 * The enrollment is looked up from the session, never from the form, and the form states the
 * wanted result ("done" = 1 or 0) instead of asking to flip it: a double tap or a retry on a
 * slow connection then saves the same thing twice instead of undoing itself.
 */
export async function setLessonDone(formData: FormData) {
  const courseId = Number(formData.get("courseId"));
  const lessonId = String(formData.get("lessonId") ?? "");
  const done = formData.get("done") === "1";
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(courseId) || courseId <= 0 || !lessonId) return;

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

  const course = await payload.findByID({
    collection: "courses",
    id: courseId,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
  });
  if (!course) return;

  // Only ids of real lessons of this course are stored; anything else typed into the form is ignored.
  const lessonIds = (course.modules ?? [])
    .flatMap((module) => module.lessons ?? [])
    .map((lesson) => lesson.id)
    .filter((id): id is string => typeof id === "string");
  const index = lessonIds.indexOf(lessonId);
  if (index === -1) return;

  const modules = course.modules ?? [];
  const completed = new Set(completedOf(enrollment));
  // Chapters open one after the other (see the lesson page). The same rule is applied here, so a
  // form sent by hand cannot tick a lesson of a chapter that is still closed. The owner is exempt.
  const student = user.role !== "owner";
  if (student && chapterOf(modules, lessonId) > lastOpenChapter(modules, completed)) {
    redirect(`/espace-eleve/${course.slug}`);
  }

  if (done !== completed.has(lessonId)) {
    if (done) completed.add(lessonId);
    else completed.delete(lessonId);
    await payload.update({
      collection: "enrollments",
      id: enrollment.id,
      data: { completedLessons: [...completed] },
      overrideAccess: true,
    });
    revalidatePath(`/espace-eleve/${course.slug}`);
    revalidatePath("/espace-eleve");
  }

  // Finishing a lesson moves on to the following one; otherwise the student stays where she is.
  // When the following lesson starts a chapter that is still closed (other lessons of the current
  // chapter remain), she is sent to the first lesson left to finish instead.
  const following = lessonIds[index + 1];
  const followingOpen =
    following !== undefined && (!student || chapterOf(modules, following) <= lastOpenChapter(modules, completed));
  const firstLeft = lessonIds.find((id) => !completed.has(id));
  const target = !done ? lessonId : followingOpen ? following : (firstLeft ?? lessonId);
  redirect(`/espace-eleve/${course.slug}?lecon=${encodeURIComponent(target)}`);
}
