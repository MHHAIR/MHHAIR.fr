import { NextRequest } from "next/server";
import { APIError, type AuthStrategy, type CollectionConfig, type Payload } from "payload";
import { isOwner, isOwnerField, nobodyField, ownerOrSelf } from "../access";
import { auth0Configured, baseUrl, getAuth0 } from "../lib/auth0";

type Auth0Profile = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  nickname?: string;
};

/**
 * OWNER_EMAILS is typed by hand in a hosting dashboard: accept commas, semicolons, spaces,
 * line breaks, stray quotes and any letter case. An entry without "@" is ignored, so an
 * empty or broken value can never match an account.
 */
export function parseOwnerEmails(raw: string | undefined) {
  return (raw || "")
    .split(/[,;\s]+/)
    .map((email) => email.replace(/^["'<]+|["'>]+$/g, "").toLowerCase())
    .filter((email) => email.includes("@"));
}

function ownerEmails() {
  return parseOwnerEmails(process.env.OWNER_EMAILS);
}

/**
 * Auth0 holds the identity, Payload holds the role.
 * The account is created on first login; an email listed in OWNER_EMAILS becomes owner,
 * but only when Auth0 confirms the address is verified.
 */
async function findOrCreateUser(payload: Payload, profile: Auth0Profile) {
  const email = profile.email?.trim().toLowerCase();
  const shouldBeOwner = Boolean(email && profile.email_verified && ownerEmails().includes(email));

  const bySub = await payload.find({
    collection: "users",
    where: { auth0Sub: { equals: profile.sub } },
    limit: 1,
    overrideAccess: true,
  });
  let user = bySub.docs[0];

  if (!user && email && profile.email_verified) {
    const byEmail = await payload.find({
      collection: "users",
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    });
    if (byEmail.docs[0]) {
      user = await payload.update({
        collection: "users",
        id: byEmail.docs[0].id,
        data: { auth0Sub: profile.sub },
        overrideAccess: true,
      });
    }
  }

  if (!user) {
    if (!email) return null;
    try {
      user = await payload.create({
        collection: "users",
        data: {
          auth0Sub: profile.sub,
          email,
          name: profile.name && profile.name !== profile.email ? profile.name : profile.nickname || "",
          role: shouldBeOwner ? "owner" : "eleve",
        },
        overrideAccess: true,
      });
    } catch {
      // Two requests of the same first visit can race: the loser reads what the winner created.
      const retry = await payload.find({
        collection: "users",
        where: { auth0Sub: { equals: profile.sub } },
        limit: 1,
        overrideAccess: true,
      });
      user = retry.docs[0];
    }
  }

  if (user && shouldBeOwner && user.role !== "owner") {
    user = await payload.update({
      collection: "users",
      id: user.id,
      data: { role: "owner" },
      overrideAccess: true,
    });
  }

  return user ?? null;
}

const auth0Strategy: AuthStrategy = {
  name: "auth0",
  authenticate: async ({ headers, payload }) => {
    if (!auth0Configured()) return { user: null };
    try {
      const session = await getAuth0().getSession(new NextRequest(baseUrl(), { headers }));
      if (!session?.user?.sub) return { user: null };
      const user = await findOrCreateUser(payload, session.user as Auth0Profile);
      return { user: user ? { ...user, collection: "users", _strategy: "auth0" } : null };
    } catch (error) {
      payload.logger.error({ err: error }, "auth0 strategy");
      return { user: null };
    }
  },
};

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Compte", plural: "Comptes" },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role", "createdAt"],
    listSearchableFields: ["email", "name"],
    group: "Académie",
    description:
      "Les comptes des élèves. Un compte se crée tout seul à la première connexion ; le mot de passe se gère sur la page de connexion, pas ici. Pour ouvrir une formation à une élève, allez dans « Accès élèves ».",
  },
  auth: {
    disableLocalStrategy: true,
    strategies: [auth0Strategy],
  },
  access: {
    admin: ({ req }) => req.user?.role === "owner",
    read: ownerOrSelf,
    create: isOwner,
    update: ownerOrSelf,
    // The owner cannot delete the account she is signed in with: it would be recreated at her
    // next click and, if her email is not in OWNER_EMAILS, she would come back as a student.
    delete: ({ req }) => (req.user?.role === "owner" ? { id: { not_equals: req.user.id } } : false),
  },
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        // Orders and accesses require an account: without this check the database refuses the
        // deletion with a technical error the owner cannot understand.
        const [orders, enrollments] = await Promise.all([
          req.payload.count({ collection: "orders", where: { user: { equals: id } }, req }),
          req.payload.count({ collection: "enrollments", where: { user: { equals: id } }, req }),
        ]);
        if (orders.totalDocs || enrollments.totalDocs) {
          throw new APIError(
            "Ce compte a encore des commandes ou des accès à des formations. Supprimez d'abord ses accès dans « Accès élèves » ; un compte qui a des commandes payées doit être conservé pour votre comptabilité.",
            400,
          );
        }
      },
    ],
  },
  fields: [
    {
      name: "email",
      type: "email",
      label: "Email",
      required: true,
      unique: true,
      admin: {
        description:
          "L'adresse avec laquelle la personne se connecte. Elle ne se modifie plus une fois le compte créé.",
      },
      // The login is matched on this address. Editing it here would not change the Auth0 login
      // and could hand the account (and its courses) to whoever owns the new address.
      access: { update: nobodyField },
      hooks: {
        // Logins are matched in lower case; an address typed by hand with a capital letter
        // would never be found and the student would get a second, empty account.
        beforeValidate: [({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value)],
      },
    },
    {
      name: "name",
      type: "text",
      label: "Nom complet",
      admin: { description: "L'élève peut le modifier depuis sa page « Mon compte »." },
    },
    {
      name: "role",
      type: "select",
      label: "Rôle",
      required: true,
      defaultValue: "eleve",
      options: [
        { label: "Gérante (accès à cette administration)", value: "owner" },
        { label: "Élève", value: "eleve" },
      ],
      admin: {
        description:
          "Attention : « Gérante » donne tous les droits sur le site (formations, ventes, messages). Laissez « Élève » pour toutes les autres personnes. Vous ne pouvez pas changer votre propre rôle.",
      },
      access: {
        create: isOwnerField,
        // Never on her own account: one wrong click would lock the owner out of the admin.
        update: ({ req, id }) => req.user?.role === "owner" && String(id) !== String(req.user.id),
      },
    },
    {
      name: "auth0Sub",
      type: "text",
      label: "Identifiant de connexion",
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "Rempli automatiquement à la première connexion. Vide tant que la personne ne s'est jamais connectée.",
      },
      // Written only by the login code. If it could be set by hand, pasting someone's
      // identifier here would let that person sign in as this account.
      access: { create: nobodyField, update: nobodyField },
    },
  ],
};
