import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/auth0";
import { getCourses } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseUrl();
  const courses = await getCourses().catch(() => []);
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/formations`, changeFrequency: "weekly", priority: 0.9 },
    ...courses.map((course) => ({
      url: `${base}/formations/${course.slug}`,
      lastModified: course.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${base}/contact`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/legal`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
