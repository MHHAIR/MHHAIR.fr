import { NextRequest } from "next/server";
import type { AuthStrategy, CollectionConfig, Payload } from "payload";
import { isOwner, isOwnerField, ownerOrSelf } from "../access";
import { auth0Configured, baseUrl, getAuth0 } from "../lib/auth0";

type Auth0Profile = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  nickname?: string;
};

function ownerEmails() {
  return (process.env.OWNER_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Auth0 holds the identity, Payload holds the role.
 * The account is created on first login; an email listed in OWNER_EMAILS becomes owner,
 * but only when Auth0 confirms the address is verified.
 */
async function findOrCreateUser(payload: Payload, profile: Auth0Profile) {
  const email = profile.email?.toLowerCase();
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
    group: "Académie",
    description: "Les comptes sont créés à la première connexion. Le mot de passe est géré par Auth0.",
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
    delete: isOwner,
  },
  fields: [
    {
      name: "email",
      type: "email",
      label: "Email",
      required: true,
      unique: true,
      access: { update: isOwnerField },
    },
    { name: "name", type: "text", label: "Nom complet" },
    {
      name: "role",
      type: "select",
      label: "Rôle",
      required: true,
      defaultValue: "eleve",
      options: [
        { label: "Owner (gère le site)", value: "owner" },
        { label: "Élève", value: "eleve" },
      ],
      access: { create: isOwnerField, update: isOwnerField },
    },
    {
      name: "auth0Sub",
      type: "text",
      label: "Identifiant Auth0",
      unique: true,
      index: true,
      admin: { readOnly: true, position: "sidebar" },
      access: { update: () => false },
    },
  ],
};
