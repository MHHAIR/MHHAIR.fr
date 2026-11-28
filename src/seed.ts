/**
 * Starting content: catalogue, home page sections, site settings.
 * Run once with `npm run seed`. It refuses to run again when formations already exist,
 * so it can never overwrite what the owner edited in the admin.
 */
import path from "path";
import { fileURLToPath } from "url";
import { getPayload } from "payload";
import config from "./payload.config";

const images = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public/images");

const payload = await getPayload({ config });

const existing = await payload.count({ collection: "courses" });
if (existing.totalDocs > 0) {
  payload.logger.info("Des formations existent déjà : le contenu de départ n'est pas rechargé.");
  process.exit(0);
}

async function upload(file: string, alt: string) {
  const doc = await payload.create({
    collection: "media",
    data: { alt },
    filePath: path.join(images, file),
  });
  return doc.id;
}

const text = (items: string[]) => items.map((item) => ({ text: item }));
const modules = (items: { title: string; lessons: string[] }[]) =>
  items.map((module) => ({ title: module.title, lessons: module.lessons.map((title) => ({ title })) }));

payload.logger.info("Images…");
const media = {
  tresses: await upload("tresses.jpg", "Couverture de la formation Tresses et Vanilles"),
  business: await upload("business.jpg", "Couverture de la formation Lancer son activité"),
  heroMain: await upload("About.jpg", "Deux modèles coiffées de tresses collées et de box braids, sur fond terracotta"),
  heroSecond: await upload("TestiImage.jpg", "Portrait d'une modèle avec des box braids, sur fond noir"),
  geste: await upload("galerie/photo15.jpg", "La coiffeuse applique un spray de finition sur les tresses de quatre modèles"),
  pack: await upload("galerie/photo2.jpg", "Quatre modèles en jean, coiffées de tresses et de vanilles"),
};

const gallery: number[] = [];
const galleryFiles: [string, string][] = [
  ["galerie/photo1.jpg", "Deux modèles de profil, tresses collées et twists"],
  ["galerie/photo10.jpg", "Trois modèles coiffées de box braids, sur fond noir"],
  ["galerie/photo3.jpg", "Trois modèles en jean, tresses collées"],
  ["galerie/photo16.jpg", "Modèle en robe blanche avec de longues tresses"],
  ["galerie/photo5.jpg", "Trois modèles assises, tresses et vanilles"],
  ["galerie/photo17.jpg", "Modèle de profil, tresses collées vers l'arrière"],
  ["galerie/photo20.jpg", "Groupe de modèles en noir, coiffures tressées"],
  ["galerie/photo18.jpg", "Modèle debout en robe blanche, box braids longues"],
  ["Intro1.jpg", "Cinq modèles en blanc, coiffures tressées variées"],
  ["galerie/photo13.jpg", "Modèle debout, longues box braids, sur fond noir"],
];
for (const [file, alt] of galleryFiles) gallery.push(await upload(file, alt));

payload.logger.info("Formations…");
const tresses = await payload.create({
  collection: "courses",
  data: {
    title: "Tresses & Vanilles : de débutante à pro",
    slug: "tresses-vanilles",
    published: true,
    order: 1,
    tag: "Technique",
    price: 299,
    oldPrice: 349,
    short:
      "Maîtrisez box braids, knotless et vanilles étape par étape, avec les gestes pros et les finitions salon.",
    description:
      "Une formation complète en français sur les tresses et les vanilles. Filmée en gros plan, geste par geste, sur cheveux crépus et frisés réels.\n\nVous apprenez les bases du partitionnement, la tension juste (sans douleur ni casse), les poses rapides et les finitions qui font la différence entre un résultat maison et un résultat salon.",
    image: media.tresses,
    duration: "12 h de vidéo",
    level: "Débutante à confirmée",
    outcomes: text([
      "Réaliser des box braids et des knotless braids propres et durables",
      "Poser des vanilles (twists) et leurs variantes",
      "Partitionner vite et proprement, gérer les rajouts",
      "Protéger le cheveu : tension, edges, entretien",
      "Facturer vos prestations au juste prix",
    ]),
    bonus: text([
      "Fiches mémo PDF (quantités de mèches, temps de pose)",
      "Checklist entretien à remettre à la cliente",
      "Accès au groupe privé d'entraide",
    ]),
    modules: modules([
      { title: "Module 1 · Fondations du cheveu afro", lessons: ["Comprendre le cheveu crépu et frisé", "Outils et produits essentiels", "Préparation et démêlage sans casse", "Partitionnement : la base de tout"] },
      { title: "Module 2 · Box braids classiques", lessons: ["Le geste de base en gros plan", "Rajouts : quantité et qualité", "Tension juste : zéro douleur", "Finitions à l'eau chaude et scellement"] },
      { title: "Module 3 · Knotless braids", lessons: ["La technique knotless pas à pas", "Départs nets et naturels", "Les tailles : small, medium, jumbo", "Gagner en vitesse sans perdre en qualité"] },
      { title: "Module 4 · Vanilles et twists", lessons: ["Vanilles simples et vanilles collées", "Twists avec rajouts", "Styles dérivés : réussir son twist-out", "Entretien et durée de vie"] },
      { title: "Module 5 · Finitions et clientèle", lessons: ["Baby hairs et edges stylisés", "Défaire sans casser", "Grille tarifaire de vos prestations", "Photos et mise en avant de votre travail"] },
    ]),
  },
});

