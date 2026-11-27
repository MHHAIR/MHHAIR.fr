import { NextResponse, type NextRequest } from "next/server";
import { auth0Configured, getAuth0, loginUrl, LOGOUT_PATH } from "./lib/auth0";

const PRIVATE_PREFIXES = ["/espace-eleve", "/compte"];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!auth0Configured()) {
    if (pathname.startsWith("/api/auth/")) {
      return NextResponse.json({ error: "La connexion n'est pas configurée (variables AUTH0_*)." }, { status: 503 });
    }
    return NextResponse.next();
  }

  const auth0 = getAuth0();
  const response = await auth0.middleware(request);
  if (pathname.startsWith("/api/auth/")) return response;

  // Payload's own login and logout screens are replaced by Auth0.
  if (pathname === "/admin/logout") {
    return NextResponse.redirect(new URL(LOGOUT_PATH, request.url));
  }

  const needsSession =
    pathname === "/admin/login" || PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (needsSession) {
    const session = await auth0.getSession(request);
    if (!session) {
      const returnTo = pathname === "/admin/login" ? "/admin" : pathname + search;
      return NextResponse.redirect(new URL(loginUrl(returnTo), request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|videos/|favicon.ico|sitemap.xml|robots.txt).*)"],
};
