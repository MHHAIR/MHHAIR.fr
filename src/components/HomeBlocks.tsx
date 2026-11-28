import Link from "next/link";
import type { CSSProperties } from "react";
import { formatPrice } from "@/lib/data";
import { jsonLdHtml } from "@/lib/seo";
import type { Course, Home } from "@/payload-types";
import { AutoplayVideo } from "./AutoplayVideo";
import { AddToCartButton } from "./cart";
import { CourseCard } from "./CourseCard";
import { GalleryCarousel, type GalleryImage } from "./GalleryCarousel";
import { Photo } from "./Photo";
import { Reveal } from "./Reveal";

type Block = NonNullable<Home["layout"]>[number];
type BlockOf<T extends Block["blockType"]> = Extract<Block, { blockType: T }>;
type Context = { courses: Course[]; owned: Set<number> };

const rise = (delay: number) => ({ "--rise-delay": `${delay}ms` }) as CSSProperties;

function SectionHeading({ title, subtitle, eyebrow }: { title: string; subtitle?: string | null; eyebrow?: string }) {
  return (
    <Reveal className="max-w-2xl">
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="text-4xl md:text-5xl">{title}</h2>
      {subtitle && <p className="mt-4 text-lg text-muted">{subtitle}</p>}
    </Reveal>
  );
}

