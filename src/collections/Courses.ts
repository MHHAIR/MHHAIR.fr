import { APIError, type CollectionConfig } from "payload";
import { isOwner, isOwnerField } from "../access";
import { refreshContent } from "../lib/contentCache";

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
  defaultSort: "order",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "price", "published", "isBundle", "order"],
    listSearchableFields: ["title", "tag", "slug"],
    group: "Académie",
    description:
      "Vos formations et vos packs. Une formation n'apparaît sur le site que lorsque « En vente » est coché.",
    // Opens the public page from the edit screen; a draft has no public page yet.
    preview: (doc) => (doc?.published && typeof doc.slug === "string" ? `/formations/${doc.slug}` : null),
  },
  access: {
    // Visitors only see published courses; the owner sees drafts too.
    read: ({ req }) => (req.user?.role === "owner" ? true : { published: { equals: true } }),
    create: isOwner,
    update: isOwner,
    delete: isOwner,
  },
  hooks: {
    afterChange: [refreshContent],
    afterDelete: [refreshContent],
    beforeDelete: [
      async ({ id, req }) => {
        // Students who bought the course would lose it, and the database refuses the deletion
        // with a technical error. Taking the course off sale is what the owner actually wants.
        const [enrollments, orders] = await Promise.all([
          req.payload.count({ collection: "enrollments", where: { course: { equals: id } }, req }),
          req.payload.count({ collection: "orders", where: { items: { in: [id] } }, req }),
        ]);
        if (enrollments.totalDocs || orders.totalDocs) {
          throw new APIError(
            "Des élèves ont déjà acheté ou reçu cette formation : elle ne peut pas être supprimée. Pour la retirer du site, décochez « En vente ».",
            400,
          );
        }
      },
    ],
  },
  fields: [
    {
      name: "published",
      type: "checkbox",
      label: "En vente",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description:
          "Coché : la formation est visible sur le site et peut être achetée. Décoché : c'est un brouillon, vous seule la voyez.",
      },
    },
    {
      name: "order",
      type: "number",
      label: "Ordre d'affichage",
      defaultValue: 0,
      admin: {
        position: "sidebar",
        description: "Le plus petit nombre s'affiche en premier sur le site.",
      },
    },
    {
      name: "slug",
      type: "text",
      label: "Adresse de la page",
      required: true,
      unique: true,
      index: true,
      admin: {
        position: "sidebar",
        description:
          "La fin de l'adresse de la page (…/formations/…). Laissez vide, elle est créée à partir du titre. Évitez de la changer ensuite : les liens déjà partagés ne marcheraient plus.",
      },
      hooks: {
        beforeValidate: [({ value, data }) => slugify(String(value || data?.title || ""))],
      },
      // The default "required" check would reject the empty value the description asks for;
      // the hook above fills it from the title.
      validate: (value: unknown, { data }: { data: { title?: unknown } }) =>
        Boolean(value || data?.title) || "Écrivez d'abord le titre de la formation.",
    },
    {
      type: "tabs",
      // Unnamed tabs are only a layout: the fields keep the same place in the database.
      tabs: [
        {
          label: "Présentation",
          description: "Ce que les visiteuses voient sur la page de la formation.",
          fields: [
            { name: "title", type: "text", label: "Titre", required: true },
            {
              type: "row",
              fields: [
                {
                  name: "price",
                  type: "number",
                  label: "Prix (€)",
                  required: true,
                  min: 1,
                  admin: { description: "Le prix payé par l'élève, en euros TTC." },
                },
                {
                  name: "oldPrice",
                  type: "number",
                  label: "Prix barré (€)",
                  min: 0,
                  admin: { description: "Facultatif. L'ancien prix, affiché barré à côté du prix." },
                },
              ],
            },
            {
              name: "tag",
              type: "text",
              label: "Étiquette",
              admin: { description: "Un mot affiché sur la carte. Ex. Technique, Business, Pack." },
            },
            {
              name: "short",
              type: "textarea",
              label: "Résumé (carte)",
              required: true,
              maxLength: 220,
              admin: { description: "Une ou deux phrases, 220 caractères au maximum." },
            },
            {
              name: "description",
              type: "textarea",
              label: "Description complète",
              admin: { description: "Le texte de la page de la formation." },
            },
            {
              name: "image",
              type: "upload",
              relationTo: "media",
              label: "Image de couverture",
              admin: { description: "Une photo horizontale de bonne qualité." },
            },
            {
              type: "row",
              fields: [
                { name: "duration", type: "text", label: "Durée", admin: { description: "Ex. 12 h de vidéo" } },
                { name: "level", type: "text", label: "Niveau", admin: { description: "Ex. Débutante, Confirmée" } },
              ],
            },
            {
              name: "outcomes",
              type: "array",
              label: "Ce que l'élève saura faire",
              labels: { singular: "Compétence", plural: "Compétences" },
              fields: [{ name: "text", type: "text", label: "Compétence", required: true }],
            },
            {
              name: "bonus",
              type: "array",
              label: "Bonus inclus",
              labels: { singular: "Bonus", plural: "Bonus" },
              fields: [{ name: "text", type: "text", label: "Bonus", required: true }],
            },
          ],
        },
        {
          label: "Leçons et vidéos",
          description: "Le programme que l'élève suit après son achat.",
          fields: [
            {
              name: "isBundle",
              type: "checkbox",
              label: "C'est un pack (regroupe d'autres formations)",
              defaultValue: false,
              admin: {
                description:
                  "Un pack n'a pas de leçons à lui : l'élève qui l'achète reçoit les formations choisies ci-dessous.",
              },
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
              name: "documents",
              type: "upload",
              relationTo: "documents",
              hasMany: true,
              label: "Documents à télécharger (bonus)",
              admin: {
                condition: (data) => !data?.isBundle,
                description:
                  "Fiches PDF, modèles, checklists. Les élèves inscrites les trouvent sous la vidéo de chaque leçon. Pour un pack, ajoutez les documents à chacune de ses formations.",
              },
              // Paid content, like the videos: never listed by the public API.
              access: { read: isOwnerField },
            },
            {
              name: "modules",
              type: "array",
              label: "Programme",
              labels: { singular: "Module", plural: "Modules" },
              admin: {
                condition: (data) => !data?.isBundle,
                initCollapsed: true,
                description: "Un module est un chapitre. Glissez les modules et les leçons pour changer leur ordre.",
                components: { RowLabel: "@/components/admin/RowTitle#RowTitle" },
              },
              fields: [
                { name: "title", type: "text", label: "Titre du module", required: true },
                {
                  name: "lessons",
                  type: "array",
                  label: "Leçons",
                  labels: { singular: "Leçon", plural: "Leçons" },
                  admin: {
                    initCollapsed: true,
                    components: { RowLabel: "@/components/admin/RowTitle#RowTitle" },
                  },
                  fields: [
                    { name: "title", type: "text", label: "Titre", required: true },
                    {
                      type: "row",
                      fields: [
                        { name: "duration", type: "text", label: "Durée", admin: { description: "Ex. 14 min" } },
                        {
                          name: "freePreview",
                          type: "checkbox",
                          label: "Extrait gratuit",
                          defaultValue: false,
                          admin: { description: "Affiche la mention « Extrait gratuit » dans le programme public." },
                        },
                      ],
                    },
                    {
                      name: "videoUrl",
                      type: "text",
                      label: "Lien de la vidéo",
                      admin: {
                        description:
                          "Collez le lien Vimeo, YouTube (vidéo « non répertoriée ») ou d'un fichier .mp4. Le lien n'est montré qu'aux élèves inscrites. Pour protéger vos vidéos, préférez Vimeo avec l'option « Masquer de Vimeo » et la restriction au domaine du site : un lien YouTube non répertorié peut être partagé par n'importe quelle élève.",
                      },
                      // Never exposed through the public API: pages read it server side after checking enrollment.
                      access: { read: isOwnerField },
                      // A link pasted without https:// would give the student an empty player. A path
                      // on this site ("/videos/…") is refused: such a file is public, paid or not.
                      validate: (value: unknown) =>
                        !value ||
                        /^https:\/\/\S+$/.test(String(value).trim()) ||
                        "Le lien doit commencer par https:// (copiez-le depuis la barre d'adresse de la vidéo).",
                    },
                    {
                      name: "notes",
                      type: "textarea",
                      label: "Notes de la leçon",
                      admin: { description: "Texte affiché sous la vidéo, pour les élèves inscrites uniquement." },
                      // Paid content, like the video: the public API must not hand it out.
                      access: { read: isOwnerField },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
