import type { CollectionConfig } from "payload";
import { isOwner } from "../access";

export const Messages: CollectionConfig = {
  slug: "messages",
  labels: { singular: "Message", plural: "Messages" },
  admin: {
    useAsTitle: "subject",
    defaultColumns: ["createdAt", "name", "subject", "status"],
    group: "Ventes",
    description: "Messages envoyés depuis la page Contact.",
  },
  // The contact form writes through a server action; the public API stays closed to avoid spam.
  access: { read: isOwner, create: isOwner, update: isOwner, delete: isOwner },
  fields: [
    {
      name: "status",
      type: "select",
      label: "Statut",
      required: true,
      defaultValue: "nouveau",
      options: [
        { label: "Nouveau", value: "nouveau" },
        { label: "Répondu", value: "repondu" },
        { label: "Archivé", value: "archive" },
      ],
      admin: { position: "sidebar" },
    },
    { name: "name", type: "text", label: "Nom", required: true },
    { name: "email", type: "email", label: "Email", required: true },
    { name: "phone", type: "text", label: "Téléphone" },
    { name: "subject", type: "text", label: "Sujet", required: true },
    { name: "message", type: "textarea", label: "Message", required: true },
  ],
};
