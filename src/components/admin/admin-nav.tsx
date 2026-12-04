"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CakeSlice, Clapperboard, ClipboardList, LayoutDashboard, LogOut, Megaphone, Menu, Settings, Sparkles, TicketPercent, X } from "lucide-react";
import { logoutAction } from "@/app/admin/login/actions";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: CakeSlice },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { href: "/admin/promo", label: "Promo studio", icon: Clapperboard },
  { href: "/admin/custom-requests", label: "Custom requests", icon: Sparkles },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const links = (
    <ul className="space-y-1">
      {NAV.map((n) => (
        <li key={n.href}>
          <Link
            href={n.href}
            onClick={() => setOpen(false)}
            aria-current={isActive(n.href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors",
              isActive(n.href) ? "bg-cocoa text-cream" : "hover:bg-cocoa/6",
            )}
          >
            <n.icon className="size-[18px]" strokeWidth={1.7} />
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  const footer = (
    <div className="border-t border-border pt-4">
      <p className="truncate px-3 text-sm text-muted-foreground">{email}</p>
      <form action={logoutAction}>
        <button type="submit" className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] hover:bg-cocoa/6">
          <LogOut className="size-[18px]" strokeWidth={1.7} /> Sign out
        </button>
      </form>
      <Link href="/" className="mt-1 block px-3 py-2 text-sm text-muted-foreground hover:text-cocoa" target="_blank">
        View shop ↗
      </Link>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-cream/95 px-4 backdrop-blur lg:hidden">
        <span className="flex items-center gap-2">
          <Image src="/brand/logo-compact.png" alt={site.name} width={730} height={224} className="h-8 w-auto" />
          <span className="text-sm font-semibold text-muted-foreground">Admin</span>
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="grid size-10 place-items-center rounded-full hover:bg-cocoa/6"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-0 top-14 z-40 flex max-h-[calc(100dvh-3.5rem)] flex-col gap-4 overflow-y-auto border-b border-border bg-cream p-4 lg:hidden">
          {links}
          {footer}
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between border-r border-border bg-sidebar p-4 lg:flex">
        <div>
          <Image src="/brand/logo-compact.png" alt={site.name} width={730} height={224} className="mx-2 mt-2 mb-6 h-auto w-45" />
          <nav aria-label="Admin">{links}</nav>
        </div>
        {footer}
      </aside>
    </>
  );
}
