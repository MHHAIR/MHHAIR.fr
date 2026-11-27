import { APIError, type GlobalConfig } from "payload";
import { anyone, isOwner } from "../access";
import { refreshContent } from "../lib/contentCache";
import { firstIssue, siteConfigSchema, themeSchema } from "../lib/siteConfigSchema";
import { PRESETS } from "../lib/theme";

export const SiteConfig: GlobalConfig = {
  slug: "site-config",
  label: "Réglages du site",
  admin: { group: "Contenu" },
  access: { read: anyone, update: isOwner },
  versions: { max: 20 },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        const result = siteConfigSchema.safeParse(data ?? {});
        if (!result.success) throw new APIError(firstIssue(result.error), 400);
        return data;
      },
    ],
    afterChange: [refreshContent],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Identité",
          fields: [
            {
              name: "brand",
              type: "group",
              label: false,
              fields: [
                { name: "name", type: "text", label: "Nom du site", required: true, defaultValue: "MHHair" },
                { name: "slogan", type: "text", label: "Slogan" },
              ],
            },
            {
              name: "seo",
              type: "group",
              label: "Référencement (Google)",
              fields: [
                { name: "title", type: "text", label: "Titre", maxLength: 70 },
                { name: "description", type: "textarea", label: "Description", maxLength: 170 },
              ],
            },
          ],
        },
        {
          label: "Contact",
          fields: [
            {
              name: "contact",
              type: "group",
              label: false,
              fields: [
                { name: "email", type: "text", label: "Email de contact" },
                { name: "phone", type: "text", label: "Téléphone" },
                {
                  name: "whatsapp",
                  type: "text",
                  label: "WhatsApp",
                  admin: { description: "Avec l'indicatif, sans espaces. Ex. +33612345678" },
                },
                { name: "address", type: "text", label: "Adresse" },
                { name: "hours", type: "text", label: "Horaires de réponse" },
              ],
            },
            {
              name: "social",
              type: "group",
              label: "Réseaux sociaux",
              fields: [
                { name: "instagram", type: "text", label: "Instagram (lien complet)" },
                { name: "tiktok", type: "text", label: "TikTok (lien complet)" },
                { name: "facebook", type: "text", label: "Facebook (lien complet)" },
                { name: "youtube", type: "text", label: "YouTube (lien complet)" },
              ],
            },
          ],
        },
        {
          label: "Informations légales",
          description: "Ces champs remplissent les mentions légales et les CGV.",
          fields: [
            {
              name: "legal",
              type: "group",
              label: false,
              fields: [
                { name: "company", type: "text", label: "Raison sociale" },
                { name: "form", type: "text", label: "Forme juridique", admin: { description: "Ex. SASU" } },
                { name: "capital", type: "text", label: "Capital social" },
                { name: "siret", type: "text", label: "SIRET" },
                { name: "rcs", type: "text", label: "RCS" },
                { name: "address", type: "text", label: "Siège social" },
                { name: "publisher", type: "text", label: "Directrice de la publication" },
                { name: "host", type: "text", label: "Hébergeur" },
                { name: "vat", type: "text", label: "Mention TVA" },
                { name: "mediator", type: "text", label: "Médiateur de la consommation" },
              ],
            },
          ],
        },
      ],
    },
  ],
};

export const Theme: GlobalConfig = {
  slug: "theme",
  label: "Apparence",
  admin: { group: "Contenu" },
  access: { read: anyone, update: isOwner },
  versions: { max: 20 },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        const result = themeSchema.safeParse(data ?? {});
        if (!result.success) throw new APIError(firstIssue(result.error), 400);
        return data;
      },
    ],
    afterChange: [refreshContent],
  },
  fields: [
    {
      name: "preset",
      type: "select",
      label: "Thème clair (soleil)",
      required: true,
      defaultValue: "signature",
      options: Object.entries(PRESETS).map(([value, preset]) => ({ value, label: preset.label })),
      admin: {
        description:
          "Le visiteur passe du thème clair au thème sombre avec le soleil et la lune de l'en-tête. Le thème clair est affiché par défaut. Seules les couleurs changent.",
      },
    },
    {
      name: "presetHomme",
      type: "select",
      label: "Thème sombre (lune)",
      defaultValue: "nuit",
      options: Object.entries(PRESETS).map(([value, preset]) => ({ value, label: preset.label })),
    },
    {
      name: "accent",
      type: "text",
      label: "Couleur d'accent personnalisée (thème clair)",
      admin: { description: "Optionnel. Format #RRGGBB. Laissez vide pour garder celle du thème." },
    },
    {
      name: "radius",
      type: "select",
      label: "Coins",
      defaultValue: "doux",
      options: [
        { label: "Nets", value: "net" },
        { label: "Doux", value: "doux" },
        { label: "Ronds", value: "rond" },
      ],
    },
  ],
};
