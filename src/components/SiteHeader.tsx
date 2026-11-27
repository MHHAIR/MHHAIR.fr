"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { setUnivers } from "@/app/(frontend)/univers-action";
import { UNIVERS_OPTIONS, type Univers } from "@/lib/univers";
import { CartLink } from "./cart";

type HeaderUser = { name: string; email: string; role: "owner" | "eleve" };

const NAV = [
  { href: "/formations", label: "Formations" },
  { href: "/#academie", label: "L'académie" },
  { href: "/#faq", label: "Questions" },
  { href: "/contact", label: "Contact" },
];

function accountLinks(user: HeaderUser) {
  return [
    { href: "/espace-eleve", label: "Mes formations" },
    { href: "/compte", label: "Mon compte" },
    ...(user.role === "owner" ? [{ href: "/admin", label: "Administration" }] : []),
  ];
}

const UNIVERS_ICONS: Record<Univers, React.ReactNode> = {
  // Sun: the light theme.
  femme: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  // Moon: the dark theme.
  homme: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />,
};

/**
 * Sun / moon switch between the light and the dark theme. It changes colours only, never photos.
 * A plain form, so it also works before the page's scripts have loaded.
 */
function UniversSwitch({ univers }: { univers: Univers }) {
  return (
    <form
      action={setUnivers}
      aria-label="Thème du site"
      className="relative flex rounded-full border border-line bg-surface p-1"
    >
      {/* The thumb slides under the chosen icon. */}
      <span
        aria-hidden="true"
        className={`absolute left-1 top-1 h-9 w-9 rounded-full bg-ink shadow-sm transition-transform duration-300 ease-out ${
          univers === "homme" ? "translate-x-9" : ""
        }`}
      />
      {UNIVERS_OPTIONS.map((option) => {
        const active = option.value === univers;
        return (
          <button
            key={option.value}
            type="submit"
            name="univers"
            value={option.value}
            aria-pressed={active}
            aria-label={option.label}
            title={option.label}
            className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-300 ${
              active ? "text-canvas" : "text-muted hover:text-ink"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {UNIVERS_ICONS[option.value]}
            </svg>
          </button>
        );
      })}
    </form>
  );
}

export function SiteHeader({
  siteName,
  darkTheme,
  univers,
  user,
}: {
  siteName: string;
  darkTheme: boolean;
  univers: Univers;
  user: HeaderUser | null;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const loginHref = `/api/auth/login?returnTo=${encodeURIComponent(pathname === "/" ? "/espace-eleve" : pathname)}`;

  // Navigating closes whatever was open.
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen && !menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setMenuOpen(false);
      }
    }
    function onClick(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) setAccountOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [accountOpen, menuOpen]);

  const initial = (user?.name || user?.email || "?").charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="shell flex h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label={`${siteName}, accueil`}>
          <Image
            src={darkTheme ? "/images/logo-blanc.png" : "/images/logo-noir.png"}
            alt=""
            width={44}
            height={44}
            priority
            className="h-11 w-11"
          />
          {/* On the narrowest phones the logo alone leaves room for the sun / moon switch. */}
          <span className="font-display text-xl font-semibold tracking-tight max-[380px]:hidden">{siteName}</span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Navigation principale">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="link-underline pb-0.5 text-[0.95rem] font-medium">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <UniversSwitch univers={univers} />
          <CartLink />

          {user ? (
            <div className="relative hidden lg:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label="Mon compte"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-semibold text-canvas"
              >
                {initial}
              </button>
              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+0.5rem)] w-60 rounded-[var(--radius)] border border-line bg-canvas p-2 shadow-[0_8px_24px_rgba(0,0,0,0.07)]"
                >
                  <p className="truncate border-b border-line px-3 pb-2 pt-1 text-sm text-muted">{user.email}</p>
                  {accountLinks(user).map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <a
                    href="/api/auth/logout"
                    role="menuitem"
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface"
                  >
                    Se déconnecter
                  </a>
                </div>
              )}
            </div>
          ) : (
            <a href={loginHref} className="btn btn-dark btn-sm hidden lg:inline-flex">
              Se connecter
            </a>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line lg:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="menu-mobile" className="border-t border-line bg-canvas lg:hidden">
          <nav className="shell flex flex-col py-3" aria-label="Navigation mobile">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="border-b border-line py-3.5 font-display text-xl">
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                {accountLinks(user).map((item) => (
                  <Link key={item.href} href={item.href} className="border-b border-line py-3.5 font-medium">
                    {item.label}
                  </Link>
                ))}
                <a href="/api/auth/logout" className="py-3.5 font-medium text-muted">
                  Se déconnecter
                </a>
              </>
            ) : (
              <a href={loginHref} className="btn btn-dark mt-4">
                Se connecter
              </a>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
