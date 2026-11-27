import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProgressBar, progressLabel } from "@/components/eleve/ProgressBar";
import { Photo } from "@/components/Photo";
import { loginUrl } from "@/lib/auth0";
import { completedOf, getCurrentUser, getEnrollments } from "@/lib/data";

export const metadata: Metadata = { title: "Mes formations", robots: { index: false } };

export default async function StudentHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl("/espace-eleve"));

  const cards = (await getEnrollments(user.id))
    .flatMap((enrollment) => {
      const course = enrollment.course;
      // A pack is never followed as such: each course it contains has its own access.
      if (typeof course !== "object" || course.isBundle) return [];
      const lessons = (course.modules ?? []).flatMap((module) => module.lessons ?? []);
      const completed = new Set(completedOf(enrollment));
      const done = lessons.filter((lesson) => lesson.id && completed.has(lesson.id)).length;
      // Same rule as the lesson page, so the card announces exactly the lesson that will open.
      const upNext = lessons.find((lesson) => lesson.id && !completed.has(lesson.id));
      const state = !lessons.length || done === 0 ? "new" : done >= lessons.length ? "finished" : "started";
      return [{ enrollment, course, total: lessons.length, done, upNext, state } as const];
    })
    // Courses in progress first (most recently worked on at the top), finished ones last.
    .sort((a, b) => {
      const rank = { started: 0, new: 1, finished: 2 };
      return rank[a.state] - rank[b.state] || b.enrollment.updatedAt.localeCompare(a.enrollment.updatedAt);
    });
  const firstName = (user.name || "").split(" ")[0];

  return (
    <section className="shell py-14 md:py-20">
      <p className="eyebrow">Espace élève</p>
      <h1 className="mt-3 text-4xl [overflow-wrap:anywhere] sm:text-5xl md:text-6xl">
        {firstName ? `Bonjour ${firstName}` : "Mes formations"}
      </h1>

      {cards.length === 0 ? (
        <div className="card mt-10 max-w-2xl p-6 sm:p-8 md:p-10">
          <h2 className="text-2xl">Vous n'avez pas encore de formation</h2>
          <p className="mt-2 text-muted">
            Dès qu'un achat est confirmé, la formation apparaît ici et vous pouvez la suivre à votre rythme.
          </p>
          <Link href="/formations" className="btn btn-primary mt-6">
            Choisir une formation
          </Link>
          <p className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Vous venez de payer et rien n'apparaît ? La confirmation de la banque peut prendre une minute : rechargez
            cette page. Si la formation n'arrive pas,{" "}
            <Link href="/contact" className="font-medium text-ink underline underline-offset-2">
              écrivez-nous
            </Link>
            .
          </p>
          {user.role === "owner" && (
            <p className="mt-4 text-sm text-muted">
              Vous êtes owner : vous pouvez ouvrir n'importe quelle formation depuis sa fiche, ou gérer le site dans{" "}
              <Link href="/admin" className="font-medium text-ink underline underline-offset-2">
                l'administration
              </Link>
              .
            </p>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-10 grid gap-6 lg:grid-cols-2">
            {cards.map(({ enrollment, course, total, done, upNext, state }) => (
              <li key={enrollment.id} className="card zoom-hover overflow-hidden">
                <Link href={`/espace-eleve/${course.slug}`} className="grid h-full sm:grid-cols-[11rem_1fr]">
                  <div className="zoom-frame relative aspect-[16/10] bg-inverse sm:aspect-auto">
                    <Photo media={course.image} sizes="(min-width: 640px) 180px, 100vw" />
                  </div>
                  <div className="min-w-0 p-6">
                    <h2 className="font-display text-2xl [overflow-wrap:anywhere]">{course.title}</h2>
                    <p className="mt-2 text-sm text-muted">{progressLabel(done, total)}</p>
                    <ProgressBar done={done} total={total} className="mt-4" />
                    {state !== "finished" && upNext && (
                      <p className="mt-4 text-sm [overflow-wrap:anywhere]">
                        <span className="text-muted">{state === "new" ? "Première leçon : " : "À suivre : "}</span>
                        {upNext.title}
                      </p>
                    )}
                    {/* 44px tall on phones: the whole card is the link, but this is where the thumb goes. */}
                    <span className="btn btn-dark btn-sm mt-5 min-h-11">
                      {state === "new" ? "Commencer" : state === "finished" ? "Revoir la formation" : "Reprendre"}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-muted">
            Envie d'aller plus loin ?{" "}
            <Link href="/formations" className="font-medium text-ink underline underline-offset-2">
              Voir toutes les formations
            </Link>
          </p>
        </>
      )}
    </section>
  );
}
