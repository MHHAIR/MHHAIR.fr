import { z } from "zod";

const optionalText = z.string().trim().max(300).nullish();
const optionalUrl = z
  .union([z.literal(""), z.url({ protocol: /^https?$/, error: "Le lien doit commencer par https://" })])
  .nullish();

/** Single source of truth for what the owner (or an assistant) may write in the site settings. */
export const siteConfigSchema = z.object({
  brand: z.object({
    name: z.string().trim().min(1, "Le nom du site est obligatoire").max(60),
    slogan: optionalText,
  }),
  contact: z
    .object({
      email: z.union([z.literal(""), z.email("Adresse email invalide")]).nullish(),
      phone: z
        .union([z.literal(""), z.string().regex(/^[+\d][\d\s.-]{6,20}$/, "Numéro de téléphone invalide")])
        .nullish(),
      whatsapp: z
        .union([z.literal(""), z.string().regex(/^\+?\d{8,15}$/, "WhatsApp : chiffres uniquement, avec l'indicatif")])
        .nullish(),
      address: optionalText,
      hours: optionalText,
    })
    .nullish(),
  social: z
    .object({ instagram: optionalUrl, tiktok: optionalUrl, facebook: optionalUrl, youtube: optionalUrl })
    .nullish(),
  legal: z
    .object({
      company: optionalText,
      form: optionalText,
      capital: optionalText,
      siret: optionalText,
      rcs: optionalText,
      address: optionalText,
      publisher: optionalText,
      host: optionalText,
      vat: optionalText,
      mediator: optionalText,
    })
    .nullish(),
  seo: z
    .object({
      title: z.string().trim().max(70, "Titre SEO : 70 caractères maximum").nullish(),
      description: z.string().trim().max(170, "Description SEO : 170 caractères maximum").nullish(),
    })
    .nullish(),
});

const hex = z.union([
  z.literal(""),
  z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur attendue au format #RRGGBB"),
]);

export const themeSchema = z.object({
  preset: z.enum(["signature", "nuit", "studio"]),
  presetHomme: z.enum(["signature", "nuit", "studio"]).nullish(),
  accent: hex.nullish(),
  radius: z.enum(["net", "doux", "rond"]).nullish(),
});

export function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  if (!issue) return "Valeur invalide";
  return issue.path.length ? `${issue.path.join(" › ")} : ${issue.message}` : issue.message;
}
