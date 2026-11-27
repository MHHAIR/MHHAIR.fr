import type { CollectionConfig } from "payload";
import { anyone, isOwner } from "../access";
import { refreshContent } from "../lib/contentCache";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Image", plural: "Images" },
  admin: {
    group: "Contenu",
    useAsTitle: "alt",
    defaultColumns: ["filename", "alt", "createdAt"],
    listSearchableFields: ["alt", "filename"],
    description:
      "Les photos du site (formations, page d'accueil). Formats JPG, PNG ou WebP. Les vidéos des leçons ne se déposent pas ici : collez leur lien dans la leçon.",
  },
  // Images are shown on public pages, so anyone may read them. Only the owner uploads.
  access: { read: anyone, create: isOwner, update: isOwner, delete: isOwner },
  // Pages keep a copy of each photo's address and description.
  hooks: { afterChange: [refreshContent], afterDelete: [refreshContent] },
  upload: {
    staticDir: "media",
    mimeTypes: ["image/*"],
    imageSizes: [
      { name: "card", width: 900, withoutEnlargement: true },
      { name: "wide", width: 1800, withoutEnlargement: true },
    ],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      label: "Description de l'image",
      required: true,
      admin: {
        description:
          "Décrivez ce qu'on voit, en quelques mots (ex. « Tresses collées vues de profil »). Lue par les lecteurs d'écran et par Google.",
      },
    },
  ],
};
