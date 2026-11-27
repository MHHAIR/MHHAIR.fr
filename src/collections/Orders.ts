import type { CollectionConfig } from "payload";
import { isOwner, ownerOrOwnDocs } from "../access";

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { singular: "Commande", plural: "Commandes" },
  admin: {
    useAsTitle: "stripeSessionId",
    defaultColumns: ["createdAt", "user", "total", "status"],
    group: "Ventes",
    description: "Créées automatiquement au paiement. Le remboursement se fait dans Stripe.",
  },
  access: { read: ownerOrOwnDocs, create: isOwner, update: isOwner, delete: isOwner },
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
      admin: { readOnly: true, position: "sidebar" },
    },
    {
      name: "stripePaymentIntentId",
      type: "text",
      label: "Paiement Stripe",
      admin: { readOnly: true, position: "sidebar" },
    },
  ],
};
