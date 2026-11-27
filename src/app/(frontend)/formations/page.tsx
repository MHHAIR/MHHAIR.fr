import type { Metadata } from "next";
import Link from "next/link";
import { CourseCard } from "@/components/CourseCard";
import { Reveal } from "@/components/Reveal";
import { getCourses, getCurrentUser, ownedCourseIds } from "@/lib/data";

export const metadata: Metadata = {
  title: "Les formations",
  description: "Le catalogue des formations vidéo : technique des tresses et vanilles, et lancement de son activité.",
};

export default async function FormationsPage() {
  const [courses, user] = await Promise.all([getCourses(), getCurrentUser()]);
  const owned = user ? await ownedCourseIds(user.id) : new Set<number>();

  return (
    <section className="shell py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow rise">Le catalogue</p>
        <h1 className="rise mt-3 text-5xl md:text-6xl">Les formations</h1>
        <p className="rise mt-5 text-lg text-muted">
          Des cours vidéo en français, filmés geste par geste. Vous payez une fois, vous gardez l'accès.
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="card mt-12 p-10 text-center">
          <h2 className="text-2xl">Les formations arrivent bientôt</h2>
          <p className="mt-2 text-muted">Laissez-nous un message pour être prévenue de l'ouverture.</p>
          <Link href="/contact" className="btn btn-primary mt-6">
            Être prévenue
          </Link>
        </div>
      ) : (
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {courses.map((course, index) => {
            const includedIds = (course.includes ?? []).map((item) => (typeof item === "object" ? item.id : item));
            const isOwned = course.isBundle
              ? includedIds.length > 0 && includedIds.every((id) => owned.has(id))
              : owned.has(course.id);
            return (
              <Reveal key={course.id} delay={(index % 2) * 100}>
                <CourseCard course={course} owned={isOwned} />
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
