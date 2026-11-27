import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartButton } from "@/components/cart";
import { Photo } from "@/components/Photo";
import { Reveal } from "@/components/Reveal";
import { baseUrl } from "@/lib/auth0";
import { formatPrice, getCourseBySlug, getCurrentUser, lessonCount, mediaOf, ownedCourseIds } from "@/lib/data";
import { jsonLdHtml, pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: "Formation introuvable" };
  return pageMeta({
    title: course.title,
    description: course.short,
    path: `/formations/${course.slug}`,
    image: mediaOf(course.image)?.url,
  });
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params;
  const [course, user] = await Promise.all([getCourseBySlug(slug), getCurrentUser()]);
  if (!course) notFound();

  const owned = user ? await ownedCourseIds(user.id) : new Set<number>();
  const included = (course.includes ?? []).filter((item) => typeof item === "object");
  const isOwned = course.isBundle
    ? included.length > 0 && included.every((item) => owned.has(item.id))
    : owned.has(course.id);
  const lessons = course.isBundle ? included.reduce((sum, item) => sum + lessonCount(item), 0) : lessonCount(course);
  const facts = [
    course.duration ? { label: "Durée", value: course.duration } : null,
    lessons ? { label: "Leçons", value: String(lessons) } : null,
    course.level ? { label: "Niveau", value: course.level } : null,
    { label: "Accès", value: "À vie" },
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  const base = baseUrl();
  const url = `${base}/formations/${course.slug}`;
  const image = mediaOf(course.image)?.url;
  // "12 h de vidéo" becomes PT12H, the form search engines expect. Any other wording is left out.
  const hours = course.duration?.match(/(\d+)\s*h/i)?.[1];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Course",
        "@id": `${url}#course`,
        name: course.title,
        description: course.description || course.short,
        url,
        image: image ? new URL(image, base).toString() : undefined,
        inLanguage: "fr",
        educationalLevel: course.level || undefined,
        teaches: course.outcomes?.map((outcome) => outcome.text),
        syllabusSections: course.isBundle
          ? undefined
          : course.modules?.map((module) => ({ "@type": "Syllabus", name: module.title })),
        hasPart: course.isBundle
          ? included.map((item) => ({ "@type": "Course", name: item.title, url: `${base}/formations/${item.slug}` }))
          : undefined,
        provider: { "@id": `${base}/#organization` },
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: "Online",
          courseWorkload: hours ? `PT${hours}H` : undefined,
        },
        offers: {
          "@type": "Offer",
          category: "Paid",
          price: course.price,
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: base },
          { "@type": "ListItem", position: 2, name: "Formations", item: `${base}/formations` },
          { "@type": "ListItem", position: 3, name: course.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <section className="shell pb-10 pt-8 md:pt-12">
        <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
          <Link href="/formations" className="link-underline">
            Formations
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{course.title}</span>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
          <div>
            {course.tag && <p className="eyebrow rise">{course.tag}</p>}
            <h1 className="rise mt-3 text-4xl md:text-6xl">{course.title}</h1>
            <p className="rise mt-5 max-w-2xl text-lg text-muted md:text-xl">{course.short}</p>
            <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-[var(--radius)] bg-inverse">
              <Photo media={course.image} sizes="(min-width: 1024px) 680px, 100vw" priority className="unveil" />
            </div>
          </div>

          <aside className="lg:pt-10">
            <div className="card p-6 md:p-8">
              <p className="flex items-baseline gap-3">
                <span className="font-display text-5xl">{formatPrice(course.price)}</span>
                {course.oldPrice && course.oldPrice > course.price ? (
                  <span className="text-lg text-muted line-through">{formatPrice(course.oldPrice)}</span>
                ) : null}
              </p>
              <p className="mt-1 text-sm text-muted">Paiement unique, sécurisé par Stripe.</p>
              <AddToCartButton slug={course.slug} owned={isOwned} className="btn btn-primary mt-6 w-full" />
              {user?.role === "owner" && !course.isBundle && (
                <Link href={`/espace-eleve/${course.slug}`} className="btn btn-ghost btn-sm mt-3 w-full">
                  Voir la formation comme une élève
                </Link>
              )}
              <dl className="mt-6 border-t border-line">
                {facts.map((fact) => (
                  <div key={fact.label} className="flex justify-between gap-4 border-b border-line py-3 text-sm">
                    <dt className="text-muted">{fact.label}</dt>
                    <dd className="text-right font-medium">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-sm text-muted">
                Une question avant d'acheter ?{" "}
                <Link href="/contact" className="font-medium text-ink underline underline-offset-2">
                  Écrivez-nous
                </Link>
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="shell grid gap-14 pb-20 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-14">
          {course.description && (
            <Reveal>
              <h2 className="text-3xl md:text-4xl">À propos de cette formation</h2>
              <p className="mt-4 whitespace-pre-line text-lg text-muted">{course.description}</p>
            </Reveal>
          )}

          {course.outcomes && course.outcomes.length > 0 && (
            <Reveal>
              <h2 className="text-3xl md:text-4xl">Ce que vous saurez faire</h2>
              <ul className="mt-6 border-t border-line">
                {course.outcomes.map((outcome, index) => (
                  <li key={outcome.id ?? index} className="flex gap-4 border-b border-line py-4">
                    <span className="font-display text-accent" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {outcome.text}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          {course.isBundle && included.length > 0 && (
            <Reveal>
              <h2 className="text-3xl md:text-4xl">Les formations du pack</h2>
              <ul className="mt-6 grid gap-4">
                {included.map((item) => (
                  <li key={item.id} className="card p-6">
                    <h3 className="text-2xl">
                      <Link href={`/formations/${item.slug}`} className="hover:text-accent">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-muted">{item.short}</p>
                    <p className="mt-3 text-sm text-muted">
                      Vendue seule {formatPrice(item.price)} ·{" "}
                      <Link href={`/formations/${item.slug}`} className="font-medium text-ink underline underline-offset-2">
                        Voir le programme
                      </Link>
                    </p>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          {!course.isBundle && course.modules && course.modules.length > 0 && (
            <Reveal>
              <h2 className="text-3xl md:text-4xl">Le programme</h2>
              <div className="mt-6 border-t border-line">
                {course.modules.map((module, index) => (
                  <details key={module.id ?? index} className="border-b border-line" open={index === 0}>
                    <summary className="flex items-center justify-between gap-6 py-5">
                      <span className="text-lg font-medium">{module.title}</span>
                      <span className="flex items-center gap-4 text-sm text-muted">
                        {module.lessons?.length ?? 0} leçons
                        <span className="chevron text-2xl leading-none text-accent" aria-hidden="true">
                          +
                        </span>
                      </span>
                    </summary>
                    <ol className="pb-5">
                      {(module.lessons ?? []).map((lesson, lessonIndex) => (
                        <li key={lesson.id ?? lessonIndex} className="flex justify-between gap-4 py-2 text-muted">
                          <span>{lesson.title}</span>
                          <span className="shrink-0 text-sm">
                            {lesson.freePreview ? "Extrait gratuit" : lesson.duration}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </details>
                ))}
              </div>
            </Reveal>
          )}
        </div>

        {course.bonus && course.bonus.length > 0 && (
          <Reveal className="lg:pt-2">
            <div className="rounded-[var(--radius)] border border-line p-6 md:p-8">
              <h2 className="text-2xl">Inclus avec la formation</h2>
              <ul className="mt-4 space-y-3 text-muted">
                {course.bonus.map((bonus, index) => (
                  <li key={bonus.id ?? index} className="flex gap-3">
                    <span className="text-accent" aria-hidden="true">
                      +
                    </span>
                    {bonus.text}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        )}
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
    </>
  );
}
