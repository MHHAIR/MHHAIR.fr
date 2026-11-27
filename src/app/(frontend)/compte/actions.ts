"use server";

import { revalidatePath } from "next/cache";
import { formatPrice, getCurrentUser, getEnrollments, payloadClient, relationId } from "@/lib/data";
import { checkRefund, REFUND_DAYS, REFUND_MAX_PERCENT, refundSubject } from "@/lib/refund";

/**
 * Sends a refund request to the owner for an order that meets the guarantee.
 * Nothing is refunded here: lessons are marked done by the student herself, so the owner keeps
 * the last word and refunds in Stripe, which then closes the access (see the Stripe webhook).
 * The page shows the outcome after the refresh, so nothing is returned.
 */
export async function requestRefund(formData: FormData) {
  const orderId = Number(formData.get("orderId"));
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(orderId) || orderId <= 0) return;

  const payload = await payloadClient();
  const order = await payload.findByID({
    collection: "orders",
    id: orderId,
    depth: 1,
    overrideAccess: true,
    disableErrors: true,
  });
  // The order comes from the form: it must belong to the signed-in account.
  if (!order || relationId(order.user) !== user.id) return;

  // The conditions are checked again here: the button may be on a page opened days ago.
  const check = checkRefund(order, await getEnrollments(user.id));
  const subject = refundSubject(order.id);
  const already = await payload.count({
    collection: "messages",
    where: { email: { equals: user.email }, subject: { equals: subject } },
    overrideAccess: true,
  });

  if (check.eligible && already.totalDocs === 0) {
    const titles = order.items.map((item) => (typeof item === "object" ? item.title : "Formation")).join(", ");
    const paidOn = new Date(order.paidAt ?? order.createdAt).toLocaleDateString("fr-FR", {
      dateStyle: "long",
      timeZone: "Europe/Paris",
    });
    await payload.create({
      collection: "messages",
      data: {
        status: "nouveau",
        name: user.name || user.email,
        email: user.email,
        subject,
        message: [
          `Demande de remboursement envoyée depuis « Mon compte ».`,
          ``,
          `Commande n°${order.id} : ${titles}`,
          `Montant : ${formatPrice(order.total)}`,
          `Payée le ${paidOn}`,
          `Leçons suivies : ${check.percent} %`,
          ``,
          `Les conditions de la garantie sont remplies (moins de ${REFUND_DAYS} jours, moins de ${REFUND_MAX_PERCENT} % des leçons suivies).`,
          ``,
          `Pour rembourser : ouvrez le paiement dans Stripe${order.stripePaymentIntentId ? ` (référence ${order.stripePaymentIntentId})` : ""}, puis « Rembourser ». L'accès à la formation est retiré automatiquement.`,
        ].join("\n"),
      },
      overrideAccess: true,
    });
  }
  revalidatePath("/compte");
}

export type AccountState = { status: "idle" | "saved" | "error"; message?: string };

export async function updateName(_previous: AccountState, formData: FormData): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Votre session a expiré. Reconnectez-vous puis réessayez." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) {
    return { status: "error", message: "Indiquez votre nom (2 à 80 caractères)." };
  }

  try {
    const payload = await payloadClient();
    await payload.update({ collection: "users", id: user.id, data: { name }, overrideAccess: true });
    revalidatePath("/", "layout");
    return { status: "saved", message: "Nom enregistré." };
  } catch {
    return { status: "error", message: "L'enregistrement a échoué. Réessayez dans un instant." };
  }
}
