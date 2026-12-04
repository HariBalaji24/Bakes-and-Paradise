"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/config/site";
import { cartCount, useCart } from "@/store/cart";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/menu", label: "Menu" },
  { href: "/custom-cake", label: "Custom cake" },
  { href: "/track", label: "Track order" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ offset = 0 }: { offset?: number }) {
  const pathname = usePathname();
  const [scrollY, setScrollY] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const items = useCart((s) => s.items);
  const setOpen = useCart((s) => s.setOpen);
  const mounted = useMounted();
  const count = mounted ? cartCount(items) : 0;

  useEffect(() => {
    // Only the first ~64px matter (bar offset and the "scrolled" shadow); clamping means React
    // skips the re-render on every scroll event after that.
    const onScroll = () => setScrollY(Math.min(window.scrollY, 64));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const scrolled = scrollY > 24;

  return (
    <header className="fixed inset-x-0 z-40" style={{ top: Math.max(0, offset - scrollY) }}>
      <div className={cn("relative bg-cream transition-shadow duration-500", scrolled && "shadow-[0_10px_24px_-18px_rgb(59_36_24/0.5)]")}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:h-[72px] sm:px-8">
          <Link href="/" className="shrink-0 rounded-lg focus-visible:outline-offset-4">
            <Image
              src="/brand/logo-compact.png"
              alt={site.name}
              width={730}
              height={224}
              priority
              className="h-11 w-auto sm:h-[52px]"
            />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => {
              const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-2 text-[15px] transition-colors duration-200 hover:bg-blush hover:text-cocoa focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-ink",
                    active ? "bg-blush/70 font-semibold text-cocoa" : "text-cocoa-soft",
                  )}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            {/* Goes to the account page; signed-out visitors are sent on to sign in. */}
            <Link
              href="/account"
              aria-label="Your account"
              aria-current={pathname === "/account" ? "page" : undefined}
              className="inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-cocoa/6 aria-[current=page]:bg-blush/70"
            >
              <UserRound className="size-[21px]" strokeWidth={1.7} />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="relative inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-cocoa/6"
              aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
            >
              <ShoppingBag className="size-[21px]" strokeWidth={1.7} />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 24 }}
                    className="tabular absolute top-1 right-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-semibold text-cocoa"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
            <Link
              href="/menu"
              className="hidden h-10 items-center rounded-full bg-cocoa px-5 text-sm font-semibold text-cream transition-colors hover:bg-cocoa-soft sm:inline-flex"
            >
              Order a cake
            </Link>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-full hover:bg-cocoa/6 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X className="size-6" strokeWidth={1.6} /> : <Menu className="size-6" strokeWidth={1.6} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden md:hidden"
            >
              <ul className="px-5 pb-6">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="flex items-center justify-between border-b border-cocoa/10 py-4 font-display text-3xl">
                      {n.label}
                      <ArrowRight className="size-5 text-cocoa-soft" />
                    </Link>
                  </li>
                ))}
                <li className="pt-5">
                  <Link href="/menu" className="flex h-12 items-center justify-center rounded-full bg-cocoa font-semibold text-cream">
                    Order a cake
                  </Link>
                </li>
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
