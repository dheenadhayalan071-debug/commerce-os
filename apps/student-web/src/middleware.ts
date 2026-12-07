import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Two jobs, in this order:
 *
 * 1. Refresh the Supabase session cookie on every request (the SSR contract —
 *    without this, sessions expire silently while the tab is open).
 * 2. Gate the authenticated shell before it renders. Previously the redirect ran in
 *    a client effect, so unauthenticated visitors got the full app chrome and a
 *    flash of empty state. Now they are sent to the landing page by the server.
 *
 * Preview mode is allowed through by an explicit cookie set by the "Preview the
 * workspace" button. It grants the shell only — every row still comes from Supabase
 * under RLS, so a forged preview cookie exposes no data.
 */

const PROTECTED = [
  "/dashboard",
  "/learn",
  "/practice",
  "/tests",
  "/planner",
  "/roadmap",
  "/analytics",
  "/resources",
  "/settings",
  "/tutor",
];

const PREVIEW_COOKIE = "artha_preview";

const isProtected = (pathname: string) =>
  PROTECTED.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/** No Supabase auth cookie at all means there is nothing to refresh or verify. */
const hasAuthCookie = (request: NextRequest) =>
  request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let response = NextResponse.next({ request });

  // A protected route with no auth cookie and no preview flag never needs a
  // network round trip — redirect immediately.
  if (isProtected(pathname) && !hasAuthCookie(request) && request.cookies.get(PREVIEW_COOKIE)?.value !== "1") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (!hasAuthCookie(request)) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hzyotjmjgnwvtkkzhycq.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // getUser() validates the JWT with Supabase Auth; getSession() only decodes it,
  // so it must not be trusted for an access decision.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected(pathname) && request.cookies.get(PREVIEW_COOKIE)?.value !== "1") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Everything except Next internals, the public API (guarded per route),
     * the OAuth callback, and static files.
     */
    "/((?!_next/static|_next/image|api/|auth/callback|favicon.ico|icon.svg|opengraph-image|robots.txt|sitemap.xml|manifest.json).*)",
  ],
};
