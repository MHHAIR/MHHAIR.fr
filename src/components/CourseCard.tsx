import Link from "next/link";
import { formatPrice, lessonCount } from "@/lib/data";
import type { Course } from "@/payload-types";
import { AddToCartButton } from "./cart";
import { Photo } from "./Photo";

export function CourseCard({ course, owned = false }: { course: Course; owned?: boolean }) {
  const lessons = lessonCount(course);
  const facts = [course.duration, lessons ? `${lessons} leçons` : null, course.level].filter(Boolean);

  return (
    <article className="card zoom-hover flex h-full flex-col overflow-hidden">
      <Link href={`/formations/${course.slug}`} className="zoom-frame relative block aspect-[16/10] bg-inverse" tabIndex={-1} aria-hidden="true">
        <Photo media={course.image} sizes="(min-width: 1024px) 560px, 100vw" />
      </Link>
      <div className="flex flex-1 flex-col p-6 md:p-7">
        {course.tag && <p className="eyebrow">{course.tag}</p>}
        <h3 className="mt-2 text-2xl">
          <Link href={`/formations/${course.slug}`} className="hover:text-accent">
            {course.title}
          </Link>
        </h3>
        <p className="mt-3 text-muted">{course.short}</p>
        {facts.length > 0 && <p className="mt-4 text-sm text-muted">{facts.join(" · ")}</p>}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
          <p className="mt-5 flex items-baseline gap-2">
            <span className="font-display text-3xl">{formatPrice(course.price)}</span>
            {course.oldPrice && course.oldPrice > course.price ? (
              <span className="text-sm text-muted line-through">{formatPrice(course.oldPrice)}</span>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/formations/${course.slug}`} className="btn btn-ghost btn-sm">
              Voir le programme
            </Link>
            <AddToCartButton slug={course.slug} owned={owned} className="btn btn-primary btn-sm" />
          </div>
        </div>
      </div>
    </article>
  );
}
