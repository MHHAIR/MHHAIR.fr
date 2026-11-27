import { baseUrl } from "@/lib/auth0";
import { formatPrice, getCourses, getHome, getSiteConfig, lessonCount } from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * A plain-text summary of the site for AI assistants (ChatGPT, Claude, Perplexity…), following the llms.txt convention.
 * Built from the same admin content as the pages, so it never goes out of date.
 */
export async function GET() {
  const [site, courses, home] = await Promise.all([getSiteConfig(), getCourses(), getHome()]);
  const base = baseUrl();
  const name = site.brand?.name || "MHHair";
  const lines: string[] = [`# ${name}`, ""];

  lines.push(
    `> ${site.seo?.description || "Formations vidéo en français pour apprendre les tresses et les vanilles sur cheveux texturés, puis en vivre."}`,
    "",
    `${name} est une académie en ligne de coiffure afro-caribéenne. Les formations sont des cours vidéo en français, filmés geste par geste. Le paiement est unique (par carte, sécurisé par Stripe) et l'accès est à vie.`,
    "",
    "## Formations",
    "",
  );

  for (const course of courses) {
    const included = (course.includes ?? []).filter((item) => typeof item === "object");
    const lessons = course.isBundle ? included.reduce((sum, item) => sum + lessonCount(item), 0) : lessonCount(course);
    const facts = [
      `Prix : ${formatPrice(course.price)}`,
      course.duration ? `Durée : ${course.duration}` : null,
      lessons ? `${lessons} leçons` : null,
      course.level ? `Niveau : ${course.level}` : null,
    ].filter(Boolean);

    lines.push(`### [${course.title}](${base}/formations/${course.slug})`, "", course.short, "", facts.join(" · "), "");
    if (course.isBundle && included.length) {
      lines.push(`Ce pack réunit : ${included.map((item) => item.title).join(", ")}.`, "");
    }
    if (course.outcomes?.length) {
      lines.push("Ce que l'élève saura faire :", ...course.outcomes.map((outcome) => `- ${outcome.text}`), "");
    }
    if (!course.isBundle && course.modules?.length) {
      lines.push("Programme :", ...course.modules.map((module) => `- ${module.title}`), "");
    }
  }

  const questions = (home.layout ?? []).flatMap((block) => (block.blockType === "faq" ? (block.items ?? []) : []));
  if (questions.length) {
    lines.push("## Questions fréquentes", "");
    for (const item of questions) lines.push(`### ${item.question}`, "", item.answer, "");
  }

  lines.push(
    "## Liens utiles",
    "",
    `- [Toutes les formations](${base}/formations)`,
    `- [Contact](${base}/contact)${site.contact?.email ? ` (${site.contact.email})` : ""}`,
    `- [Conditions de vente et mentions légales](${base}/legal)`,
    "",
  );

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
