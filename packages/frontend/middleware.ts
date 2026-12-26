import { NextResponse, type NextRequest } from "next/server";
import { isGuestOnlyPath, isProtectedPath } from "@/app/lib/auth";

const SESSION_COOKIE = "cellulite_session";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isProtectedPath(pathname) && !request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(url);
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }

  const response = NextResponse.next();
  if (isProtectedPath(pathname) || isGuestOnlyPath(pathname)) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
  }
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*", "/checkout/:path*", "/payment/:path*", "/transactions/:path*",
    "/wallet/:path*", "/profile/:path*", "/settings/:path*", "/notifications/:path*",
    "/login", "/signup", "/forgot-password",
  ],
};
