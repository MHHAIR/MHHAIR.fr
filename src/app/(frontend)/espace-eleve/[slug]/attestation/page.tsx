import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/eleve/PrintButton";
import { loginUrl } from "@/lib/auth0";
import { completedOf, getCurrentUser, getSiteConfig, payloadClient } from "@/lib/data";

export const metadata: Metadata = { title: "Attestation de suivi", robots: { index: false } };

/**
 * A printable statement that the student followed every lesson of a course she has access to.
 * It is an "attestation de suivi", nothing more: the courses are neither a diploma nor a
 * certification, and the page says so on the document itself.
 */
export default async function CertificatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl(`/espace-eleve/${slug}/attestation`));

  const payload = await payloadClient();
  const found = await payload.find({
    collection: "courses",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const course = found.docs[0];
  if (!course || course.isBundle) notFound();

  const enrollments = await payload.find({
    collection: "enrollments",
    where: { user: { equals: user.id }, course: { equals: course.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const enrollment = enrollments.docs[0];
  const lessonIds = (course.modules ?? [])
    .flatMap((module) => module.lessons ?? [])
    .map((lesson) => lesson.id)
    .filter((id): id is string => typeof id === "string");
  const completed = new Set(enrollment ? completedOf(enrollment) : []);
  // Only a student who finished every lesson gets the document; anyone else goes back to the course.
  if (!enrollment || lessonIds.length === 0 || !lessonIds.every((id) => completed.has(id))) {
    redirect(`/espace-eleve/${slug}`);
  }

  const site = await getSiteConfig();
  const academy = site.brand?.name || "MHHair";
  const issuer = site.legal?.company || academy;
  const day = (value: string) =>
    new Date(value).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

  return (
    <section className="shell max-w-4xl py-10 md:py-14">
      {/* Printed alone on the sheet: the site header, footer and the buttons stay on screen only. */}
      <style>{`@media print { header, footer, .screen-only { display: none !important; } @page { size: A4 landscape; margin: 12mm; } }`}</style>

      <div className="screen-only mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href={`/espace-eleve/${slug}`} className="link-underline inline-flex min-h-11 items-center text-sm text-muted">
          Revenir à la formation
        </Link>
        <PrintButton className="btn btn-primary">Imprimer ou enregistrer en PDF</PrintButton>
      </div>

      <article className="rounded-[var(--radius)] border-2 border-ink bg-canvas p-8 text-center sm:p-12 md:p-16">
        <p className="eyebrow">{academy}</p>
        <h1 className="mt-4 text-4xl sm:text-5xl md:text-6xl">Attestation de suivi</h1>
        <p className="mt-10 text-muted">Nous attestons que</p>
        <p className="mt-3 font-display text-3xl [overflow-wrap:anywhere] sm:text-4xl">{user.name || user.email}</p>
        <p className="mt-8 text-muted">a suivi l'intégralité de la formation en ligne</p>
        <p className="mt-3 font-display text-2xl [overflow-wrap:anywhere] sm:text-3xl">{course.title}</p>
        <p className="mt-6 text-muted">
          {lessonIds.length} leçons{course.duration ? ` · ${course.duration}` : ""}
          <br />
          Dernière leçon terminée le {day(enrollment.updatedAt)}
        </p>
        <p className="mx-auto mt-12 max-w-xl border-t border-line pt-6 text-xs text-muted">
          Document délivré par {issuer} le {day(new Date().toISOString())}. Cette attestation de suivi n'est ni un
          diplôme d'État ni une certification professionnelle, et ne remplace pas les qualifications exigées pour
          exercer la coiffure.
        </p>
      </article>

      {!user.name && (
        <p className="screen-only mt-6 text-sm text-muted">
          Votre nom n'est pas renseigné : ajoutez-le dans{" "}
          <Link href="/compte" className="font-medium text-ink underline underline-offset-2">
            Mon compte
          </Link>{" "}
          pour qu'il apparaisse sur l'attestation.
        </p>
      )}
    </section>
  );
}
