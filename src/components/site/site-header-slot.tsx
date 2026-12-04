"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { SiteHeader } from "./site-header";
import { ANNOUNCEMENT_TONES } from "@/lib/announcement-tones";
import type { Announcement } from "@/lib/validators";

const BAR_H = 40;

/** Optional announcement bar (posted from Admin → Announcements) above the floating header. */
export function SiteHeaderSlot({ bar }: { bar?: Announcement | null }) {
  const [dismissed, setDismissed] = useState(false);
  const show = Boolean(bar) && !dismissed;
  const t = bar ? ANNOUNCEMENT_TONES[bar.tone] : null;

  return (
    <>
      <AnimatePresence initial={false}>
        {show && bar && t && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: BAR_H }}
            exit={{ height: 0 }}
            className="relative z-50 overflow-hidden text-sm"
            style={{ backgroundImage: t.bg, color: t.ink }}
          >
            <div className="mx-auto flex h-10 max-w-7xl items-center justify-center gap-3 px-12">
              {bar.badge && (
                <span className="hidden rounded-full px-2 py-0.5 text-xs font-semibold sm:inline" style={{ background: t.chip }}>
                  {bar.badge}
                </span>
              )}
              <p className="truncate font-medium">{bar.title}</p>
              {bar.href && (
                <Link href={bar.href} className="inline-flex shrink-0 items-center gap-1 font-semibold underline-offset-4 hover:underline">
                  {bar.ctaLabel || "See more"} <ArrowRight className="size-3.5" />
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="absolute top-1/2 right-3 grid size-7 -translate-y-1/2 place-items-center rounded-full opacity-80 hover:opacity-100"
              aria-label="Dismiss announcement"
            >
              <X className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <SiteHeader offset={show ? BAR_H : 0} />
    </>
  );
}
