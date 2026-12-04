import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { adminAuthDisabled, isAdmin } from "@/auth.config";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await auth();
  if (!isAdmin(session) && !adminAuthDisabled) redirect("/admin/login");
  return (
    <div className="min-h-dvh bg-cream-deep/50 lg:grid lg:grid-cols-[232px_1fr]">
      <AdminNav email={session?.user?.email ?? "Dev mode, no login"} />
      <main className="min-w-0 px-4 pt-20 pb-16 sm:px-8 lg:pt-10">{children}</main>
    </div>
  );
}
