import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/env";

const PROTECTED_PREFIX = "/app";
// Auth pages an already-authenticated user should be bounced away from. The
// callback must stay reachable while authenticated (it finalizes the session).
const AUTH_PATHS = ["/login", "/signup"];

/**
 * Cheap, edge-safe check for an active Supabase auth cookie. This is a coarse
 * gate only — real session validation (getUser) happens in the server layout /
 * route guards. We never make authorization decisions here beyond "looks signed
 * in vs not".
 */
function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const pathname = url.pathname;

  // Refresh Supabase session cookies for SSR.
  const response = await updateSession(request);

  if (!isSupabaseConfigured()) {
    if (pathname.startsWith(PROTECTED_PREFIX)) {
      const setupUrl = url.clone();
      setupUrl.pathname = "/setup-required";
      return NextResponse.redirect(setupUrl);
    }
    return response;
  }

  const authed = hasAuthCookie(request);

  // Authenticated user hitting the public homepage → into the app, which
  // self-resolves to dashboard / onboarding / admin via requireWorkspaceContext.
  if (pathname === "/" && authed) {
    const appUrl = url.clone();
    appUrl.pathname = "/app";
    appUrl.search = "";
    return NextResponse.redirect(appUrl);
  }

  // Protected area without a session → login, preserving the intended path.
  if (pathname.startsWith(PROTECTED_PREFIX) && !authed) {
    const loginUrl = url.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Already-authenticated user on a pure auth page → into the app.
  if (AUTH_PATHS.includes(pathname) && authed) {
    const appUrl = url.clone();
    appUrl.pathname = "/app";
    appUrl.search = "";
    return NextResponse.redirect(appUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
