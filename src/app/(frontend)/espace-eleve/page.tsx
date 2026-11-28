import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ProgressBar, progressLabel } from "@/components/eleve/ProgressBar";
import { SpaceShell } from "@/components/eleve/SpaceShell";
import { Photo } from "@/components/Photo";
import { loginUrl } from "@/lib/auth0";
import {
  completedOf,
  formatPrice,
  getCourses,
  getCurrentUser,
  getEnrollments,
  lessonCount,
  payloadClient,
  relationId,
} from "@/lib/data";
import type { Course } from "@/payload-types";

export const metadata: Metadata = { title: "Mes formations", robots: { index: false } };

/** A course as a horizontal card: cover on the left, whatever the page says about it on the right. */
function CourseRow({ course, children }: { course: Course; children: ReactNode }) {
  return (
    <li className="card zoom-hover overflow-hidden">
      <Link href={`/espace-eleve/${course.slug}`} className="grid h-full sm:grid-cols-[11rem_1fr]">
        <div className="zoom-frame relative aspect-[16/10] bg-inverse sm:aspect-auto">
          <Photo media={course.image} sizes="(min-width: 640px) 180px, 100vw" />
        </div>
        <div className="min-w-0 p-6">
          <h3 className="font-display text-2xl [overflow-wrap:anywhere]">{course.title}</h3>
          {children}
        </div>
      </Link>
    </li>
  );
}

