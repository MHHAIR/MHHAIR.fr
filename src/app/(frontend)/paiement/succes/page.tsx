import type { Metadata } from "next";
import Link from "next/link";
import { ClearCartOnMount } from "@/components/cart";
import { getCurrentUser, payloadClient, relationId } from "@/lib/data";
import { fulfillCheckout, getStripe, stripeConfigured } from "@/lib/stripe";

export const metadata: Metadata = { title: "Paiement confirmé", robots: { index: false } };

type Outcome = "paid" | "processing" | "unknown";

async function confirm(sessionId: string | undefined): Promise<Outcome> {
  if (!sessionId || !sessionId.startsWith("cs_") || !stripeConfigured()) return "unknown";
  const user = await getCurrentUser();
  if (!user) return "unknown";

  try {
    const payload = await payloadClient();
    const orders = await payload.find({
      collection: "orders",
      where: { stripeSessionId: { equals: sessionId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const order = orders.docs[0];
    // Only the buyer can confirm their own order.
    if (!order || relationId(order.user) !== user.id) return "unknown";

    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const result = await fulfillCheckout(payload, session);
    return result.fulfilled ? "paid" : "processing";
  } catch {
    return "processing";
  }
}

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const outcome = await confirm(session_id);

  return (
    <section className="shell max-w-2xl py-20 text-center md:py-28">
      {outcome === "paid" && (
        <>
          <ClearCartOnMount />
          <p className="eyebrow rise">Paiement confirmé</p>
          <h1 className="rise mt-3 text-5xl md:text-6xl">Bienvenue dans l'académie</h1>
          <p className="rise mt-5 text-lg text-muted">
            Vos formations sont ouvertes. Vous pouvez commencer tout de suite, et y revenir quand vous voulez.
          </p>
          <Link href="/espace-eleve" className="btn btn-primary rise mt-8">
            Commencer ma formation
          </Link>
        </>
      )}
      {outcome === "processing" && (
        <>
          <h1 className="text-4xl md:text-5xl">Votre paiement est en cours de validation</h1>
          <p className="mt-5 text-lg text-muted">
            Cela prend en général moins d'une minute. Vos formations apparaîtront dans votre espace élève dès la
            confirmation de la banque.
          </p>
          <Link href="/espace-eleve" className="btn btn-primary mt-8">
            Ouvrir mon espace élève
          </Link>
        </>
      )}
      {outcome === "unknown" && (
        <>
          <h1 className="text-4xl md:text-5xl">Nous ne retrouvons pas cette commande</h1>
          <p className="mt-5 text-lg text-muted">
            Si vous venez de payer, connectez-vous avec le compte utilisé pour l'achat : vos formations sont dans
            votre espace élève. Sinon, écrivez-nous et nous regardons avec vous.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/espace-eleve" className="btn btn-primary">
              Ouvrir mon espace élève
            </Link>
            <Link href="/contact" className="btn btn-ghost">
              Nous écrire
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
