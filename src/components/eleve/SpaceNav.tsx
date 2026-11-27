"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type SpaceNavItem = { href: string; label: string };

/**
 * Links of the student area. A column in the sidebar on large screens; on a phone, a row of
 * pills that scrolls sideways, so the menu never pushes the content below the fold.
 */
export function SpaceNav({ items }: { items: SpaceNavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Mon espace">
      <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:-mx-8 md:px-8 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0 lg:pb-0">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const className = `flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm lg:rounded-lg lg:border-transparent lg:px-3 ${
            active
              ? "border-ink bg-ink font-semibold text-canvas"
              : "border-line hover:border-ink lg:hover:border-transparent lg:hover:bg-canvas"
          }`;
          return (
            <li key={item.href} className="lg:w-full">
              {/* The administration is another application: a plain link loads it in full. */}
              {item.href.startsWith("/admin") ? (
                <a href={item.href} className={className}>
                  {item.label}
                </a>
              ) : (
                <Link href={item.href} aria-current={active ? "page" : undefined} className={className}>
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
