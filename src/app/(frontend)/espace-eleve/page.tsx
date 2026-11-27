import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Photo } from "@/components/Photo";
import { loginUrl } from "@/lib/auth0";
import { completedOf, getCurrentUser, getEnrollments, lessonCount } from "@/lib/data";

export const metadata: Metadata = { title: "Mes formations", robots: { index: false } };

export default async function StudentHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl("/espace-eleve"));

  const enrollments = (await getEnrollments(user.id)).filter((enrollment) => typeof enrollment.course === "object");
  const firstName = (user.name || "").split(" ")[0];

  return (
    <section className="shell py-14 md:py-20">
      <p className="eyebrow">Espace élève</p>
      <h1 className="mt-3 text-5xl md:text-6xl">{firstName ? `Bonjour ${firstName}` : "Mes formations"}</h1>

      {enrollments.length === 0 ? (
        <div className="card mt-10 max-w-2xl p-8 md:p-10">
          <h2 className="text-2xl">Vous n'avez pas encore de formation</h2>
          <p className="mt-2 text-muted">
            Dès qu'un achat est confirmé, la formation apparaît ici et vous pouvez la suivre à votre rythme.
          </p>
          <Link href="/formations" className="btn btn-primary mt-6">
            Choisir une formation
          </Link>
          {user.role === "owner" && (
            <p className="mt-6 border-t border-line pt-5 text-sm text-muted">
              Vous êtes owner : vous pouvez ouvrir n'importe quelle formation depuis sa fiche, ou gérer le site dans{" "}
              <Link href="/admin" className="font-medium text-ink underline underline-offset-2">
                l'administration
              </Link>
              .
            </p>
          )}
        </div>
      ) : (
        <ul className="mt-10 grid gap-6 lg:grid-cols-2">
          {enrollments.map((enrollment) => {
            const course = enrollment.course;
            if (typeof course !== "object") return null;
            const total = lessonCount(course);
            const lessonIds = new Set(
              (course.modules ?? []).flatMap((module) => (module.lessons ?? []).map((lesson) => lesson.id)),
            );
            const done = completedOf(enrollment).filter((id) => lessonIds.has(id)).length;
            const percent = total ? Math.round((done / total) * 100) : 0;
            return (
              <li key={enrollment.id} className="card zoom-hover overflow-hidden">
                <Link href={`/espace-eleve/${course.slug}`} className="grid sm:grid-cols-[11rem_1fr]">
                  <div className="zoom-frame relative aspect-[16/10] bg-inverse sm:aspect-auto">
                    <Photo media={course.image} sizes="(min-width: 640px) 180px, 100vw" />
                  </div>
                  <div className="p-6">
                    <h2 className="font-display text-2xl">{course.title}</h2>
                    <p className="mt-2 text-sm text-muted">
                      {total ? `${done} leçon${done > 1 ? "s" : ""} terminée${done > 1 ? "s" : ""} sur ${total}` : "Programme en préparation"}
                    </p>
                    <div
                      className="mt-4 h-1.5 overflow-hidden rounded-full bg-line"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progression : ${percent} %`}
                    >
                      <div className="h-full origin-left bg-accent" style={{ transform: `scaleX(${percent / 100})` }} />
                    </div>
                    <span className="btn btn-dark btn-sm mt-5">
                      {done === 0 ? "Commencer" : percent === 100 ? "Revoir" : "Reprendre"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
