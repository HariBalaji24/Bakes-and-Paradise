"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export async function loginAction(_prev: string | null, form: FormData): Promise<string | null> {
  const next = String(form.get("next") ?? "/admin");
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      // Only allow redirects inside the admin area.
      redirectTo: next.startsWith("/admin") ? next : "/admin",
    });
    return null;
  } catch (e) {
    if (e instanceof AuthError) {
      if ("code" in e && e.code === "rate_limited") return "Too many attempts. Wait 15 minutes and try again.";
      return "That email and password don't match.";
    }
    throw e; // includes the redirect thrown on success
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/admin/login" });
}
