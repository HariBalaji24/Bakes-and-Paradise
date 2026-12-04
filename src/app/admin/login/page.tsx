import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage(props: PageProps<"/admin/login">) {
  const { next } = await props.searchParams;
  return (
    <main className="grid min-h-dvh place-items-center bg-cream-deep px-5">
      <div className="w-full max-w-sm rounded-3xl bg-card p-8 shadow-[var(--shadow-lift)]">
        <Image src="/brand/logo.png" alt={site.name} width={960} height={411} priority className="mx-auto h-auto w-56" />
        <h1 className="mt-4 text-center text-lg font-normal text-muted-foreground">Sign in to the kitchen</h1>
        <LoginForm next={typeof next === "string" ? next : "/admin"} />
      </div>
    </main>
  );
}
