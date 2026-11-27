import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell max-w-2xl py-24 text-center">
      <p className="eyebrow">Page introuvable</p>
      <h1 className="mt-3 text-5xl md:text-6xl">Cette page n'existe pas ou a changé d'adresse</h1>
      <p className="mt-5 text-lg text-muted">Le catalogue des formations, lui, est toujours au même endroit.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/formations" className="btn btn-primary">
          Voir les formations
        </Link>
        <Link href="/" className="btn btn-ghost">
          Retour à l'accueil
        </Link>
      </div>
    </section>
  );
}
