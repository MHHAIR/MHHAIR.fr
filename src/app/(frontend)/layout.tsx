import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { baseUrl } from "@/lib/auth0";
import { getCurrentUser, getSiteConfig, getTheme, getUnivers } from "@/lib/data";
import { DEFAULT_SHARE_IMAGE, jsonLdHtml } from "@/lib/seo";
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
    // Resolved against the page being rendered, so every page gets its own canonical address.
    alternates: { canonical: "./" },
    openGraph: { title, description, url: "./", siteName: name, locale: "fr_FR", type: "website", images: [DEFAULT_SHARE_IMAGE] },
    robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
    // Paste the code given by Google Search Console in this variable to prove ownership of the site.
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
    icons: { icon: "/images/favicon.png", apple: "/images/apple-icon.png" },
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

  const base = baseUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        "@id": `${base}/#organization`,
        name,
        url: base,
        logo: `${base}/images/logo-noir.png`,
        image: `${base}${DEFAULT_SHARE_IMAGE}`,
        slogan: site.brand?.slogan || undefined,
        description: site.seo?.description || FALLBACK_DESCRIPTION,
        email: site.contact?.email || undefined,
        telephone: site.contact?.phone || undefined,
        knowsAbout: ["Coiffure afro-caribéenne", "Tresses", "Box braids", "Knotless braids", "Vanilles", "Cheveux texturés"],
        sameAs: [site.social?.instagram, site.social?.tiktok, site.social?.facebook, site.social?.youtube].filter(Boolean),
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        name,
        url: base,
        inLanguage: "fr-FR",
        publisher: { "@id": `${base}/#organization` },
      },
    ],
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
        {/* Photos and videos are the academy's work: no "save image as" menu and no dragging them out
            of the page. This discourages copying; a screenshot can never be prevented. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "for(const t of['contextmenu','dragstart'])document.addEventListener(t,e=>{if(e.target instanceof Element&&e.target.closest('img,picture,video'))e.preventDefault()})",
          }}
        />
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
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      </body>
    </html>
  );
}
