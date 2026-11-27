import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { loginUrl } from "@/lib/auth0";
import { completedOf, getCurrentUser, payloadClient } from "@/lib/data";
import { toggleLesson } from "../actions";

export const metadata: Metadata = { title: "Ma formation", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lecon?: string }> };

/** Turns a pasted YouTube or Vimeo link into its embeddable player address. */
function embedUrl(url: string) {
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}?rel=0`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ slug }, { lecon }] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl(`/espace-eleve/${slug}`));

  const payload = await payloadClient();
  // Read with full access to get the video links; the enrollment check below is what protects them.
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
  if (!enrollment && user.role !== "owner") redirect(`/formations/${slug}`);

  const modules = course.modules ?? [];
  const lessons = modules.flatMap((module) => module.lessons ?? []);
  const completed = new Set(enrollment ? completedOf(enrollment) : []);
  const current =
    lessons.find((lesson) => lesson.id === lecon) ??
    lessons.find((lesson) => lesson.id && !completed.has(lesson.id)) ??
    lessons[0];

  if (!current) {
    return (
      <section className="shell max-w-2xl py-20 text-center">
        <h1 className="text-4xl md:text-5xl">{course.title}</h1>
        <p className="mt-4 text-lg text-muted">
          Le programme de cette formation est en cours de mise en ligne. Vous serez prévenue dès que les premières
          leçons sont disponibles.
        </p>
        <Link href="/espace-eleve" className="btn btn-primary mt-8">
          Retour à mes formations
        </Link>
      </section>
    );
  }

  const index = lessons.indexOf(current);
  const next = lessons[index + 1];
  const isDone = Boolean(current.id && completed.has(current.id));
  const embed = current.videoUrl ? embedUrl(current.videoUrl) : null;

  return (
    <section className="shell grid gap-10 py-10 md:py-14 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
          <Link href="/espace-eleve" className="link-underline">
            Mes formations
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{course.title}</span>
        </nav>

        <div className="mt-6 aspect-video overflow-hidden rounded-[var(--radius)] bg-inverse">
          {embed ? (
            <iframe
              src={embed}
              title={current.title}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full"
            />
          ) : current.videoUrl ? (
            <video key={current.id} controls playsInline controlsList="nodownload" className="h-full w-full" src={current.videoUrl} />
          ) : (
            <div className="on-inverse flex h-full flex-col items-center justify-center p-8 text-center text-inverse-ink">
              <p className="font-display text-2xl">La vidéo de cette leçon arrive bientôt</p>
              <p className="mt-2 max-w-sm text-sm opacity-75">
                Elle est en cours de mise en ligne. Les autres leçons restent accessibles dans le programme.
              </p>
            </div>
          )}
        </div>

        <p className="eyebrow mt-8">
          Leçon {index + 1} sur {lessons.length}
        </p>
        <h1 className="mt-2 text-3xl md:text-4xl">{current.title}</h1>
        {current.notes && <p className="mt-4 whitespace-pre-line text-muted">{current.notes}</p>}

        <div className="mt-8 flex flex-wrap gap-3">
          {enrollment && current.id && (
            <form action={toggleLesson}>
              <input type="hidden" name="courseId" value={course.id} />
              <input type="hidden" name="lessonId" value={current.id} />
              <input type="hidden" name="slug" value={course.slug} />
              <button type="submit" className={isDone ? "btn btn-ghost" : "btn btn-primary"}>
                {isDone ? "Marquer comme non terminée" : "Marquer comme terminée"}
              </button>
            </form>
          )}
          {next?.id && (
            <Link href={`/espace-eleve/${course.slug}?lecon=${next.id}`} className="btn btn-dark">
              Leçon suivante
            </Link>
          )}
        </div>
      </div>

      <aside aria-label="Programme de la formation">
        <div className="card overflow-hidden lg:sticky lg:top-24">
          <div className="border-b border-line p-5">
            <h2 className="text-xl">{course.title}</h2>
            <p className="mt-1 text-sm text-muted">
              {lessons.filter((lesson) => lesson.id && completed.has(lesson.id)).length} sur {lessons.length} leçons terminées
            </p>
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {modules.map((module, moduleIndex) => (
              <div key={module.id ?? moduleIndex} className="border-b border-line last:border-b-0">
                <h3 className="px-5 pt-4 font-sans text-sm font-semibold tracking-normal">{module.title}</h3>
                <ol className="p-2">
                  {(module.lessons ?? []).map((lesson) => {
                    const active = lesson.id === current.id;
                    const done = Boolean(lesson.id && completed.has(lesson.id));
                    return (
                      <li key={lesson.id}>
                        <Link
                          href={`/espace-eleve/${course.slug}?lecon=${lesson.id}`}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm ${
                            active ? "bg-canvas font-semibold" : "hover:bg-canvas"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] ${
                              done ? "border-accent bg-accent text-accent-ink" : "border-line"
                            }`}
                          >
                            {done ? "✓" : ""}
                          </span>
                          <span className="flex-1">
                            {lesson.title}
                            {done && <span className="sr-only"> (terminée)</span>}
                          </span>
                          {lesson.duration && <span className="shrink-0 text-xs font-normal text-muted">{lesson.duration}</span>}
                        </Link>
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
