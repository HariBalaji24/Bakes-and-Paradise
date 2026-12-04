"use server";

import { signIn, signOut } from "@/auth";
import { safeNext } from "@/lib/safe-next";

export async function googleSignIn(formData: FormData) {
  await signIn("google", { redirectTo: safeNext(formData.get("next")) });
}

export async function customerSignOut() {
  await signOut({ redirectTo: "/" });
}
