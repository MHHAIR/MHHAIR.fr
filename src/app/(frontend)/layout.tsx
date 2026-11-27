import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { baseUrl } from "@/lib/auth0";
import { getCurrentUser, getSiteConfig, getTheme, getUnivers } from "@/lib/data";
import { activePreset, themeVariables } from "@/lib/theme";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

// Every page depends on the signed-in account and on admin-edited content: nothing is prerendered at build time.
export const dynamic = "force-dynamic";

const FALLBACK_DESCRIPTION =
  "Formations vidéo en français pour apprendre les tresses et les vanilles sur cheveux texturés, puis en vivre.";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  const name = site.brand?.name || "MHHair";
  const title = site.seo?.title || `${name}, l'académie de la coiffure afro-caribéenne`;
  const description = site.seo?.description || FALLBACK_DESCRIPTION;
  return {
    metadataBase: new URL(baseUrl()),
    title: { default: title, template: `%s · ${name}` },
    description,
    openGraph: { title, description, siteName: name, locale: "fr_FR", type: "website", images: ["/images/About.jpg"] },
    icons: { icon: "/images/logo-noir.png" },
  };
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const [site, theme, user, univers] = await Promise.all([
    getSiteConfig(),
    getTheme(),
    getCurrentUser(),
    getUnivers(),
  ]);
  const name = site.brand?.name || "MHHair";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name,
    url: baseUrl(),
    logo: `${baseUrl()}/images/logo-noir.png`,
    description: site.seo?.description || FALLBACK_DESCRIPTION,
    email: site.contact?.email || undefined,
    telephone: site.contact?.phone || undefined,
    sameAs: [site.social?.instagram, site.social?.tiktok, site.social?.facebook, site.social?.youtube].filter(Boolean),
  };

  return (
    <html
      lang="fr"
      className={`${fraunces.variable} ${outfit.variable}`}
      data-univers={univers}
      style={themeVariables(theme, univers) as CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas"
        >
          Aller au contenu
        </a>
        <SiteHeader
          siteName={name}
          darkTheme={activePreset(theme, univers) === "nuit"}
          univers={univers}
          user={user ? { name: user.name || "", email: user.email, role: user.role } : null}
        />
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <SiteFooter site={site} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