function Hero({ block }: { block: BlockOf<"hero"> }) {
  const { image, imageSecondary } = block;
  return (
    // Text on the left; the photo fills the whole right half, edge to edge and as tall as the
    // screen under the header. On phones the photo comes first, then the text.
    <section className="grid overflow-hidden lg:h-[calc(100dvh-4.5rem)] lg:min-h-[36rem] lg:grid-cols-2">
      <div className="relative aspect-[4/5] max-h-[70dvh] w-full bg-accent-soft lg:order-last lg:aspect-auto lg:max-h-none">
        <Photo
          media={image}
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
          className="unveil object-[center_30%]"
        />
        {imageSecondary && (
          <div
            className="rise absolute bottom-6 right-6 hidden aspect-[3/4] w-[26%] overflow-hidden rounded-[var(--radius)] border-4 border-canvas bg-inverse sm:block"
            style={rise(450)}
          >
            <Photo media={imageSecondary} sizes="220px" />
          </div>
        )}
      </div>

      <div className="flex items-center px-5 py-12 md:px-8 md:py-16 lg:justify-end lg:px-14 xl:px-20">
        {/* The text block and its type scale with the screen so the half never looks empty. */}
        <div className="w-full max-w-xl xl:max-w-2xl 2xl:max-w-3xl">
          {block.eyebrow && (
            <p className="eyebrow rise" style={rise(0)}>
              {block.eyebrow}
            </p>
          )}
          <h1 className="rise mt-4 text-[2.75rem] md:text-6xl lg:text-[clamp(3rem,4.6vw,5.75rem)]" style={rise(80)}>
            {block.title}
          </h1>
          {block.lead && (
            <p className="rise mt-6 max-w-2xl text-lg text-muted md:text-xl 2xl:text-2xl" style={rise(160)}>
              {block.lead}
            </p>
          )}
          <div className="rise mt-8 flex flex-wrap gap-3" style={rise(240)}>
            {block.primaryLabel && block.primaryHref && (
              <Link href={block.primaryHref} className="btn btn-primary">
                {block.primaryLabel}
              </Link>
            )}
            {block.secondaryLabel && block.secondaryHref && (
              <Link href={block.secondaryHref} className="btn btn-ghost">
                {block.secondaryLabel}
              </Link>
            )}
          </div>
          {block.stats && block.stats.length > 0 && (
            <dl className="rise mt-12 grid max-w-lg grid-cols-3 border-t border-line xl:max-w-xl 2xl:max-w-2xl" style={rise(320)}>
              {block.stats.map((stat, index) => (
                <div key={stat.id ?? index} className={`pt-5 ${index > 0 ? "border-l border-line pl-5" : ""}`}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd>
                    <span className="block font-display text-3xl md:text-4xl 2xl:text-5xl">{stat.value}</span>
                    <span className="mt-1 block text-sm text-muted">{stat.label}</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

function Formations({ block, context }: { block: BlockOf<"formations">; context: Context }) {
  // The pack is listed with the courses, as on the catalogue page: an even number of cards fills the rows.
  const courses = context.courses;
  if (!courses.length) return null;
  const isOwned = (course: (typeof courses)[number]) => {
    if (!course.isBundle) return context.owned.has(course.id);
    const ids = (course.includes ?? []).map((item) => (typeof item === "object" ? item.id : item));
    return ids.length > 0 && ids.every((id) => context.owned.has(id));
  };
  return (
    <section id="formations" className="shell py-16 md:py-24">
      <SectionHeading title={block.title} subtitle={block.subtitle} eyebrow="Les formations" />
      <div className={`mt-12 grid gap-6 md:grid-cols-2 ${courses.length % 3 === 0 ? "xl:grid-cols-3" : ""}`}>
        {courses.map((course, index) => (
          <Reveal key={course.id} delay={(index % 2) * 100}>
            <CourseCard course={course} owned={isOwned(course)} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Pack({ block, context }: { block: BlockOf<"pack">; context: Context }) {
  const course = typeof block.course === "object" ? block.course : null;
  if (!course || !course.published) return null;
  const includedIds = (course.includes ?? []).map((item) => (typeof item === "object" ? item.id : item));
  const owned = includedIds.length > 0 && includedIds.every((id) => context.owned.has(id));
  const saving = course.oldPrice && course.oldPrice > course.price ? course.oldPrice - course.price : 0;

  const photo = block.image || course.image;

  return (
    <section id="pack" className="on-inverse grid bg-inverse text-inverse-ink lg:min-h-dvh lg:grid-cols-2">
      {/* One photo filling the full height of the section, edge to edge. */}
      <div className="relative order-last aspect-[4/5] max-h-[70dvh] w-full lg:order-first lg:aspect-auto lg:max-h-none">
        <Photo media={photo} sizes="(min-width: 1024px) 50vw, 100vw" className="object-[center_30%]" />
      </div>
      {/* Same treatment as the men's section: the text fills its half. */}
      <div className="flex items-center px-5 py-16 md:px-8 md:py-24 lg:px-14 xl:px-20 2xl:px-28">
        <Reveal delay={100} className="w-full">
          {block.eyebrow && <p className="eyebrow">{block.eyebrow}</p>}
          <h2 className="mt-3 text-4xl md:text-5xl lg:text-[clamp(3rem,3.6vw,5rem)]">{course.title}</h2>
          <p className="mt-5 text-lg opacity-80 2xl:text-2xl">{course.short}</p>
          {block.points && block.points.length > 0 && (
            <ul className="mt-8 border-t border-line-inverse text-lg 2xl:mt-10 2xl:text-xl">
              {block.points.map((point, index) => (
                <li key={point.id ?? index} className="flex gap-3 border-b border-line-inverse py-3.5">
                  <span aria-hidden="true" className="text-accent-soft">
                    +
                  </span>
                  {point.text}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <p className="flex items-baseline gap-3">
              <span className="font-display text-5xl">{formatPrice(course.price)}</span>
              {saving > 0 && <span className="text-lg line-through opacity-60">{formatPrice(course.oldPrice ?? 0)}</span>}
            </p>
            <AddToCartButton slug={course.slug} owned={owned} label="Ajouter le pack au panier" />
          </div>
          {saving > 0 && <p className="mt-3 text-sm opacity-70">Soit {formatPrice(saving)} d'économie sur les deux formations.</p>}
        </Reveal>
      </div>
    </section>
  );
}

/** The men's section: its own photo and, when one is linked, the men's course. Mirrors the pack layout. */
function Homme({ block, context }: { block: BlockOf<"homme">; context: Context }) {
  const course = typeof block.course === "object" && block.course?.published ? block.course : null;
  return (
    <section id="homme" className="on-inverse grid bg-inverse text-inverse-ink lg:min-h-dvh lg:grid-cols-2">
      {/* The text fills its half: it widens and its type grows with the screen. */}
      <div className="flex items-center px-5 py-16 md:px-8 md:py-24 lg:px-14 xl:px-20 2xl:px-28">
        <Reveal className="w-full">
          {block.eyebrow && <p className="eyebrow">{block.eyebrow}</p>}
          <h2 className="mt-3 text-4xl md:text-5xl lg:text-[clamp(3rem,3.6vw,5rem)]">{block.title}</h2>
          {block.text && <p className="mt-5 text-lg opacity-80 2xl:text-2xl">{block.text}</p>}
          {block.points && block.points.length > 0 && (
            <ul className="mt-8 border-t border-line-inverse text-lg 2xl:mt-10 2xl:text-xl">
              {block.points.map((point, index) => (
                <li key={point.id ?? index} className="flex gap-3 border-b border-line-inverse py-3.5">
                  <span aria-hidden="true" className="text-accent-soft">
                    +
                  </span>
                  {point.text}
                </li>
              ))}
            </ul>
          )}
          {course && (
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <p className="flex items-baseline gap-3">
                <span className="font-display text-5xl">{formatPrice(course.price)}</span>
                {course.oldPrice && course.oldPrice > course.price ? (
                  <span className="text-lg line-through opacity-60">{formatPrice(course.oldPrice)}</span>
                ) : null}
              </p>
              <div className="flex flex-wrap gap-3">
                <AddToCartButton slug={course.slug} owned={context.owned.has(course.id)} />
                <Link href={`/formations/${course.slug}`} className="btn border border-line-inverse hover:opacity-80">
                  Voir le programme
                </Link>
              </div>
            </div>
          )}
        </Reveal>
      </div>
      <div className="relative aspect-[4/5] max-h-[70dvh] w-full lg:aspect-auto lg:max-h-none">
        <Photo media={block.image ?? course?.image} sizes="(min-width: 1024px) 50vw, 100vw" className="object-[center_30%]" />
      </div>
    </section>
  );
}

function Valeurs({ block }: { block: BlockOf<"valeurs"> }) {
  return (
    // Same split as the hero and the pack: the photo fills one half, edge to edge, and the reasons
    // sit next to it as cards. Without a photo the text takes the whole width.
    <section id="academie" className={`grid bg-surface ${block.image ? "lg:min-h-dvh lg:grid-cols-2" : ""}`}>
      {block.image && (
        <div className="relative aspect-[4/3] max-h-[60dvh] w-full lg:aspect-auto lg:max-h-none">
          <Photo media={block.image} sizes="(min-width: 1024px) 50vw, 100vw" className="object-[35%_center]" />
        </div>
      )}
      <div className="flex items-center px-5 py-16 md:px-8 md:py-24 lg:px-14 xl:px-20 2xl:px-28">
        <div className={`w-full ${block.image ? "" : "mx-auto max-w-4xl"}`}>
          <Reveal>
            <p className="eyebrow">L'académie</p>
            <h2 className="mt-3 text-4xl md:text-5xl lg:text-[clamp(3rem,3.6vw,5rem)]">{block.title}</h2>
            {block.subtitle && <p className="mt-5 max-w-2xl text-lg text-muted 2xl:text-2xl">{block.subtitle}</p>}
          </Reveal>
          <ol className="mt-10 grid gap-4 2xl:mt-12 2xl:gap-5">
            {(block.items ?? []).map((item, index) => (
              <li key={item.id ?? index}>
                <Reveal
                  delay={index * 80}
                  className="flex gap-5 rounded-[var(--radius)] border border-line bg-canvas p-6 md:p-7 2xl:p-8"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent font-display text-xl text-accent-ink"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-2xl 2xl:text-3xl">{item.title}</h3>
                    <p className="mt-2 text-muted 2xl:text-lg">{item.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Galerie({ block }: { block: BlockOf<"galerie"> }) {
  // Only what the carousel needs is handed to the browser, not the whole library record.
  const images: GalleryImage[] = (block.images ?? []).flatMap((image) =>
    typeof image === "object" && image.url
      ? [{ id: image.id, url: image.url, alt: image.alt || "", width: image.width || 1200, height: image.height || 1600 }]
      : [],
  );
  if (!images.length) return null;
  return (
    <section className="py-16 md:py-24">
      <div className="shell">
        <SectionHeading title={block.title} subtitle={block.subtitle} eyebrow="Réalisations" />
      </div>
      <Reveal delay={100}>
        <GalleryCarousel images={images} />
      </Reveal>
    </section>
  );
}

function Video({ block }: { block: BlockOf<"video"> }) {
  // No poster: the video starts by itself, and a poster with other proportions would distort the frame.
  return (
    <section className="shell grid items-center gap-10 py-16 md:py-24 lg:grid-cols-2">
      <SectionHeading title={block.title} subtitle={block.text} eyebrow="En images" />
      {/* The frame follows the video's own proportions (it may be vertical), as tall as the screen allows. */}
      <Reveal delay={100} className="flex justify-center">
        <AutoplayVideo
          src={block.videoUrl}
          className="max-h-[85dvh] w-auto max-w-full rounded-[var(--radius)] bg-inverse"
        />
      </Reveal>
    </section>
  );
}

function Avis({ block }: { block: BlockOf<"avis"> }) {
  const items = block.items ?? [];
  if (!items.length) return null;
  return (
    <section className="bg-surface">
      <div className="shell py-16 md:py-24">
        <SectionHeading title={block.title} eyebrow="Elles en parlent" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {items.map((item, index) => (
            <Reveal key={item.id ?? index} delay={index * 80}>
              <figure className="flex h-full flex-col rounded-[var(--radius)] border border-line bg-canvas p-7">
                <blockquote className="font-display text-xl leading-snug">« {item.quote} »</blockquote>
                <figcaption className="mt-auto pt-6 text-sm">
                  <span className="font-semibold">{item.name}</span>
                  {item.role && <span className="text-muted"> · {item.role}</span>}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ block }: { block: BlockOf<"faq"> }) {
  const items = block.items ?? [];
  if (!items.length) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  return (
    <section id="faq" className="shell grid gap-12 py-16 md:py-24 lg:grid-cols-[0.8fr_1.2fr]">
      <SectionHeading title={block.title} subtitle={block.subtitle} eyebrow="Avant de vous lancer" />
      <Reveal delay={100} className="border-t border-line">
        {items.map((item, index) => (
          <details key={item.id ?? index} className="border-b border-line">
            <summary className="flex items-center justify-between gap-6 py-5 text-lg font-medium">
              {item.question}
              <span className="chevron text-2xl leading-none text-accent" aria-hidden="true">
                +
              </span>
            </summary>
            <p className="max-w-2xl pb-6 text-muted">{item.answer}</p>
          </details>
        ))}
      </Reveal>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
    </section>
  );
}

function Cta({ block }: { block: BlockOf<"cta"> }) {
  return (
    <section className="shell pb-16 md:pb-24">
      <Reveal className="rounded-[var(--radius)] bg-accent px-6 py-14 text-center text-accent-ink md:px-16 md:py-20">
        <h2 className="mx-auto max-w-2xl text-4xl md:text-5xl">{block.title}</h2>
        {block.text && <p className="mx-auto mt-4 max-w-xl text-lg opacity-90">{block.text}</p>}
        <Link href={block.href} className="btn mt-8 bg-accent-ink text-accent hover:opacity-90">
          {block.label}
        </Link>
      </Reveal>
    </section>
  );
}

export function HomeBlocks({ layout, context }: { layout: Block[]; context: Context }) {
  return (
    <>
      {layout.map((block, index) => {
        const key = block.id ?? `${block.blockType}-${index}`;
        switch (block.blockType) {
          case "hero":
            return <Hero key={key} block={block} />;
          case "formations":
            return <Formations key={key} block={block} context={context} />;
          case "pack":
            return <Pack key={key} block={block} context={context} />;
          case "homme":
            return <Homme key={key} block={block} context={context} />;
          case "valeurs":
            return <Valeurs key={key} block={block} />;
          case "galerie":
            return <Galerie key={key} block={block} />;
          case "video":
            return <Video key={key} block={block} />;
          case "avis":
            return <Avis key={key} block={block} />;
          case "faq":
            return <Faq key={key} block={block} />;
          case "cta":
            return <Cta key={key} block={block} />;
          default:
            return null;
        }
      })}
    </>
  );
}
