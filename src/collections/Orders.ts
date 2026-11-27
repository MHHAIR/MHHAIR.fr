import type { CollectionConfig, Where } from "payload";
import { nobody, ownerOrOwnDocs } from "../access";
import { notifyOrderPaid } from "../lib/notify";

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { singular: "Commande", plural: "Commandes" },
  admin: {
    // No useAsTitle: the order number reads better than a Stripe session identifier.
    defaultColumns: ["createdAt", "user", "items", "total", "status"],
    listSearchableFields: ["stripeSessionId", "stripePaymentIntentId"],
    group: "Ventes",
    description:
      "Les commandes se créent et se mettent à jour toutes seules au paiement : elles se consultent mais ne se modifient pas ici. « En attente de paiement » = la personne a ouvert la page de paiement sans payer ; une commande en attente peut être supprimée au bout de 24 h. Un remboursement se fait dans Stripe ; l'accès à la formation est alors retiré automatiquement.",
  },
  access: {
    read: ownerOrOwnDocs,
    // An order is the trace of a real payment. Checkout and the Stripe webhook write it with
    // overrideAccess; nobody edits one by hand, so "paid" always means Stripe was paid.
    create: nobody,
    update: nobody,
    // Abandoned checkouts can be cleaned up; paid orders stay for the accounts. A pending order is
    // kept for a day: its Stripe payment page stays open that long, and a buyer who paid after the
    // order was deleted would be charged without getting the course.
    delete: ({ req }): boolean | Where =>
      req.user?.role === "owner"
        ? {
            or: [
              { status: { equals: "refunded" } },
              {
                and: [
                  { status: { equals: "pending" } },
                  { createdAt: { less_than: new Date(Date.now() - 86_400_000).toISOString() } },
                ],
              },
            ],
          }
        : false,
  },
  hooks: {
    // One email to the owner and one to the student, the moment the order becomes paid.
    // A webhook retry finds the order already paid, so nothing is sent twice.
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (doc.status === "paid" && previousDoc?.status !== "paid") await notifyOrderPaid(req.payload, doc.id);
        return doc;
      },
    ],
  },
  fields: [
    { name: "user", type: "relationship", relationTo: "users", label: "Élève", required: true, index: true },
    { name: "items", type: "relationship", relationTo: "courses", hasMany: true, label: "Formations", required: true },
    { name: "total", type: "number", label: "Montant (€)", required: true },
    {
      name: "status",
      type: "select",
      label: "Statut",
      required: true,
      defaultValue: "pending",
      index: true,
      options: [
        { label: "En attente de paiement", value: "pending" },
        { label: "Payée", value: "paid" },
        { label: "Remboursée", value: "refunded" },
      ],
    },
    { name: "paidAt", type: "date", label: "Payée le", admin: { date: { pickerAppearance: "dayAndTime" } } },
    {
      name: "stripeSessionId",
      type: "text",
      label: "Session Stripe",
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "Référence technique, utile pour retrouver le paiement dans Stripe.",
      },
    },
    {
      name: "stripePaymentIntentId",
      type: "text",
      label: "Paiement Stripe",
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "Collez cette référence dans la recherche de Stripe pour ouvrir le paiement.",
      },
    },
  ],
};
