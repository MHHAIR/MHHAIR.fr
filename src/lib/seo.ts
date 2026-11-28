import type { Metadata } from "next";

export const SITE_NAME = "MHHair";
export const DEFAULT_SHARE_IMAGE = "/images/partage.jpg";

/**
 * Title, description, canonical address and share card of a public page.
 * A page that sets its own title must also set its own share card: otherwise it inherits the home page's.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "fr_FR",
      type: "website",
      images: [image || DEFAULT_SHARE_IMAGE],
    },
  };
}

/** Structured data for search engines and AI assistants. "<" is escaped so content can never close the script tag. */
export function jsonLdHtml(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
