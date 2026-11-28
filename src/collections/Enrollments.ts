import type { CollectionConfig } from "payload";
import { isOwner, nobodyField, ownerOrOwnDocs } from "../access";

export const Enrollments: CollectionConfig = {
  slug: "enrollments",
  labels: { singular: "Accès élève", plural: "Accès élèves" },
  admin: {
    defaultColumns: ["user", "course", "source", "createdAt"],
    group: "Académie",
    description:
      "Un accès ouvre une formation à une élève. Il se crée tout seul quand elle paie. Pour offrir une formation : « Créer », choisissez l'élève et la formation, puis enregistrez. Pour retirer une formation à une élève, supprimez son accès.",
  },
  access: { read: ownerOrOwnDocs, create: isOwner, update: isOwner, delete: isOwner },
  indexes: [{ fields: ["user", "course"], unique: true }],
  fields: [
    {
      name: "user",
      type: "relationship",
      relationTo: "users",
      label: "Élève",
      required: true,
      index: true,
      admin: {
        description:
          "Tapez son email pour la trouver. Si elle n'apparaît pas, elle n'a pas encore de compte : demandez-lui de se connecter une fois sur le site, ou créez son compte dans « Comptes ».",
      },
    },
    {
      name: "course",
      type: "relationship",
      relationTo: "courses",
      label: "Formation",
      required: true,
      filterOptions: { isBundle: { not_equals: true } },
      admin: {
        description:
          "Les packs ne sont pas proposés ici : pour offrir un pack, créez un accès pour chacune de ses formations. Une élève ne peut avoir qu'un seul accès par formation.",
      },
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
      admin: { description: "Laissez « Offert par l'académie » quand vous créez l'accès vous-même." },
    },
    {
      name: "order",
      type: "relationship",
      relationTo: "orders",
      label: "Commande",
      admin: { readOnly: true, description: "Rempli automatiquement quand l'accès vient d'un achat." },
      // A refund removes the accesses linked to the refunded order: linking an offered access
      // to an order by hand would make it disappear with that refund.
      access: { create: nobodyField, update: nobodyField },
    },
    {
      name: "secondSectionAt",
      type: "date",
      label: "Deuxième chapitre ouvert le",
      admin: {
        readOnly: true,
        date: { pickerAppearance: "dayAndTime" },
        description:
          "Rempli tout seul la première fois que l'élève ouvre une leçon du deuxième chapitre. À partir de cette date, la garantie « satisfait ou remboursé » ne s'applique plus à sa commande.",
      },
      // Written by the lesson page only: it is the proof used to refuse a refund.
      access: { create: nobodyField, update: nobodyField },
    },
    {
      name: "completedLessons",
      type: "json",
      label: "Leçons terminées",
      defaultValue: [],
      // A raw list of technical identifiers: nothing the owner can read or should edit.
      admin: { hidden: true },
      access: { create: nobodyField, update: nobodyField },
    },
  ],
};
