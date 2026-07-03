import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

// Route protection for the authenticated app. The login page and static
// assets are public; everything else requires a session cookie.

const PUBLIC_PATHS = ["/login", "/signup", "/invite"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const session = request.cookies.get(SESSION_COOKIE)?.value;

  // Guard protected routes by cookie presence. Middleware runs on the edge and
  // can't reach the database, so it only checks that a session cookie exists —
  // the (app) layout does the real DB validation and redirects to /login if the
  // session is invalid (missing, expired, or the member was deactivated).
  //
  // We deliberately do NOT bounce an authenticated-looking request away from
  // /login here: a stale/invalid cookie would then ping-pong between /login and
  // /home forever (the layout rejects it, middleware re-accepts it). Sending
  // logged-in users from /login to /home is handled by the root page and the
  // auth pages, which validate the session for real.
  if (!session && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
