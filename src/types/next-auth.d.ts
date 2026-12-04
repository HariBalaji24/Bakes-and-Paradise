import type { DefaultSession } from "next-auth";

type Role = "admin" | "customer";

declare module "next-auth" {
  interface User {
    role?: Role;
  }
  interface Session {
    user: { id: string; role?: Role } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: Role;
    /** Epoch ms after which an admin session is no longer accepted. */
    adminUntil?: number;
  }
}
