import type { Block, GlobalConfig } from "payload";
import { anyone, isOwner } from "../access";
import { refreshContent } from "../lib/contentCache";

const Hero: Block = {
  slug: "hero",
  labels: { singular: "En-tête", plural: "En-têtes" },
  fields: [
    { name: "eyebrow", type: "text", label: "Sur-titre" },
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "lead", type: "textarea", label: "Texte d'accroche" },
    { name: "image", type: "upload", relationTo: "media", label: "Photo principale" },
    { name: "imageSecondary", type: "upload", relationTo: "media", label: "Petite photo en superposition" },
    // No longer displayed: photos are the same in both themes. Kept, hidden, so that
    // the database column is not dropped while the site is live.
    { name: "imageHomme", type: "upload", relationTo: "media", admin: { hidden: true } },
    { name: "imageSecondaryHomme", type: "upload", relationTo: "media", admin: { hidden: true } },
    {
      type: "row",
      fields: [
        { name: "primaryLabel", type: "text", label: "Bouton principal" },
        { name: "primaryHref", type: "text", label: "Lien du bouton principal" },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "secondaryLabel", type: "text", label: "Bouton secondaire" },
        { name: "secondaryHref", type: "text", label: "Lien du bouton secondaire" },
      ],
    },
    {
      name: "stats",
      type: "array",
      label: "Chiffres clés",
      maxRows: 3,
      fields: [
        {
          type: "row",
          fields: [
            { name: "value", type: "text", label: "Chiffre", required: true },
            { name: "label", type: "text", label: "Légende", required: true },
          ],
        },
      ],
    },
  ],
};

const Formations: Block = {
  slug: "formations",
  labels: { singular: "Catalogue des formations", plural: "Catalogues" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "subtitle", type: "textarea", label: "Sous-titre" },
  ],
};

const Pack: Block = {
  slug: "pack",
  labels: { singular: "Mise en avant du pack", plural: "Mises en avant du pack" },
  fields: [
    { name: "eyebrow", type: "text", label: "Sur-titre" },
    { name: "course", type: "relationship", relationTo: "courses", label: "Pack à mettre en avant", required: true },
    { name: "image", type: "upload", relationTo: "media", label: "Photo" },
    // No longer displayed (see the hero block); kept hidden to leave the database untouched.
    { name: "imageHomme", type: "upload", relationTo: "media", admin: { hidden: true } },
    {
      name: "points",
      type: "array",
      label: "Arguments",
      fields: [{ name: "text", type: "text", required: true }],
    },
  ],
};

const Homme: Block = {
  slug: "homme",
  labels: { singular: "Section Homme", plural: "Sections Homme" },
  fields: [
    { name: "eyebrow", type: "text", label: "Sur-titre" },
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "text", type: "textarea", label: "Texte" },
    { name: "image", type: "upload", relationTo: "media", label: "Photo" },
    {
      name: "course",
      type: "relationship",
      relationTo: "courses",
      label: "Formation à mettre en avant",
      admin: { description: "Son prix et le bouton d'achat s'affichent dans la section." },
    },
    {
      name: "points",
      type: "array",
      label: "Arguments",
      fields: [{ name: "text", type: "text", required: true }],
    },
  ],
};

const Valeurs: Block = {
  slug: "valeurs",
  labels: { singular: "Arguments de l'académie", plural: "Arguments" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "subtitle", type: "textarea", label: "Sous-titre" },
    { name: "image", type: "upload", relationTo: "media", label: "Photo" },
    {
      name: "items",
      type: "array",
      label: "Arguments",
      fields: [
        { name: "title", type: "text", label: "Titre", required: true },
        { name: "text", type: "textarea", label: "Texte", required: true },
      ],
    },
  ],
};

const Galerie: Block = {
  slug: "galerie",
  labels: { singular: "Galerie photo", plural: "Galeries" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "subtitle", type: "textarea", label: "Sous-titre" },
    { name: "images", type: "upload", relationTo: "media", hasMany: true, label: "Photos" },
    // No longer displayed (see the hero block); kept hidden to leave the database untouched.
    { name: "imagesHomme", type: "upload", relationTo: "media", hasMany: true, admin: { hidden: true } },
  ],
};

const Video: Block = {
  slug: "video",
  labels: { singular: "Vidéo de présentation", plural: "Vidéos" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "text", type: "textarea", label: "Texte" },
    { name: "videoUrl", type: "text", label: "Lien de la vidéo (.mp4)", required: true },
    { name: "poster", type: "upload", relationTo: "media", label: "Image d'attente" },
  ],
};

const Avis: Block = {
  slug: "avis",
  labels: { singular: "Avis d'élèves", plural: "Avis" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    {
      name: "items",
      type: "array",
      label: "Avis",
      admin: { description: "Uniquement de vrais avis, avec l'accord de la personne." },
      fields: [
        { name: "quote", type: "textarea", label: "Avis", required: true },
        { name: "name", type: "text", label: "Prénom", required: true },
        { name: "role", type: "text", label: "Précision", admin: { description: "Ex. Coiffeuse à domicile, Lyon" } },
      ],
    },
  ],
};

const Faq: Block = {
  slug: "faq",
  labels: { singular: "Questions fréquentes", plural: "FAQ" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "subtitle", type: "textarea", label: "Sous-titre" },
    {
      name: "items",
      type: "array",
      label: "Questions",
      fields: [
        { name: "question", type: "text", label: "Question", required: true },
        { name: "answer", type: "textarea", label: "Réponse", required: true },
      ],
    },
  ],
};

const Cta: Block = {
  slug: "cta",
  labels: { singular: "Appel à l'action", plural: "Appels à l'action" },
  fields: [
    { name: "title", type: "text", label: "Titre", required: true },
    { name: "text", type: "textarea", label: "Texte" },
    {
      type: "row",
      fields: [
        { name: "label", type: "text", label: "Bouton", required: true },
        { name: "href", type: "text", label: "Lien", required: true },
      ],
    },
  ],
};

export const Home: GlobalConfig = {
  slug: "home",
  label: "Page d'accueil",
  admin: { group: "Contenu", description: "Glissez les sections pour changer leur ordre." },
  access: { read: anyone, update: isOwner },
  versions: { max: 20 },
  hooks: { afterChange: [refreshContent] },
  fields: [
    {
      name: "layout",
      type: "blocks",
      label: "Sections",
      labels: { singular: "Section", plural: "Sections" },
      blocks: [Hero, Formations, Pack, Homme, Valeurs, Galerie, Video, Avis, Faq, Cta],
    },
  ],
};
