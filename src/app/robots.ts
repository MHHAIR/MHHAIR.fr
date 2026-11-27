import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/auth0";

export default function robots(): MetadataRoute.Robots {
  return {
    // One rule for everyone: search engines and AI assistants (GPTBot, ClaudeBot, PerplexityBot…) read the same public pages.
    rules: [
      {
        userAgent: "*",
        // Photos are served from /api/media-file: they stay readable so they can appear in image results.
        allow: ["/", "/api/media-file/"],
        disallow: ["/admin", "/api/", "/espace-eleve", "/compte", "/panier", "/paiement"],
      },
    ],
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
