import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LessonVideo } from "@/components/eleve/LessonVideo";
import { ProgressBar, progressLabel } from "@/components/eleve/ProgressBar";
import { SubmitButton } from "@/components/eleve/SubmitButton";
import { loginUrl } from "@/lib/auth0";
import { completedOf, getCurrentUser, payloadClient, relationId } from "@/lib/data";
import { chapterOf, lastOpenChapter } from "@/lib/progress";
import { setLessonDone } from "../actions";

export const metadata: Metadata = { title: "Ma formation", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lecon?: string | string[] }> };

/** Turns a pasted YouTube or Vimeo link into its embeddable player address. */
function embedUrl(url: string) {
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}?rel=0`;
  // Unlisted Vimeo videos carry a private hash (vimeo.com/123/abc or ?h=abc); the player refuses them without it.
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+)|\?(?:.*&)?h=([0-9a-f]+))?/);
  if (vimeo) {
    const hash = vimeo[2] ?? vimeo[3];
    return `https://player.vimeo.com/video/${vimeo[1]}${hash ? `?h=${hash}` : ""}`;
  }
  return null;
}

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const lecon = typeof query.lecon === "string" ? query.lecon : undefined;
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl(`/espace-eleve/${slug}${lecon ? `?lecon=${encodeURIComponent(lecon)}` : ""}`));

  const payload = await payloadClient();
  // Read with full access to get the video links; the access level computed below is what protects them.
  const found = await payload.find({
    collection: "courses",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const course = found.docs[0];
  if (!course || course.isBundle) notFound();

  const enrollments = await payload.find({
    collection: "enrollments",
    where: { user: { equals: user.id }, course: { equals: course.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const enrollment = enrollments.docs[0];

  const modules = course.modules ?? [];
  const lessons = modules.flatMap((module) => module.lessons ?? []);

  // "full": enrolled student or owner. "preview": signed-in visitor, free-preview lessons only.
  const access: "full" | "preview" = enrollment || user.role === "owner" ? "full" : "preview";
  if (access === "preview") {
    // Nothing to preview (or the course is not on sale): back to the public page, which 404s for a draft.
    const hasPreview = course.published === true && lessons.some((lesson) => lesson.freePreview);
    if (!hasPreview) redirect(`/formations/${slug}`);
  }
  const completed = new Set(enrollment ? completedOf(enrollment) : []);

  // A student opens the chapters one after the other: each one unlocks when the lessons of the
  // chapters before it are finished. The owner, who checks her own courses, sees everything.
  const student = Boolean(enrollment) && user.role !== "owner";
  const openChapter = student ? lastOpenChapter(modules, completed) : modules.length - 1;
  const chapterIndex = (lesson: (typeof lessons)[number]) => (lesson.id ? chapterOf(modules, lesson.id) : -1);
  const isLocked = (lesson: (typeof lessons)[number]) => student && chapterIndex(lesson) > openChapter;

  /** The single gate for video links and notes: every read of them below goes through it. */
  const canWatch = (lesson: (typeof lessons)[number]) =>
    access === "full" ? !isLocked(lesson) : lesson.freePreview === true;

  const requested = lecon ? lessons.find((lesson) => lesson.id === lecon) : undefined;
  /** Where the student left off: the first lesson not yet finished. It is always in an open chapter. */
  const resume = lessons.find((lesson) => lesson.id && !completed.has(lesson.id)) ?? lessons[0];
  const current =
    requested ??
    (access === "preview"
      ? lessons.find((lesson) => lesson.freePreview)
      : resume);

  if (!current) {
    return (
      <section className="shell max-w-2xl py-20 text-center">
        <h1 className="text-4xl md:text-5xl">{course.title}</h1>
        <p className="mt-4 text-lg text-muted">
          Le programme de cette formation est en cours de mise en ligne. Les premières leçons apparaîtront ici dès
          qu'elles sont prêtes.
        </p>
        <Link href="/espace-eleve" className="btn btn-primary mt-8">
          Revenir à mes formations
        </Link>
      </section>
    );
  }

  const index = lessons.indexOf(current);
  const previous = access === "full" ? lessons[index - 1] : undefined;
  const next = access === "full" ? lessons[index + 1] : undefined;
  const isDone = Boolean(current.id && completed.has(current.id));
  const doneCount = lessons.filter((lesson) => lesson.id && completed.has(lesson.id)).length;
  const unlocked = canWatch(current);
  /** A lesson of a chapter the student has not reached yet: no video, no notes, nothing to tick. */
  const locked = isLocked(current);
  const nextLocked = next ? isLocked(next) : false;

  // The refund guarantee ends when the second chapter is started: keep the date of that first visit.
  if (student && enrollment && !enrollment.secondSectionAt && !locked && chapterIndex(current) >= 1) {
    await payload
      .update({
        collection: "enrollments",
        id: enrollment.id,
        data: { secondSectionAt: new Date().toISOString() },
        overrideAccess: true,
      })
      .catch((error: unknown) => payload.logger.error({ err: error }, "second chapter date"));
  }

  const videoUrl = unlocked ? current.videoUrl : null;
  const notes = unlocked ? current.notes : null;
  const embed = videoUrl ? embedUrl(videoUrl) : null;
  const lessonHref = (id: string | null | undefined) => `/espace-eleve/${course.slug}?lecon=${id ?? ""}`;

  // Bonus files of the course. Only their names are read here; the download route checks access again.
  const documentIds = access === "full" ? (course.documents ?? []).map(relationId).filter((id) => id > 0) : [];
  const documents = documentIds.length
    ? (
        await payload.find({
          collection: "documents",
          where: { id: { in: documentIds } },
          limit: documentIds.length,
          depth: 0,
          overrideAccess: true,
        })
      ).docs.sort((a, b) => documentIds.indexOf(a.id) - documentIds.indexOf(b.id))
    : [];
  const salesHref = `/formations/${course.slug}`;

  return (
    // Wider than the other pages: a lesson is watched, so the player takes the room a large screen
    // offers while the programme keeps a fixed, readable width beside it.
    <section className="mx-auto grid w-full max-w-[112rem] gap-8 px-5 py-8 md:px-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_25rem] xl:gap-12 2xl:grid-cols-[minmax(0,1fr)_28rem] 2xl:px-12">
      {/* min-w-0: without it a long title or the player could push the column wider than a phone screen. */}
      <div className="min-w-0">
        <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
          <Link href="/espace-eleve" className="link-underline inline-flex min-h-11 items-center">
            Mes formations
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="[overflow-wrap:anywhere]">{course.title}</span>
        </nav>

        {access === "preview" && unlocked && (
          <div className="card mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              <span className="font-semibold">Vous regardez un extrait gratuit.</span>{" "}
              <span className="text-muted">Les autres leçons s'ouvrent avec la formation complète.</span>
            </p>
            <Link href={salesHref} className="btn btn-primary btn-sm min-h-11 shrink-0">
              Voir la formation complète
            </Link>
          </div>
        )}

        <div className="relative mt-3 aspect-video overflow-hidden rounded-[var(--radius)] bg-inverse">
          {embed ? (
            <iframe
              key={current.id}
              src={embed}
              title={current.title}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
              // YouTube refuses to play when the page hides where the request comes from.
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-full w-full"
            />
          ) : videoUrl ? (
            <LessonVideo key={current.id} src={videoUrl} />
          ) : (
            <div className="on-inverse relative flex h-full flex-col items-center justify-center p-6 text-center text-inverse-ink">
              {/* A soft glow behind the message, so the empty player does not read as a broken video. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--c-accent)_26%,transparent),transparent_62%)]"
              />
              <span
                aria-hidden="true"
                className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-inverse-ink/30 sm:h-16 sm:w-16"
              >
                <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5 fill-current opacity-80 sm:h-6 sm:w-6">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              {locked ? (
                <>
                  <p className="relative font-display text-xl sm:text-2xl 2xl:text-3xl">
                    Ce chapitre n'est pas encore ouvert
                  </p>
                  <p className="relative mt-2 max-w-sm text-sm opacity-75 2xl:text-base">
                    Il s'ouvre dès que toutes les leçons du chapitre précédent sont terminées.
                  </p>
                  {resume?.id && (
                    <Link href={lessonHref(resume.id)} className="btn btn-primary btn-sm relative mt-4 min-h-11">
                      Reprendre où j'en suis
                    </Link>
                  )}
                </>
              ) : unlocked ? (
                <>
                  <p className="relative font-display text-xl sm:text-2xl 2xl:text-3xl">
                    La vidéo de cette leçon arrive bientôt
                  </p>
                  <p className="relative mt-2 max-w-sm text-sm opacity-75 2xl:text-base">
                    Elle est en cours de mise en ligne. Les autres leçons restent accessibles dans le programme.
                  </p>
                </>
              ) : (
                <>
                  <p className="relative font-display text-xl sm:text-2xl 2xl:text-3xl">
                    Cette leçon est réservée aux élèves
                  </p>
                  <Link href={salesHref} className="btn btn-primary btn-sm relative mt-4 min-h-11">
                    Voir la formation complète
                  </Link>
                </>
              )}
            </div>
          )}
          {/* The student's email printed over the picture: a recording that leaks names its source.
              It lets clicks through, so the player's own controls keep working. */}
          {videoUrl && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none text-[11px] font-medium text-white/30 mix-blend-difference sm:text-xs"
            >
              <span className="absolute left-[6%] top-[12%]">{user.email}</span>
              <span className="absolute right-[6%] top-[46%]">{user.email}</span>
              <span className="absolute bottom-[18%] left-[30%]">{user.email}</span>
            </div>
          )}
        </div>

        {videoUrl && (
          <p className="mt-3 text-xs text-muted">
            Vidéo réservée à votre compte ({user.email}). Son enregistrement et son partage sont interdits.
          </p>
        )}

        {/* Title on the left, the one action of the page on the right once there is room for both. */}
        <div className="mt-6 flex flex-col gap-5 md:mt-8 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
          <div className="min-w-0">
            <p className="eyebrow">
              Leçon {index + 1} sur {lessons.length}
              {isDone && " · Terminée"}
            </p>
            <h1 className="mt-2 text-3xl [overflow-wrap:anywhere] md:text-4xl 2xl:text-5xl">{current.title}</h1>
          </div>
          {enrollment && current.id && !locked && (
            <form action={setLessonDone} className="flex shrink-0">
              <input type="hidden" name="courseId" value={course.id} />
              <input type="hidden" name="lessonId" value={current.id} />
              <input type="hidden" name="done" value={isDone ? "0" : "1"} />
              <SubmitButton
                pendingLabel="Enregistrement…"
                className={`w-full sm:w-auto ${isDone ? "btn btn-ghost" : "btn btn-primary"}`}
              >
                {isDone ? "Marquer comme non terminée" : next && !nextLocked ? "Terminer et continuer" : "Marquer comme terminée"}
              </SubmitButton>
            </form>
          )}
        </div>

        {notes && (
          <div className="mt-6 max-w-3xl border-l-2 border-accent pl-5">
            <h2 className="eyebrow">Notes de la leçon</h2>
            <p className="mt-2 whitespace-pre-line text-muted [overflow-wrap:anywhere]">{notes}</p>
          </div>
        )}

        {/* Previous on the left, next on the right, each with the title of the lesson it leads to. */}
        {(previous?.id || next?.id) && (
          <nav aria-label="Leçons voisines" className="mt-8 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
            {previous?.id ? (
              <Link
                href={lessonHref(previous.id)}
                className="flex min-h-16 flex-col justify-center rounded-[var(--radius)] border border-line px-5 py-4 hover:border-ink"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  <span aria-hidden="true">← </span>Leçon précédente
                </span>
                <span className="mt-1 font-medium [overflow-wrap:anywhere]">{previous.title}</span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next?.id && nextLocked && (
              // The next lesson starts a chapter that is still closed: say what opens it instead of a dead link.
              <div className="flex min-h-16 flex-col justify-center rounded-[var(--radius)] border border-dashed border-line px-5 py-4 text-muted sm:items-end sm:text-right">
                <span className="text-xs font-semibold uppercase tracking-[0.14em]">Chapitre suivant verrouillé</span>
                <span className="mt-1 text-sm">Terminez toutes les leçons de ce chapitre pour l'ouvrir.</span>
              </div>
            )}
            {next?.id && !nextLocked && (
              <Link
                href={lessonHref(next.id)}
                // Filled when moving on is the obvious next step; outlined while the lesson is still to finish.
                className={`flex min-h-16 flex-col justify-center rounded-[var(--radius)] border px-5 py-4 sm:items-end sm:text-right ${
                  isDone || !enrollment ? "border-ink bg-ink text-canvas hover:opacity-90" : "border-line hover:border-ink"
                }`}
              >
                <span className="text-xs font-semibold uppercase tracking-[0.14em] opacity-70">
                  Leçon suivante<span aria-hidden="true"> →</span>
                </span>
                <span className="mt-1 font-medium [overflow-wrap:anywhere]">{next.title}</span>
              </Link>
            )}
          </nav>
        )}

        {documents.length > 0 && (
          <section aria-labelledby="documents-titre" className="mt-8 border-t border-line pt-6">
            <h2 id="documents-titre" className="eyebrow">
              Documents de la formation
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {documents.map((document) => (
                <li key={document.id}>
                  {/* A plain link: the route answers with the file itself, not with a page. */}
                  <a
                    href={`/espace-eleve/${course.slug}/documents/${document.id}`}
                    className="flex min-h-14 items-center justify-between gap-4 rounded-[var(--radius)] border border-line px-5 py-3 hover:border-ink"
                  >
                    <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{document.title}</span>
                    <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                      Télécharger
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {enrollment && lessons.length > 0 && doneCount === lessons.length && (
          <p className="mt-6 text-muted" role="status">
            Vous avez terminé toutes les leçons de cette formation. Vous pouvez les revoir quand vous voulez.{" "}
            <Link
              href={`/espace-eleve/${course.slug}/attestation`}
              className="font-medium text-ink underline underline-offset-2"
            >
              Obtenir mon attestation de suivi
            </Link>
            {" · "}
            <Link href="/formations" className="font-medium text-ink underline underline-offset-2">
              Découvrir les autres formations
            </Link>
          </p>
        )}
        {!enrollment && access === "full" && (
          <p className="mt-6 text-sm text-muted">
            Vous voyez cette formation en tant que gérante : la progression n'est pas enregistrée.
          </p>
        )}
      </div>

      <aside aria-label="Programme de la formation" className="min-w-0">
        {/* As tall as the screen allows: the list scrolls inside, the heading and progress stay in view. */}
        <div className="card overflow-hidden lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col">
          <div className="border-b border-line p-5 lg:shrink-0">
            <p className="eyebrow">Programme</p>
            <h2 className="mt-1.5 text-xl [overflow-wrap:anywhere]">{course.title}</h2>
            {enrollment ? (
              <>
                <p className="mt-1 text-sm text-muted">{progressLabel(doneCount, lessons.length)}</p>
                <ProgressBar done={doneCount} total={lessons.length} className="mt-3" />
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">
                {lessons.length} leçon{lessons.length > 1 ? "s" : ""}
              </p>
            )}
          </div>
          {/* Inner scrolling only on large screens, where the card is sticky; on a phone the page itself scrolls. */}
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:[scrollbar-color:color-mix(in_srgb,var(--c-ink)_25%,transparent)_transparent] lg:[scrollbar-width:thin]">
            {modules.map((module, moduleIndex) => (
              <div key={module.id ?? moduleIndex} className="border-b border-line last:border-b-0">
                <div className="flex items-baseline justify-between gap-3 px-5 pt-4">
                  <h3 className="font-sans text-sm font-semibold tracking-normal [overflow-wrap:anywhere]">
                    {module.title}
                  </h3>
                  <span className="shrink-0 text-xs text-muted">
                    {student && moduleIndex > openChapter
                      ? "Verrouillé"
                      : `${(module.lessons ?? []).length} leçon${(module.lessons ?? []).length > 1 ? "s" : ""}`}
                  </span>
                </div>
                <ol className="p-2">
                  {(module.lessons ?? []).map((lesson, lessonIndex) => {
                    const active = lesson.id === current.id;
                    const done = Boolean(lesson.id && completed.has(lesson.id));
                    const row = (
                      <>
                        <span
                          aria-hidden="true"
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums ${
                            done
                              ? "border-accent bg-accent text-accent-ink"
                              : active
                                ? "border-ink bg-ink text-canvas"
                                : "border-line text-muted"
                          }`}
                        >
                          {done ? "✓" : lessons.indexOf(lesson) + 1}
                        </span>
                        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                          {lesson.title}
                          {done && <span className="sr-only"> (terminée)</span>}
                        </span>
                        <span className="shrink-0 text-xs font-normal text-muted">
                          {access === "preview" ? (lesson.freePreview ? "Extrait gratuit" : "Réservée") : lesson.duration}
                        </span>
                      </>
                    );
                    return (
                      <li key={lesson.id ?? lessonIndex}>
                        {canWatch(lesson) && lesson.id ? (
                          <Link
                            href={lessonHref(lesson.id)}
                            aria-current={active ? "true" : undefined}
                            // py-3 keeps each row at least 44px tall for touch.
                            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                              active ? "bg-canvas font-semibold shadow-[inset_3px_0_0_var(--c-accent)]" : "hover:bg-canvas"
                            }`}
                          >
                            {row}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-3 px-3 py-2.5 text-sm text-muted">{row}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </section>
  );
}
