import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/auth0";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/espace-eleve", "/compte", "/panier", "/paiement"] }],
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
