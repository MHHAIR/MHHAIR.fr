import Image from "next/image";
import Link from "next/link";
import type { SiteConfig } from "@/payload-types";

export function SiteFooter({ site }: { site: SiteConfig }) {
  const name = site.brand?.name || "MHHair";
  const socials = [
    { label: "Instagram", href: site.social?.instagram },
    { label: "TikTok", href: site.social?.tiktok },
    { label: "Facebook", href: site.social?.facebook },
    { label: "YouTube", href: site.social?.youtube },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));

  return (
    <footer className="on-inverse bg-inverse text-inverse-ink">
      <div className="shell grid gap-10 py-14 sm:grid-cols-2 md:py-20 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-3">
            <Image src="/images/logo-blanc.png" alt="" width={48} height={48} className="h-12 w-12" />
            <span className="font-display text-2xl font-semibold">{name}</span>
          </Link>
          {site.brand?.slogan && <p className="mt-4 max-w-xs text-sm opacity-75">{site.brand.slogan}</p>}
        </div>

        <nav aria-label="Formations" className="flex flex-col gap-2.5 text-sm">
          <h2 className="eyebrow mb-1 font-sans">Académie</h2>
          <Link href="/formations" className="opacity-80 hover:opacity-100">Toutes les formations</Link>
          <Link href="/espace-eleve" className="opacity-80 hover:opacity-100">Espace élève</Link>
          <Link href="/#faq" className="opacity-80 hover:opacity-100">Questions fréquentes</Link>
        </nav>

        <div className="flex flex-col gap-2.5 text-sm">
          <h2 className="eyebrow mb-1 font-sans">Contact</h2>
          <Link href="/contact" className="opacity-80 hover:opacity-100">Nous écrire</Link>
          {site.contact?.email && (
            <a href={`mailto:${site.contact.email}`} className="break-all opacity-80 hover:opacity-100">
              {site.contact.email}
            </a>
          )}
          {site.contact?.phone && (
            <a href={`tel:${site.contact.phone.replace(/[^\d+]/g, "")}`} className="opacity-80 hover:opacity-100">
              {site.contact.phone}
            </a>
          )}
          {socials.map((item) => (
            <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100">
              {item.label}
            </a>
          ))}
        </div>

        <nav aria-label="Informations légales" className="flex flex-col gap-2.5 text-sm">
          <h2 className="eyebrow mb-1 font-sans">Informations</h2>
          <Link href="/legal#mentions" className="opacity-80 hover:opacity-100">Mentions légales</Link>
          <Link href="/legal#cgv" className="opacity-80 hover:opacity-100">Conditions de vente</Link>
          <Link href="/legal#confidentialite" className="opacity-80 hover:opacity-100">Confidentialité</Link>
        </nav>
      </div>

      <div className="border-t border-line-inverse">
        <div className="shell flex flex-col gap-3 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span className="opacity-70">© {new Date().getFullYear()} {name}. Tous droits réservés.</span>
          <a
            href="https://magar-developpement.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 opacity-90 hover:opacity-100"
          >
            <span className="opacity-80">Site réalisé par</span>
            {/* The logo is blue and violet: a white tile keeps it visible on the dark footer. */}
            <span className="flex h-8 w-11 items-center justify-center rounded-md bg-white p-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG needs no optimisation */}
              <img src="/images/magar-dev.svg" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="font-semibold">Magar Dev</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