const business = await payload.create({
  collection: "courses",
  data: {
    title: "Coiffure afro : lancer son activité",
    slug: "business-salon",
    published: true,
    order: 2,
    tag: "Business",
    price: 249,
    oldPrice: 329,
    short: "Du statut juridique à l'agenda complet : le plan d'action concret pour vivre de la coiffure afro.",
    description:
      "Coiffer est un talent, vivre de la coiffure est un métier. Cette formation vous donne le plan d'action complet : choisir son statut (micro-entreprise ou SASU), calculer ses vrais tarifs, remplir son agenda grâce à Instagram, et fidéliser une clientèle qui revient et recommande.\n\nElle traite les spécificités du marché afro-caribéen : prestations longues, tarifs justes, positionnement premium.",
    image: media.business,
    duration: "8 h de vidéo",
    level: "Tous niveaux",
    outcomes: text([
      "Choisir le bon statut juridique et démarrer légalement",
      "Fixer des tarifs rentables",
      "Créer un Instagram qui remplit votre agenda",
      "Gérer les rendez-vous manqués, les acomptes et les annulations",
      "Construire une marque premium et fidéliser",
    ]),
    bonus: text([
      "Modèle de carte tarifaire (Excel)",
      "Scripts de réponse aux demandes de prix",
      "Modèle de politique d'acompte et d'annulation",
    ]),
    modules: modules([
      { title: "Module 1 · Se lancer légalement", lessons: ["Micro-entreprise ou SASU : le vrai comparatif", "Immatriculation pas à pas (INPI)", "Assurances, local, réglementation de la coiffure", "Comptabilité simple pour coiffeuse"] },
      { title: "Module 2 · Tarifs et rentabilité", lessons: ["Calculer son taux horaire réel", "Construire sa carte de prestations", "Acomptes et politique d'annulation", "Augmenter ses prix sans perdre ses clientes"] },
      { title: "Module 3 · Instagram et visibilité", lessons: ["Photos et vidéos qui convertissent", "Reels de tresses : le format qui marche", "Google Business : être trouvée localement", "Bouche-à-oreille et parrainage"] },
      { title: "Module 4 · Expérience cliente premium", lessons: ["L'accueil qui fait revenir", "Gérer les prestations longues (6 à 8 h)", "Fidélisation et abonnements entretien", "Avis clientes et réputation"] },
      { title: "Module 5 · Développer le salon", lessons: ["Passer du domicile au salon", "Recruter une première coiffeuse", "Vendre des produits en complément", "Vision à 3 ans : marque, formation, équipe"] },
    ]),
  },
});

const pack = await payload.create({
  collection: "courses",
  data: {
    title: "Pack Pro : Technique + Business",
    slug: "pack-complet",
    published: true,
    order: 3,
    tag: "Pack",
    price: 349,
    oldPrice: 548,
    short: "Les deux formations réunies : le savoir-faire et le métier, pour moins cher qu'à l'unité.",
    image: media.pack,
    duration: "20 h de vidéo",
    level: "Tous niveaux",
    isBundle: true,
    includes: [tresses.id, business.id],
    bonus: text(["Tous les bonus des deux formations", "Accès au groupe privé d'entraide"]),
  },
});

payload.logger.info("Réglages et page d'accueil…");
await payload.updateGlobal({
  slug: "site-config",
  data: {
    brand: { name: "MHHair", slogan: "L'académie en ligne de la coiffure afro-caribéenne. Apprenez le geste, maîtrisez le métier." },
    seo: {
      title: "MHHair, l'académie de la coiffure afro-caribéenne",
      description:
        "Formations vidéo en français : tresses, vanilles et lancement de votre activité. Filmées geste par geste sur cheveux texturés.",
    },
    contact: { email: "contact@mhhair.fr" },
    legal: { company: "MHHair", form: "SASU", vat: "TVA non applicable, art. 293 B du CGI" },
  },
});

await payload.updateGlobal({ slug: "theme", data: { preset: "signature", radius: "doux" } });

