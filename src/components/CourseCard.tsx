import Link from "next/link";
import { formatPrice, lessonCount } from "@/lib/data";
import type { Course } from "@/payload-types";
import { AddToCartButton } from "./cart";
import { Photo } from "./Photo";

export function CourseCard({ course, owned = false }: { course: Course; owned?: boolean }) {
  const lessons = lessonCount(course);
  const facts = [course.duration, lessons ? `${lessons} leçons` : null, course.level].filter(Boolean);
  const href = `/formations/${course.slug}`;
  const saving = course.oldPrice && course.oldPrice > course.price ? course.oldPrice - course.price : 0;

  return (
    <article className="card zoom-hover flex h-full flex-col overflow-hidden">
      {/* 16:9, the proportions of the covers, so their titles are never cut on the sides. */}
      <Link href={href} className="zoom-frame relative block aspect-video bg-inverse" tabIndex={-1} aria-hidden="true">
        {/* Group photos keep the faces: the crop favours the upper part of the image. */}
        <Photo media={course.image} sizes="(min-width: 1024px) 560px, 100vw" className="object-[center_30%]" />
      </Link>

      <div className="flex flex-1 flex-col p-6 md:p-7">
        {/* The tag sits with the text: over the cover it hid part of the artwork. */}
        {course.tag && <p className="eyebrow">{course.tag}</p>}
        <h3 className="mt-2 text-2xl">
          <Link href={href} className="hover:text-accent">
            {course.title}
          </Link>
        </h3>
        <p className="mt-3 text-muted">{course.short}</p>

        {facts.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {facts.map((fact) => (
              <li key={fact} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                {fact}
              </li>
            ))}
          </ul>
        )}

        <Link href={href} className="link-underline mt-5 self-start pb-0.5 text-sm font-semibold">
          Voir le programme <span aria-hidden="true">→</span>
        </Link>

        {/* Price and purchase stay on one line at the bottom, whatever the length of the text above. */}
        <div className="mt-auto pt-6">
          <div className="flex items-center justify-between gap-4 border-t border-line pt-5">
            <p>
              <span className="block font-display text-3xl leading-none">{formatPrice(course.price)}</span>
              {/* Always rendered so prices line up across cards, with or without a discount. */}
              <span className="mt-1.5 block min-h-5 whitespace-nowrap text-sm text-muted">
                {saving > 0 && (
                  <>
                    <s>{formatPrice(course.oldPrice ?? 0)}</s> · −{formatPrice(saving)}
                  </>
                )}
              </span>
            </p>
            <AddToCartButton slug={course.slug} owned={owned} className="btn btn-primary btn-sm shrink-0" />
          </div>
        </div>
      </div>
    </article>
  );
}
