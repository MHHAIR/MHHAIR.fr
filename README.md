# MHHair

Académie en ligne de coiffure afro-caribéenne : catalogue de formations vidéo, paiement, espace élève et administration.

Construit selon la méthode Magar Développement : Next.js 15 (App Router), TypeScript strict, Tailwind, Payload CMS v3.

## Démarrer

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run seed                 # charge le catalogue et la page d'accueil de départ (une seule fois)
npm run dev                  # http://localhost:3000
```

L'administration est sur `/admin`. Le premier compte owner est celui dont l'email figure dans `OWNER_EMAILS`.

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon, région Europe) |
| `PAYLOAD_SECRET` | Clé de chiffrement de Payload |
| `NEXT_PUBLIC_BASE_URL` | Adresse publique du site |
| `OWNER_EMAILS` | Emails promus owner à la connexion (séparés par des virgules) |
| `AUTH0_*` | Application Auth0. Callback : `/api/auth/callback` |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe (test tant que le site n'est pas en ligne) |
| `STRIPE_WEBHOOK_SECRET` | Signature du webhook `/api/stripe/webhook` |

## Rôles

- **Owner** : accède à `/admin`, gère formations, élèves, commandes, messages, contenu et apparence.
- **Élève** : accède à son espace (`/espace-eleve`) et à son compte (`/compte`).

Auth0 gère l'identité (connexion, mot de passe). Le rôle est stocké dans Payload, collection « Comptes ».

## Parcours d'achat

1. L'élève ajoute une formation au panier et se connecte.
2. `/api/checkout` crée une commande « en attente » et une session Stripe Checkout. Les prix viennent de la base, jamais du navigateur.
3. Au paiement, le webhook Stripe (et la page de confirmation, en secours) passe la commande à « payée » et ouvre les accès.
4. Un remboursement complet dans Stripe ferme les accès ouverts par la commande.

Webhook en local : `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Où modifier quoi

| Besoin | Endroit |
| --- | --- |
| Textes, photos et ordre des sections de l'accueil | Admin → Page d'accueil |
| Formations, prix, programme, liens vidéo | Admin → Formations |
| Coordonnées, réseaux, infos légales, SEO | Admin → Réglages du site |
| Thème (3 thèmes), couleur d'accent, coins | Admin → Apparence |
| Offrir un accès à une élève | Admin → Accès élèves → Créer |

Les couleurs ne sont jamais écrites dans les composants : tout passe par les tokens de `src/lib/theme.ts`.

## Avant la mise en ligne

- Remplir les informations légales (SIRET, hébergeur, médiateur) et faire relire les CGV.
- Ajouter les liens vidéo des leçons.
- Passer Stripe en clés live et déclarer le webhook de production.
- Ajouter l'adresse de production dans les callbacks Auth0.
- Brancher un stockage d'images persistant (les images de l'admin sont écrites dans `media/`, ce qui ne tient pas sur un hébergement sans disque).
- Créer les migrations Payload (`npm run payload migrate:create`) : en développement le schéma est poussé automatiquement, pas en production.

## Déploiement sur Clever Cloud

Application de type Node.js, zone Paris, instance XS au minimum (1 Go), avec une instance de build dédiée (S ou M) : la compilation de Next et Payload demande plus de mémoire que le site lui-même.

Lier les add-ons PostgreSQL et Cellar à l'application : Clever Cloud fournit alors `POSTGRESQL_ADDON_URI` et `CELLAR_ADDON_*`, que le site lit directement.

Variables à ajouter sur l'application :

| Variable | Valeur |
| --- | --- |
| `CC_NODE_DEV_DEPENDENCIES` | `install` (Tailwind et TypeScript servent à la compilation) |
| `CC_POST_BUILD_HOOK` | `npm run build` |
| `PORT` | `8080` |
| `NODE_ENV` | `production` |
| `APP_BASE_URL` et `NEXT_PUBLIC_BASE_URL` | Adresse publique, ex. `https://mhhair.fr` |
| `CELLAR_BUCKET` | `mhhaircellar` |
| `PAYLOAD_SECRET`, `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET` | Mêmes valeurs que sur l'hébergement actuel |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Le secret du webhook change avec l'adresse du site |
| `RESEND_API_KEY`, `EMAIL_FROM`, `ALERT_EMAILS`, `OWNER_EMAILS` | Selon les besoins |

Après le premier déploiement : ajouter la nouvelle adresse dans les URLs autorisées de l'application Auth0 (callback `/api/auth/callback`, logout, origine web) et créer le webhook Stripe sur `/api/stripe/webhook`.

`_legacy/` contient l'ancien site statique, gardé pour référence.
