import Link from "next/link";
import type { CSSProperties } from "react";
import { formatPrice } from "@/lib/data";
import type { Course, Home } from "@/payload-types";
import { AddToCartButton } from "./cart";
import { CourseCard } from "./CourseCard";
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
  return (
    <section className="overflow-hidden">
      <div className="shell grid items-center gap-12 pb-16 pt-10 md:pb-24 md:pt-16 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          {block.eyebrow && (
            <p className="eyebrow rise" style={rise(0)}>
              {block.eyebrow}
            </p>
          )}
          <h1 className="rise mt-4 text-[2.75rem] md:text-6xl lg:text-7xl" style={rise(80)}>
            {block.title}
          </h1>
          {block.lead && (
            <p className="rise mt-6 max-w-xl text-lg text-muted md:text-xl" style={rise(160)}>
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
            <dl className="rise mt-12 grid max-w-lg grid-cols-3 border-t border-line" style={rise(320)}>
              {block.stats.map((stat, index) => (
                <div key={stat.id ?? index} className={`pt-5 ${index > 0 ? "border-l border-line pl-5" : ""}`}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd>
                    <span className="block font-display text-3xl md:text-4xl">{stat.value}</span>
                    <span className="mt-1 block text-sm text-muted">{stat.label}</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] bg-accent-soft">
            <Photo media={block.image} sizes="(min-width: 1024px) 560px, 90vw" priority className="unveil" />
          </div>
          {block.imageSecondary && (
            <div
              className="rise absolute -bottom-8 -left-4 hidden aspect-[3/4] w-[38%] overflow-hidden rounded-[var(--radius)] border-4 border-canvas bg-inverse sm:block md:-left-10"
              style={rise(450)}
            >
              <Photo media={block.imageSecondary} sizes="220px" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Formations({ block, context }: { block: BlockOf<"formations">; context: Context }) {
  const courses = context.courses.filter((course) => !course.isBundle);
  if (!courses.length) return null;
  return (
    <section id="formations" className="shell py-16 md:py-24">
      <SectionHeading title={block.title} subtitle={block.subtitle} eyebrow="Les formations" />
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        {courses.map((course, index) => (
          <Reveal key={course.id} delay={index * 100}>
            <CourseCard course={course} owned={context.owned.has(course.id)} />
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

  return (
    <section id="pack" className="on-inverse bg-inverse text-inverse-ink">
      <div className="shell grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
        <Reveal className="relative order-last aspect-[4/3] overflow-hidden rounded-[var(--radius)] lg:order-first">
          <Photo media={block.image ?? course.image} sizes="(min-width: 1024px) 560px, 100vw" />
        </Reveal>
        <Reveal delay={100}>
          {block.eyebrow && <p className="eyebrow">{block.eyebrow}</p>}
          <h2 className="mt-3 text-4xl md:text-5xl">{course.title}</h2>
          <p className="mt-4 text-lg opacity-80">{course.short}</p>
          {block.points && block.points.length > 0 && (
            <ul className="mt-8 border-t border-line-inverse">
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

function Valeurs({ block }: { block: BlockOf<"valeurs"> }) {
  return (
    <section id="academie" className="bg-surface">
      <div className="shell grid gap-12 py-16 md:py-24 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading title={block.title} subtitle={block.subtitle} eyebrow="L'académie" />
          {block.image && (
            <Reveal delay={100} className="relative mt-10 aspect-[4/3] overflow-hidden rounded-[var(--radius)]">
              <Photo media={block.image} sizes="(min-width: 1024px) 480px, 100vw" />
            </Reveal>
          )}
        </div>
        <ol className="border-t border-line">
          {(block.items ?? []).map((item, index) => (
            <li key={item.id ?? index} className="border-b border-line">
              <Reveal delay={index * 80} className="grid gap-x-6 gap-y-2 py-8 sm:grid-cols-[3.5rem_1fr]">
                <span className="font-display text-2xl text-accent" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-2xl">{item.title}</h3>
                  <p className="mt-2 text-muted">{item.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Galerie({ block }: { block: BlockOf<"galerie"> }) {
  const images = (block.images ?? []).filter((image) => typeof image === "object");
  if (!images.length) return null;
  return (
    <section className="py-16 md:py-24">
      <div className="shell">
        <SectionHeading title={block.title} subtitle={block.subtitle} eyebrow="Réalisations" />
      </div>
      <Reveal delay={100}>
        <ul
          className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:px-8 [scrollbar-width:thin]"
          aria-label="Photos de réalisations, faites défiler horizontalement"
          tabIndex={0}
        >
          {images.map((image, index) => (
            <li
              key={typeof image === "object" ? image.id : index}
              className="zoom-hover relative aspect-[3/4] w-[70vw] shrink-0 snap-start sm:w-[42vw] lg:w-[23rem]"
            >
              <div className="zoom-frame relative h-full w-full rounded-[var(--radius)] bg-surface">
                <Photo media={image} sizes="(min-width: 1024px) 370px, 70vw" />
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

function Video({ block }: { block: BlockOf<"video"> }) {
  const poster = typeof block.poster === "object" && block.poster?.url ? block.poster.url : undefined;
  return (
    <section className="shell grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[0.8fr_1.2fr]">
      <SectionHeading title={block.title} subtitle={block.text} eyebrow="En images" />
      <Reveal delay={100}>
        <video
          controls
          preload="none"
          playsInline
          poster={poster}
          className="aspect-video w-full rounded-[var(--radius)] bg-inverse object-cover"
        >
          <source src={block.videoUrl} />
          Votre navigateur ne peut pas lire cette vidéo.
        </video>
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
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
