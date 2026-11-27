"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

export function SiteHeader({
  siteName,
  darkTheme,
  user,
}: {
  siteName: string;
  darkTheme: boolean;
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
            src={darkTheme ? "/images/MH-4.png" : "/images/MH-3.png"}
            alt=""
            width={44}
            height={44}
            priority
            className="h-11 w-11"
          />
          <span className="font-display text-xl font-semibold tracking-tight">{siteName}</span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Navigation principale">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="link-underline pb-0.5 text-[0.95rem] font-medium">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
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
