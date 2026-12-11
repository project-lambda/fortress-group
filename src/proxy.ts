import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/server/session";

// Optimistic auth guard for the back office: every /admin route except /admin/login needs a valid fg_admin cookie.
// Server actions and pages re-check the session themselves (requireUser); this only keeps strangers off the shell.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === "/admin/login";
  const user = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (isLogin) {
    if (user) return NextResponse.redirect(new URL("/admin", request.url));
    return NextResponse.next();
  }
  if (!user) {
    const url = new URL("/admin/login", request.url);
    const next = pathname + search;
    if (next !== "/admin") url.searchParams.set("next", next);
    const res = NextResponse.redirect(url);
    if (request.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE); // expired or tampered
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
