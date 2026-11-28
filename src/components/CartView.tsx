"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./cart";

type CartCourse = {
  id: number;
  slug: string;
  title: string;
  short: string;
  price: number;
  image: string | null;
  isBundle: boolean;
  includes: number[];
  owned: boolean;
};

const formatPrice = (amount: number) => `${amount.toLocaleString("fr-FR")} €`;

export function CartView({
  courses,
  loggedIn,
  cancelled,
}: {
  courses: CartCourse[];
  loggedIn: boolean;
  cancelled: boolean;
}) {
  const { items, remove } = useCart();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);

  const [removed, setRemoved] = useState<string[]>([]);

  // A course the account already has cannot be bought again: it leaves the cart, with a word
  // saying why. (Typically added while signed out, then recognised once signed in.)
  useEffect(() => {
    const already = courses.filter((course) => course.owned && items.includes(course.slug));
    if (!already.length) return;
    for (const course of already) remove(course.slug);
    setRemoved((previous) => [...new Set([...previous, ...already.map((course) => course.title)])]);
  }, [courses, items, remove]);

  const inCart = courses.filter((course) => items.includes(course.slug) && !course.owned);
  const bundle = inCart.find((course) => course.isBundle);
  // A course already covered by the pack of the same cart is listed but not charged.
  const lines = inCart.map((course) => {
    const free = Boolean(bundle && !course.isBundle && bundle.includes.includes(course.id));
    return { course, free, reason: free ? "Déjà comprise dans le pack" : null };
  });
  const removedNotice = removed.length > 0 && (
    <p role="status" className="mb-6 rounded-[var(--radius)] border border-line bg-surface p-4 text-left">
      {removed.length > 1 ? "Retirées du panier" : "Retirée du panier"} : {removed.join(", ")}. Vous avez déjà{" "}
      {removed.length > 1 ? "ces formations" : "cette formation"}, elle{removed.length > 1 ? "s sont" : " est"} dans{" "}
      <Link href="/espace-eleve" className="font-medium underline underline-offset-2">
        votre espace élève
      </Link>
      .
    </p>
  );
  const total = lines.reduce((sum, line) => sum + (line.free ? 0 : line.course.price), 0);

  async function checkout() {
    if (!loggedIn) {
      window.location.assign(`/api/auth/login?returnTo=${encodeURIComponent("/panier")}`);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: inCart.map((course) => course.slug) }),
      });
      const data: { url?: string; error?: string } = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.assign(`/api/auth/login?returnTo=${encodeURIComponent("/panier")}`);
        return;
      }
      if (!response.ok || !data.url) {
        setError(data.error || "Le paiement n'a pas pu démarrer. Réessayez dans un instant.");
        setPending(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Connexion interrompue. Vérifiez votre réseau puis réessayez.");
      setPending(false);
    }
  }

  if (!inCart.length) {
    return (
      <div className="card mt-10 p-10 text-center">
        {removedNotice}
        <h2 className="text-2xl">Votre panier est vide</h2>
        <p className="mt-2 text-muted">Choisissez une formation pour commencer.</p>
        <Link href="/formations" className="btn btn-primary mt-6">
          Voir les formations
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div>
        {removedNotice}
        {cancelled && (
          <p role="status" className="mb-6 rounded-[var(--radius)] border border-line bg-surface p-4">
            Le paiement a été annulé, rien n'a été débité. Votre panier est intact.
          </p>
        )}
        <ul className="border-t border-line">
          {lines.map(({ course, free, reason }) => (
            <li key={course.slug} className="flex items-start gap-4 border-b border-line py-6 sm:gap-6">
              {/* The course cover, so the buyer recognises what she is paying for. */}
              {course.image && (
                <Link
                  href={`/formations/${course.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-[calc(var(--radius)*0.6)] bg-inverse sm:w-40"
                >
                  <Image src={course.image} alt="" fill sizes="(min-width: 640px) 160px, 96px" className="object-cover object-[center_30%]" />
                </Link>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl sm:text-2xl">
                  <Link href={`/formations/${course.slug}`} className="hover:text-accent">
                    {course.title}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-muted">{reason ?? course.short}</p>
                <button
                  type="button"
                  onClick={() => remove(course.slug)}
                  className="mt-3 text-sm font-medium underline underline-offset-2"
                >
                  Retirer<span className="sr-only"> {course.title}</span>
                </button>
              </div>
              <p className={`shrink-0 font-display text-2xl ${free ? "text-muted line-through" : ""}`}>
                {formatPrice(course.price)}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <aside>
        <div className="card p-6 md:p-8 lg:sticky lg:top-24">
          <h2 className="text-2xl">Récapitulatif</h2>
          <p className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
            <span className="text-muted">Total</span>
            <span className="font-display text-4xl">{formatPrice(total)}</span>
          </p>
          <label className="mt-5 flex cursor-pointer gap-3 text-sm">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--c-accent)]"
            />
            <span>
              Je demande l'accès immédiat à mes formations et je renonce à mon droit de rétractation de 14 jours.
            </span>
          </label>
          <button
            type="button"
            onClick={() => {
              if (!consent) {
                setError("Cochez la case ci-dessus pour ouvrir vos formations dès le paiement.");
                return;
              }
              void checkout();
            }}
            disabled={pending || total === 0}
            aria-busy={pending}
            className="btn btn-primary mt-6 w-full"
          >
            {pending ? "Ouverture du paiement…" : loggedIn ? "Payer ma commande" : "Me connecter et payer"}
          </button>
          {error && (
            <p role="alert" className="field-error mt-3">
              {error}
            </p>
          )}
          {!loggedIn && (
            <p className="mt-4 text-sm">
              Un compte est nécessaire pour acheter : vos formations y sont rattachées. Vous retrouverez votre panier
              juste après la connexion.
            </p>
          )}
          <p className="mt-4 text-sm text-muted">
            Paiement par carte sécurisé par Stripe. Vos formations s'ouvrent dans votre espace élève dès le paiement
            confirmé.
          </p>
          <p className="mt-3 text-sm text-muted">
            En payant, vous acceptez les{" "}
            <Link href="/legal#cgv" className="underline underline-offset-2">
              conditions de vente
            </Link>
            .
          </p>
        </div>
      </aside>
    </div>
  );
}
