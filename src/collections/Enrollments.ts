import type { CollectionConfig } from "payload";
import { isOwner, ownerOrOwnDocs } from "../access";

export const Enrollments: CollectionConfig = {
  slug: "enrollments",
  labels: { singular: "Accès élève", plural: "Accès élèves" },
  admin: {
    defaultColumns: ["user", "course", "source", "createdAt"],
    group: "Académie",
    description:
      "Un accès ouvre une formation à une élève. Il est créé au paiement ; vous pouvez aussi en offrir un à la main.",
  },
  access: { read: ownerOrOwnDocs, create: isOwner, update: isOwner, delete: isOwner },
  indexes: [{ fields: ["user", "course"], unique: true }],
  fields: [
    { name: "user", type: "relationship", relationTo: "users", label: "Élève", required: true, index: true },
    {
      name: "course",
      type: "relationship",
      relationTo: "courses",
      label: "Formation",
      required: true,
      filterOptions: { isBundle: { not_equals: true } },
    },
    {
      name: "source",
      type: "select",
      label: "Origine",
      required: true,
      defaultValue: "offert",
      options: [
        { label: "Achat", value: "achat" },
        { label: "Offert par l'académie", value: "offert" },
      ],
    },
    { name: "order", type: "relationship", relationTo: "orders", label: "Commande", admin: { readOnly: true } },
    {
      name: "completedLessons",
      type: "json",
      label: "Leçons terminées",
      defaultValue: [],
      admin: { readOnly: true, description: "Mis à jour quand l'élève coche une leçon." },
    },
  ],
};
