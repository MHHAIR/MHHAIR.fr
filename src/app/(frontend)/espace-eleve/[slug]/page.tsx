import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProgressBar, progressLabel } from "@/components/eleve/ProgressBar";
import { SubmitButton } from "@/components/eleve/SubmitButton";
import { loginUrl } from "@/lib/auth0";
import { completedOf, getCurrentUser, payloadClient } from "@/lib/data";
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
  /** The single gate for video links and notes: every read of them below goes through it. */
  const canWatch = (lesson: (typeof lessons)[number]) => access === "full" || lesson.freePreview === true;

  const completed = new Set(enrollment ? completedOf(enrollment) : []);
  const requested = lecon ? lessons.find((lesson) => lesson.id === lecon) : undefined;
  const current =
    requested ??
    (access === "preview"
      ? lessons.find((lesson) => lesson.freePreview)
      : // Resume where the student left off: the first lesson not yet finished.
        (lessons.find((lesson) => lesson.id && !completed.has(lesson.id)) ?? lessons[0]));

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
  const videoUrl = unlocked ? current.videoUrl : null;
  const notes = unlocked ? current.notes : null;
  const embed = videoUrl ? embedUrl(videoUrl) : null;
  const lessonHref = (id: string | null | undefined) => `/espace-eleve/${course.slug}?lecon=${id ?? ""}`;
  const salesHref = `/formations/${course.slug}`;

  return (
    <section className="shell grid gap-10 py-10 md:py-14 lg:grid-cols-[1.6fr_1fr]">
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

        <div className="mt-4 aspect-video overflow-hidden rounded-[var(--radius)] bg-inverse">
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
            <video key={current.id} controls playsInline controlsList="nodownload" className="h-full w-full" src={videoUrl} />
          ) : (
            <div className="on-inverse flex h-full flex-col items-center justify-center p-6 text-center text-inverse-ink">
              {unlocked ? (
                <>
                  <p className="font-display text-xl sm:text-2xl">La vidéo de cette leçon arrive bientôt</p>
                  <p className="mt-2 max-w-sm text-sm opacity-75">
                    Elle est en cours de mise en ligne. Les autres leçons restent accessibles dans le programme.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-xl sm:text-2xl">Cette leçon est réservée aux élèves</p>
                  <Link href={salesHref} className="btn btn-primary btn-sm mt-4 min-h-11">
                    Voir la formation complète
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        <p className="eyebrow mt-8">
          Leçon {index + 1} sur {lessons.length}
          {isDone && " · Terminée"}
        </p>
        <h1 className="mt-2 text-3xl [overflow-wrap:anywhere] md:text-4xl">{current.title}</h1>
        {notes && <p className="mt-4 whitespace-pre-line text-muted [overflow-wrap:anywhere]">{notes}</p>}

        {access === "full" && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {enrollment && current.id && (
              <form action={setLessonDone} className="flex">
                <input type="hidden" name="courseId" value={course.id} />
                <input type="hidden" name="lessonId" value={current.id} />
                <input type="hidden" name="done" value={isDone ? "0" : "1"} />
                <SubmitButton
                  pendingLabel="Enregistrement…"
                  className={`w-full sm:w-auto ${isDone ? "btn btn-ghost" : "btn btn-primary"}`}
                >
                  {isDone ? "Marquer comme non terminée" : next ? "Terminer et continuer" : "Marquer comme terminée"}
                </SubmitButton>
              </form>
            )}
            {next?.id && (
              <Link href={lessonHref(next.id)} className={isDone || !enrollment ? "btn btn-dark" : "btn btn-ghost"}>
                Leçon suivante
              </Link>
            )}
            {previous?.id && (
              <Link href={lessonHref(previous.id)} className="btn btn-ghost">
                Leçon précédente
              </Link>
            )}
          </div>
        )}

        {enrollment && lessons.length > 0 && doneCount === lessons.length && (
          <p className="mt-6 text-muted" role="status">
            Vous avez terminé toutes les leçons de cette formation. Vous pouvez les revoir quand vous voulez.{" "}
            <Link href="/formations" className="font-medium text-ink underline underline-offset-2">
              Découvrir les autres formations
            </Link>
          </p>
        )}
        {!enrollment && access === "full" && (
          <p className="mt-6 text-sm text-muted">
            Vous voyez cette formation en tant qu'owner : la progression n'est pas enregistrée.
          </p>
        )}
      </div>

      <aside aria-label="Programme de la formation" className="min-w-0">
        <div className="card overflow-hidden lg:sticky lg:top-24">
          <div className="border-b border-line p-5">
            <h2 className="text-xl [overflow-wrap:anywhere]">{course.title}</h2>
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
          <div className="lg:max-h-[65vh] lg:overflow-y-auto">
            {modules.map((module, moduleIndex) => (
              <div key={module.id ?? moduleIndex} className="border-b border-line last:border-b-0">
                <h3 className="px-5 pt-4 font-sans text-sm font-semibold tracking-normal">{module.title}</h3>
                <ol className="p-2">
                  {(module.lessons ?? []).map((lesson, lessonIndex) => {
                    const active = lesson.id === current.id;
                    const done = Boolean(lesson.id && completed.has(lesson.id));
                    const row = (
                      <>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] ${
                            done ? "border-accent bg-accent text-accent-ink" : "border-line"
                          }`}
                        >
                          {done ? "✓" : ""}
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
                            className={`flex items-start gap-3 rounded-lg px-3 py-3 text-sm ${
                              active ? "bg-canvas font-semibold" : "hover:bg-canvas"
                            }`}
                          >
                            {row}
                          </Link>
                        ) : (
                          <div className="flex items-start gap-3 px-3 py-3 text-sm text-muted">{row}</div>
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
