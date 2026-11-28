import type { CollectionConfig } from "payload";
import { isOwner } from "../access";

/** Folder of these files in the storage bucket. The public image route refuses this prefix. */
export const DOCUMENTS_PREFIX = "documents";

export const Documents: CollectionConfig = {
  slug: "documents",
  labels: { singular: "Document", plural: "Documents" },
  admin: {
    group: "Académie",
    useAsTitle: "title",
    defaultColumns: ["title", "filename", "createdAt"],
    listSearchableFields: ["title", "filename"],
    description:
      "Les fichiers remis aux élèves : fiches PDF, modèles Excel, checklists. Déposez le fichier ici, puis ajoutez-le à une formation dans l'onglet « Leçons et vidéos ». Seules les élèves inscrites à cette formation peuvent le télécharger.",
  },
  // Paid content: the API only serves these files to the owner. Students download them through
  // the student area, which checks their enrollment first.
  access: { read: isOwner, create: isOwner, update: isOwner, delete: isOwner },
  upload: {
    staticDir: "documents",
    mimeTypes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/msword",
      "application/zip",
      "image/*",
    ],
  },
  fields: [
    {
      name: "title",
      type: "text",
      label: "Nom affiché à l'élève",
      required: true,
      admin: { description: "Ex. « Fiche mémo : quantités de mèches »." },
    },
  ],
};
