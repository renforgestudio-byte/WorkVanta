import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/env";

const PROTECTED_PREFIX = "/app";
const AUTH_PATHS = ["/login", "/signup", "/auth/callback"];

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const pathname = url.pathname;

  // Refresh Supabase session cookies for SSR
  const response = await updateSession(request);

  if (!isSupabaseConfigured()) {
    if (pathname.startsWith(PROTECTED_PREFIX)) {
      const setupUrl = url.clone();
      setupUrl.pathname = "/setup-required";
      return NextResponse.redirect(setupUrl);
    }
    return response;
  }

  if (pathname.startsWith(PROTECTED_PREFIX)) {
    const accessToken = request.cookies
      .getAll()
      .find((c) => c.name.includes("auth-token"));
    if (!accessToken) {
      const loginUrl = url.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (AUTH_PATHS.includes(pathname)) {
    const accessToken = request.cookies
      .getAll()
      .find((c) => c.name.includes("auth-token"));
    if (accessToken && pathname !== "/auth/callback") {
      const appUrl = url.clone();
      appUrl.pathname = "/app";
      return NextResponse.redirect(appUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