/** Courses the student does not have yet, straight from the catalogue. */
function Suggestions({ title, courses }: { title: string; courses: Course[] }) {
  if (!courses.length) return null;
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 className="text-3xl md:text-4xl">{title}</h2>
        <Link href="/formations" className="link-underline pb-0.5 text-sm font-semibold">
          Voir tout le catalogue <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((course) => (
          <li key={course.id} className="card zoom-hover overflow-hidden">
            <Link href={`/formations/${course.slug}`} className="flex h-full flex-col">
              <div className="zoom-frame relative aspect-[16/9] bg-inverse">
                <Photo
                  media={course.image}
                  sizes="(min-width: 1280px) 420px, (min-width: 640px) 50vw, 100vw"
                  className="object-[center_30%]"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                {course.tag && <p className="eyebrow">{course.tag}</p>}
                <h3 className="mt-2 font-display text-2xl [overflow-wrap:anywhere]">{course.title}</h3>
                <p className="mt-2 text-sm text-muted">{course.short}</p>
                <p className="mt-auto flex items-center justify-between gap-4 pt-5">
                  <span className="font-display text-2xl">{formatPrice(course.price)}</span>
                  <span className="text-sm font-semibold">
                    Voir le programme <span aria-hidden="true">→</span>
                  </span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function StudentHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl("/espace-eleve"));

  const enrollments = await getEnrollments(user.id);
  const cards = enrollments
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
  const owner = user.role === "owner";

  // The owner bought nothing, yet she can open every course: her page lists them all, drafts
  // included, instead of telling her she has no course.
  const allCourses = owner
    ? (
        await (
          await payloadClient()
        ).find({
          collection: "courses",
          where: { isBundle: { not_equals: true } },
          sort: "order",
          limit: 50,
          depth: 1,
          overrideAccess: true,
        })
      ).docs
    : [];

  // The course to open now gets the top of the page; the others follow in a grid.
  const featured = cards[0] && cards[0].state !== "finished" ? cards[0] : null;
  const others = featured ? cards.slice(1) : cards;
  const totalLessons = cards.reduce((sum, card) => sum + card.total, 0);
  const doneLessons = cards.reduce((sum, card) => sum + card.done, 0);
  const percent = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;

  // What she does not own yet. A pack is only suggested while it still brings a new course.
  const owned = new Set(enrollments.map((enrollment) => relationId(enrollment.course)));
  const suggestions = owner
    ? []
    : (await getCourses())
        .filter((course) =>
          course.isBundle
            ? (course.includes ?? []).some((included) => !owned.has(relationId(included)))
            : !owned.has(course.id),
        )
        .slice(0, 3);

  const lead = !cards.length
    ? null
    : !featured
      ? "Vous avez terminé toutes vos formations. Elles restent ouvertes : revoyez une leçon quand vous voulez."
      : featured.state === "new" && doneLessons === 0
        ? "Tout est prêt. Lancez la première leçon quand vous voulez, vous avancez à votre rythme."
        : "Reprenez là où vous en étiez : la prochaine leçon vous attend.";

  return (
    <SpaceShell user={user}>
      <p className="eyebrow">{owner ? "Espace gérante" : "Espace élève"}</p>
      <h1 className="mt-3 text-4xl [overflow-wrap:anywhere] sm:text-5xl md:text-6xl">
        {firstName ? `Bonjour ${firstName}` : "Mes formations"}
      </h1>

      {allCourses.length > 0 && (
        <>
          <div className="card mt-8 flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <p className="max-w-2xl text-muted">
              Vous voyez ici vos formations comme une élève, brouillons compris, pour vérifier les leçons et les
              vidéos. Votre progression n'est pas enregistrée.
            </p>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a href="/admin" className="btn btn-primary">
                Ouvrir l'administration
              </a>
              <a href="/admin/collections/courses/create" className="btn btn-ghost">
                Ajouter une formation
              </a>
            </div>
          </div>
          <ul className="mt-8 grid gap-6 lg:grid-cols-2">
            {allCourses.map((course) => (
              <CourseRow key={course.id} course={course}>
                <p className="mt-2 text-sm text-muted">
                  {lessonCount(course)} leçon{lessonCount(course) > 1 ? "s" : ""}
                  {" · "}
                  {course.published ? "En vente" : "Brouillon"}
                </p>
                <span className="btn btn-dark btn-sm mt-5 min-h-11">Ouvrir la formation</span>
              </CourseRow>
            ))}
          </ul>
        </>
      )}

      {allCourses.length > 0 ? null : cards.length === 0 ? (
        <>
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
          </div>
          <Suggestions title="Les formations de l'académie" courses={suggestions} />
        </>
      ) : (
        <>
          {lead && <p className="mt-4 max-w-2xl text-lg text-muted">{lead}</p>}

          {featured && (
            <article className="card zoom-hover mt-8 overflow-hidden">
              <Link
                href={`/espace-eleve/${featured.course.slug}`}
                className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
              >
                <div className="zoom-frame relative aspect-[16/10] bg-inverse lg:aspect-auto lg:min-h-[22rem]">
                  <Photo
                    media={featured.course.image}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    priority
                    className="object-[center_30%]"
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-center p-6 sm:p-8 xl:p-12">
                  <p className="eyebrow">{featured.state === "new" ? "À commencer" : "À reprendre"}</p>
                  <h2 className="mt-3 text-3xl [overflow-wrap:anywhere] md:text-4xl">{featured.course.title}</h2>
                  {featured.upNext && (
                    <p className="mt-5 [overflow-wrap:anywhere]">
                      <span className="block text-sm text-muted">
                        {featured.state === "new" ? "Première leçon" : "Prochaine leçon"}
                      </span>
                      <span className="mt-1 block text-lg font-medium">
                        {featured.upNext.title}
                        {featured.upNext.duration && (
                          <span className="font-normal text-muted"> · {featured.upNext.duration}</span>
                        )}
                      </span>
                    </p>
                  )}
                  <ProgressBar done={featured.done} total={featured.total} className="mt-6" />
                  <p className="mt-2 text-sm text-muted">{progressLabel(featured.done, featured.total)}</p>
                  <span className="btn btn-primary mt-7 self-start">
                    {featured.state === "new" ? "Commencer la formation" : "Reprendre la leçon"}
                  </span>
                </div>
              </Link>
            </article>
          )}

          {/* With a single course the card above already says it all. */}
          {cards.length > 1 && (
            <dl className="card mt-6 grid grid-cols-3 divide-x divide-line text-center">
              {[
                { label: "Formations", value: String(cards.length) },
                { label: "Leçons terminées", value: `${doneLessons} / ${totalLessons}` },
                { label: "Progression", value: `${percent} %` },
              ].map((stat) => (
                <div key={stat.label} className="flex min-w-0 flex-col-reverse px-2 py-5 sm:px-4 sm:py-6">
                  <dt className="mt-1 text-xs text-muted sm:text-sm">{stat.label}</dt>
                  <dd className="whitespace-nowrap font-display text-2xl sm:text-4xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {others.length > 0 && (
            <section className="mt-14">
              <h2 className="text-3xl md:text-4xl">{featured ? "Mes autres formations" : "Mes formations"}</h2>
              <ul className="mt-6 grid gap-6 lg:grid-cols-2">
                {others.map(({ enrollment, course, total, done, upNext, state }) => (
                  <CourseRow key={enrollment.id} course={course}>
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
                  </CourseRow>
                ))}
              </ul>
            </section>
          )}

          <Suggestions title="Pour aller plus loin" courses={suggestions} />
        </>
      )}
    </SpaceShell>
  );
}
