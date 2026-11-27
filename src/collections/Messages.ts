import type { CollectionConfig } from "payload";
import { isOwner, nobody, nobodyField } from "../access";
import { notifyNewMessage } from "../lib/notify";

// What the visitor wrote is a record: the owner reads it, she does not rewrite it.
const writtenByVisitor = { access: { update: nobodyField } } as const;

export const Messages: CollectionConfig = {
  slug: "messages",
  labels: { singular: "Message", plural: "Messages" },
  admin: {
    useAsTitle: "subject",
    defaultColumns: ["createdAt", "name", "subject", "status"],
    listSearchableFields: ["name", "email", "subject"],
    group: "Ventes",
    description:
      "Messages envoyés depuis la page Contact. Pour répondre, écrivez à l'adresse email du message depuis votre boîte mail, puis passez le statut sur « Répondu ».",
  },
  // The contact form writes through a server action; the public API stays closed to avoid spam.
  // Nobody creates a message from the admin: it would look like a real request from a visitor.
  access: { read: isOwner, create: nobody, update: isOwner, delete: isOwner },
  hooks: {
    // The owner is alerted by email as soon as a visitor writes.
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === "create") await notifyNewMessage(req.payload, doc);
        return doc;
      },
    ],
  },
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
      admin: {
        position: "sidebar",
        description:
          "« Nouveau » : à traiter, compté sur le tableau de bord. « Répondu » : vous avez répondu. « Archivé » : rien à faire (publicité, doublon…).",
      },
    },
    { name: "name", type: "text", label: "Nom", required: true, ...writtenByVisitor },
    {
      name: "email",
      type: "email",
      label: "Email",
      required: true,
      admin: { description: "L'adresse à laquelle répondre." },
      ...writtenByVisitor,
    },
    { name: "phone", type: "text", label: "Téléphone", ...writtenByVisitor },
    { name: "subject", type: "text", label: "Sujet", required: true, ...writtenByVisitor },
    { name: "message", type: "textarea", label: "Message", required: true, ...writtenByVisitor },
  ],
};
