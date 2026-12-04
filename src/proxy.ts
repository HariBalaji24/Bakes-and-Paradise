import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { adminAuthDisabled, authConfig, isAdmin, isAdminArea } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Protects /admin pages and /api/admin routes, and tags every request with an ID.
export const proxy = auth((req) => {
  const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
  const { pathname } = req.nextUrl;
  // Customers who signed in with Google are not admins: they get the same answer as guests.
  if (isAdminArea(pathname) && !isAdmin(req.auth) && !adminAuthDisabled) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in", requestId } },
        { status: 401, headers: { "x-request-id": requestId } },
      );
    }
    const url = new URL("/admin/login", req.nextUrl);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const headers = new Headers(req.headers);
  headers.set("x-request-id", requestId);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("x-request-id", requestId);
  return res;
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|uploads/|.*\\.(?:png|jpg|jpeg|webp|avif|svg|mp4|ico)$).*)"],
};
