import type { ReactNode } from "react";
import { LOGOUT_PATH } from "@/lib/auth0";
import { SpaceNav, type SpaceNavItem } from "./SpaceNav";

type SpaceUser = { name?: string | null; email: string; role: string };

/**
 * Frame of the signed-in pages ("Mes formations", "Mon compte"): who is signed in and where she
 * can go on the left, the page on the right. Wider than the public pages, so a large screen is used.
 */
export function SpaceShell({ user, children }: { user: SpaceUser; children: ReactNode }) {
  const owner = user.role === "owner";
  const items: SpaceNavItem[] = [
    { href: "/espace-eleve", label: "Mes formations" },
    { href: "/compte", label: "Mon compte" },
    { href: "/formations", label: "Catalogue" },
    { href: "/contact", label: "Aide et contact" },
    ...(owner ? [{ href: "/admin", label: "Administration" }] : []),
  ];
  const displayName = user.name || user.email;

  return (
    <div className="mx-auto grid w-full max-w-[104rem] gap-8 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12 2xl:px-12">
      <aside className="min-w-0">
        <div className="lg:sticky lg:top-24 lg:rounded-[var(--radius)] lg:border lg:border-line lg:bg-surface lg:p-4">
          {/* On a phone the header already shows who is signed in: the identity block is for large screens. */}
          <div className="mb-4 hidden items-center gap-3 border-b border-line px-1 pb-4 lg:flex">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg text-canvas"
            >
              {displayName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{displayName}</p>
              <p className="text-xs text-muted">{owner ? "Gérante" : "Élève"}</p>
            </div>
          </div>
          <SpaceNav items={items} />
          <a
            href={LOGOUT_PATH}
            className="mt-4 hidden min-h-11 items-center border-t border-line px-3 pt-4 text-sm text-muted hover:text-ink lg:flex"
          >
            Se déconnecter
          </a>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