await payload.updateGlobal({
  slug: "home",
  data: {
    layout: [
      {
        blockType: "hero",
        eyebrow: "Académie en ligne · Coiffure afro-caribéenne",
        title: "Coiffez comme une pro. Vivez-en vraiment.",
        lead: "Des formations vidéo en français, filmées geste par geste sur cheveux texturés réels. Tresses, vanilles, et tout ce qu'il faut pour remplir votre agenda.",
        image: media.heroMain,
        imageSecondary: media.heroSecond,
        primaryLabel: "Voir les formations",
        primaryHref: "/formations",
        secondaryLabel: "Découvrir le Pack Pro",
        secondaryHref: "/#pack",
        stats: [
          { value: "20 h", label: "de vidéo" },
          { value: "40", label: "leçons pas à pas" },
          { value: "À vie", label: "accès illimité" },
        ],
      },
      {
        blockType: "formations",
        title: "Deux parcours qui se complètent",
        subtitle: "Le savoir-faire technique d'un côté, le métier de l'autre. Prenez l'un, l'autre, ou les deux.",
      },
      {
        blockType: "pack",
        eyebrow: "L'offre complète",
        course: pack.id,
        image: media.pack,
        points: text([
          "La formation Tresses & Vanilles en entier",
          "La formation Lancer son activité en entier",
          "Tous les bonus : fiches PDF, modèles, checklists",
          "Accès à vie et mises à jour comprises",
        ]),
      },
      {
        blockType: "valeurs",
        title: "Pourquoi apprendre ici",
        subtitle: "Parce que le cheveu afro-caribéen mérite mieux que des tutos approximatifs.",
        image: media.geste,
        items: [
          {
            title: "Le détail qui change tout",
            text: "Chaque geste est filmé en gros plan : tension, partitionnement, scellement. Vous voyez exactement ce que fait la main.",
          },
          {
            title: "Pensé pour nos cheveux",
            text: "Crépus, frisés, bouclés : les techniques sont enseignées sur cheveux texturés réels, avec les produits et les rajouts adaptés.",
          },
          {
            title: "Un vrai métier, pas un passe-temps",
            text: "Au-delà du geste : tarifs justes, acomptes, fidélisation, Instagram. L'objectif est que vous puissiez vivre de votre talent.",
          },
        ],
      },
      {
        blockType: "galerie",
        title: "Le résultat, en vrai",
        subtitle: "Des coiffures réalisées avec les techniques enseignées dans les formations.",
        images: gallery,
      },
      {
        blockType: "video",
        title: "L'académie en une minute",
        text: "Un aperçu de l'ambiance, des modèles et du niveau de finition que vous allez apprendre à atteindre.",
        videoUrl: "/videos/presentation.mp4",
        poster: gallery[1],
      },
      {
        blockType: "faq",
        title: "Questions fréquentes",
        subtitle: "Ce qu'il faut savoir avant de vous lancer.",
        items: [
          {
            question: "Faut-il déjà savoir coiffer pour suivre la formation tresses ?",
            answer:
              "Non. Le premier module part de zéro : outils, préparation du cheveu, partitionnement. Les débutantes sont les bienvenues, et les coiffeuses confirmées y trouvent les techniques knotless avancées et les astuces de vitesse.",
          },
          {
            question: "Comment j'accède aux vidéos après l'achat ?",
            answer:
              "Dès que le paiement est confirmé, la formation s'ouvre dans votre espace élève, accessible sur mobile, tablette et ordinateur avec votre compte. L'accès est à vie, mises à jour comprises.",
          },
          {
            question: "Le paiement est-il sécurisé ?",
            answer:
              "Oui. Le paiement se fait par carte via Stripe. Nous n'avons jamais accès à votre numéro de carte.",
          },
          {
            question: "La formation business convient-elle si je coiffe à domicile ?",
            answer:
              "Oui, c'est même le point de départ : statut juridique, tarifs, premières clientes, puis le passage progressif vers un salon si vous le souhaitez.",
          },
          {
            question: "Et si la formation ne me convient pas ?",
            answer:
              "Vous êtes remboursée intégralement dans les 14 jours suivant l'achat tant que vous n'avez pas commencé le deuxième chapitre. La demande se fait en un clic depuis « Mon compte ».",
          },
          {
            question: "Ces formations donnent-elles droit au CPF ou à un diplôme d'État ?",
            answer:
              "Non. Ce sont des formations de perfectionnement privées, ouvertes à toutes, sans prérequis. Elles ne remplacent pas le BP Coiffure, obligatoire pour ouvrir un salon de coiffure en France, et ne sont pas éligibles au CPF.",
          },
        ],
      },
      {
        blockType: "cta",
        title: "Prête à passer au niveau supérieur ?",
        text: "Commencez aujourd'hui, avancez à votre rythme, gardez l'accès à vie.",
        label: "Choisir ma formation",
        href: "/formations",
      },
    ],
  },
});

payload.logger.info("Contenu de départ chargé.");
process.exit(0);
