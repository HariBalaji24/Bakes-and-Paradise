import { describe, expect, it, vi } from "vitest";
import type { JWT } from "@auth/core/jwt";
import type { Session, User } from "next-auth";
import { authConfig, isAdmin, isAdminArea } from "@/auth.config";
import { safeNext } from "@/lib/safe-next";

// The shared callbacks are plain functions; call them the way Auth.js does.
const jwt = (token: JWT, user?: Partial<User>) =>
  authConfig.callbacks.jwt({ token, user: user as User } as Parameters<typeof authConfig.callbacks.jwt>[0]);
const signIn = (provider: string, profile?: Record<string, unknown>) =>
  authConfig.callbacks.signIn({ account: { provider }, profile } as unknown as Parameters<typeof authConfig.callbacks.signIn>[0]);
const session = (role?: "admin" | "customer") => ({ user: { id: "x", role }, expires: "" }) as Session;

describe("customer vs admin sessions", () => {
  it("never treats a Google customer as an admin", () => {
    const token = jwt({}, { id: "c1", role: "customer" }) as JWT;
    expect(token.role).toBe("customer");
    expect(isAdmin(session(token.role))).toBe(false);
    expect(isAdmin(session(undefined))).toBe(false); // sessions from before roles existed
    expect(isAdmin(session("admin"))).toBe(true);
  });

  it("guards the admin pages and API, but not the shop", () => {
    expect(isAdminArea("/admin/orders")).toBe(true);
    expect(isAdminArea("/api/admin/products")).toBe(true);
    expect(isAdminArea("/admin/login")).toBe(false);
    expect(isAdminArea("/account")).toBe(false);
  });

  it("ends an admin session after 12 hours, but not a customer's", () => {
    vi.useFakeTimers();
    const admin = jwt({}, { id: "a1", role: "admin" }) as JWT;
    const customer = jwt({}, { id: "c1", role: "customer" }) as JWT;
    vi.advanceTimersByTime(1000 * 60 * 60 * 13);
    expect(jwt({ ...admin })).toBeNull();
    expect(jwt({ ...customer })).not.toBeNull();
    vi.useRealTimers();
  });

  it("rejects Google accounts without a verified email", () => {
    expect(signIn("google", { email_verified: true })).toBe(true);
    expect(signIn("google", { email_verified: false })).toBe(false);
    expect(signIn("google", {})).toBe(false);
    expect(signIn("credentials")).toBe(true);
  });
});

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("/menu?category=brownies")).toBe("/menu?category=brownies");
  });
  it("refuses other sites, the admin area and the API", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "/admin", "/api/orders", "", undefined, 42]) {
      expect(safeNext(bad)).toBe("/account");
    }
  });
});
