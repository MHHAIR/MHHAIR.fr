import { Auth0Client } from "@auth0/nextjs-auth0/server";

let client: Auth0Client | null = null;

/** The env file still uses the names from My Hugonette (SDK v3); both spellings are accepted. */
function domain() {
  const raw = process.env.AUTH0_DOMAIN || process.env.AUTH0_ISSUER_BASE_URL || "";
  return raw.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

export function baseUrl() {
  // On Vercel the production domain is provided by the platform (host only, no protocol).
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (
    process.env.APP_BASE_URL ||
    process.env.AUTH0_BASE_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    (vercel ? `https://${vercel}` : "http://localhost:3000")
  ).replace(/\/+$/, "");
}

export function auth0Configured() {
  return Boolean(
    domain() && process.env.AUTH0_CLIENT_ID && process.env.AUTH0_CLIENT_SECRET && process.env.AUTH0_SECRET,
  );
}

/** Created on first use so that scripts (seed, type generation) run without Auth0 variables. */
export function getAuth0() {
  if (!client) {
    client = new Auth0Client({
      domain: domain(),
      clientId: process.env.AUTH0_CLIENT_ID,
      clientSecret: process.env.AUTH0_CLIENT_SECRET,
      secret: process.env.AUTH0_SECRET,
      appBaseUrl: baseUrl(),
      // Same paths as My Hugonette, so the Auth0 application needs no new callback URL.
      routes: {
        login: "/api/auth/login",
        logout: "/api/auth/logout",
        callback: "/api/auth/callback",
        backChannelLogout: "/api/auth/backchannel-logout",
      },
    });
  }
  return client;
}

export const LOGIN_PATH = "/api/auth/login";
export const LOGOUT_PATH = "/api/auth/logout";

export function loginUrl(returnTo: string) {
  return `${LOGIN_PATH}?returnTo=${encodeURIComponent(returnTo)}`;
}
