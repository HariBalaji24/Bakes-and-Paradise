import type { NextAuthConfig, Session } from "next-auth";

/**
 * TEMPORARY: set ADMIN_AUTH_DISABLED="true" in .env to use /admin without signing in.
 * Only works with `next dev`; production always requires the password.
 */
export const adminAuthDisabled = process.env.ADMIN_AUTH_DISABLED === "true" && process.env.NODE_ENV !== "production";

/** Customers stay signed in for 30 days; an admin session still ends after 12 hours. */
const CUSTOMER_MAX_AGE = 60 * 60 * 24 * 30;
const ADMIN_MAX_AGE_MS = 1000 * 60 * 60 * 12;

/** Only the admin password login grants this. Signing in with Google never does. */
export const isAdmin = (session: Session | null) => session?.user?.role === "admin";

export const isAdminArea = (pathname: string) =>
  (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) || pathname.startsWith("/api/admin");

// Lightweight config shared with src/proxy.ts (no database or bcrypt imports).
export const authConfig = {
  pages: { signIn: "/admin/login", error: "/login" },
  session: { strategy: "jwt", maxAge: CUSTOMER_MAX_AGE },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      if (!isAdminArea(request.nextUrl.pathname) || adminAuthDisabled) return true;
      return isAdmin(auth);
    },
    signIn({ account, profile }) {
      // Google accounts must have a verified email: it is how orders are matched to a customer.
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.role = user.role;
        token.adminUntil = user.role === "admin" ? Date.now() + ADMIN_MAX_AGE_MS : undefined;
      }
      // Admin sessions keep their 12-hour limit even though the cookie lives longer.
      if (token.role === "admin" && (!token.adminUntil || Date.now() > token.adminUntil)) return null;
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
