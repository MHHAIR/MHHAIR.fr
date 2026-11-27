import type { CollectionConfig } from "payload";
import { isOwner, isOwnerField } from "../access";

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const Courses: CollectionConfig = {
  slug: "courses",
  labels: { singular: "Formation", plural: "Formations" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "price", "isBundle", "published"],
    group: "Académie",
  },
  access: {
    // Visitors only see published courses; the owner sees drafts too.
    read: ({ req }) => (req.user?.role === "owner" ? true : { published: { equals: true } }),
    create: isOwner,
    update: isOwner,
    delete: isOwner,
  },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    {
      name: "slug",
      type: "text",
      label: "Adresse (slug)",
      required: true,
      unique: true,
      index: true,
      admin: { position: "sidebar", description: "Laissez vide : il est créé à partir du titre." },
      hooks: {
        beforeValidate: [({ value, data }) => slugify(String(value || data?.title || ""))],
      },
    },
    {
      name: "published",
      type: "checkbox",
      label: "En vente",
      defaultValue: false,
      admin: { position: "sidebar" },
    },
    {
      name: "order",
      type: "number",
      label: "Ordre d'affichage",
      defaultValue: 0,
      admin: { position: "sidebar" },
    },
    {
      type: "row",
      fields: [
        { name: "price", type: "number", label: "Prix (€)", required: true, min: 1 },
        { name: "oldPrice", type: "number", label: "Prix barré (€)", min: 0 },
      ],
    },
    { name: "tag", type: "text", label: "Étiquette", admin: { description: "Ex. Technique, Business, Pack." } },
    { name: "short", type: "textarea", label: "Résumé (carte)", required: true, maxLength: 220 },
    { name: "description", type: "textarea", label: "Description complète" },
    { name: "image", type: "upload", relationTo: "media", label: "Image de couverture" },
    {
      type: "row",
      fields: [
        { name: "duration", type: "text", label: "Durée", admin: { description: "Ex. 12 h de vidéo" } },
        { name: "level", type: "text", label: "Niveau" },
      ],
    },
    {
      name: "outcomes",
      type: "array",
      label: "Ce que l'élève saura faire",
      labels: { singular: "Compétence", plural: "Compétences" },
      fields: [{ name: "text", type: "text", required: true }],
    },
    {
      name: "bonus",
      type: "array",
      label: "Bonus inclus",
      labels: { singular: "Bonus", plural: "Bonus" },
      fields: [{ name: "text", type: "text", required: true }],
    },
    {
      name: "isBundle",
      type: "checkbox",
      label: "C'est un pack (regroupe d'autres formations)",
      defaultValue: false,
    },
    {
      name: "includes",
      type: "relationship",
      relationTo: "courses",
      hasMany: true,
      label: "Formations incluses dans le pack",
      admin: { condition: (data) => Boolean(data?.isBundle) },
      filterOptions: { isBundle: { not_equals: true } },
    },
    {
      name: "modules",
      type: "array",
      label: "Programme",
      labels: { singular: "Module", plural: "Modules" },
      admin: { condition: (data) => !data?.isBundle, initCollapsed: true },
      fields: [
        { name: "title", type: "text", label: "Titre du module", required: true },
        {
          name: "lessons",
          type: "array",
          label: "Leçons",
          labels: { singular: "Leçon", plural: "Leçons" },
          fields: [
            { name: "title", type: "text", label: "Titre", required: true },
            {
              type: "row",
              fields: [
                { name: "duration", type: "text", label: "Durée", admin: { description: "Ex. 14 min" } },
                { name: "freePreview", type: "checkbox", label: "Extrait gratuit", defaultValue: false },
              ],
            },
            {
              name: "videoUrl",
              type: "text",
              label: "Lien de la vidéo",
              admin: {
                description:
                  "Lien YouTube (non répertorié), Vimeo ou fichier .mp4. Visible uniquement par les élèves inscrites.",
              },
              // Never exposed through the public API: pages read it server side after checking enrollment.
              access: { read: isOwnerField },
            },
            { name: "notes", type: "textarea", label: "Notes de la leçon" },
          ],
        },
      ],
    },
  ],
};
