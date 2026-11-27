import type { CollectionConfig } from "payload";
import { anyone, isOwner } from "../access";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Image", plural: "Images" },
  admin: { group: "Contenu", useAsTitle: "alt" },
  access: { read: anyone, create: isOwner, update: isOwner, delete: isOwner },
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
      admin: { description: "Lue par les lecteurs d'écran et par Google." },
    },
  ],
};
