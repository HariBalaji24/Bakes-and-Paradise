"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Play } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { cakeTheme } from "@/lib/cake-theme";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

const ProductReel = dynamic(() => import("@/components/product/product-reel"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-cream-deep" />,
});

const REEL = -1;

export function ProductGallery({ images, name, price, tagline }: { images: string[]; name: string; price?: string; tagline?: string }) {
  const list = images.length ? images : ["/images/birthday-cakes.svg"];
  const [active, setActive] = useState(0);
  const theme = cakeTheme(name);
  const hasReel = Boolean(price && images.length);

  return (
    <div className="lg:sticky lg:top-24">
      <div
        className="relative aspect-square overflow-hidden rounded-[2rem] shadow-[var(--shadow-soft)]"
        style={{ backgroundImage: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={active}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            {active === REEL ? (
              <ProductReel
                name={name}
                tagline={tagline ?? ""}
                price={price ?? ""}
                cta="Order yours today"
                brand={site.name}
                images={images}
                theme={theme}
              />
            ) : (
              <ProductImage src={list[active]} alt={name} priority sizes="(min-width: 1024px) 50vw, 100vw" />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {(list.length > 1 || hasReel) && (
        <div className="mt-3 flex flex-wrap gap-3" role="tablist" aria-label="Product photos">
          {list.map((src, i) => (
            <button
              key={src + i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Photo ${i + 1}`}
              onClick={() => setActive(i)}
              className={cn(
                "relative size-20 overflow-hidden rounded-2xl border-2 transition-[border-color,opacity,transform] duration-300 hover:-translate-y-0.5",
                i === active ? "border-cocoa" : "border-transparent opacity-80 hover:opacity-100",
              )}
            >
              <ProductImage src={src} alt="" sizes="80px" />
            </button>
          ))}
          {hasReel && (
            <button
              type="button"
              role="tab"
              aria-selected={active === REEL}
              onClick={() => setActive(REEL)}
              className={cn(
                "relative grid size-20 place-items-center overflow-hidden rounded-2xl border-2 text-xs font-semibold transition-[border-color,transform] duration-300 hover:-translate-y-0.5",
                active === REEL ? "border-cocoa" : "border-transparent",
              )}
              style={{ backgroundImage: `linear-gradient(135deg, ${theme.accent}, ${theme.accentTo})`, color: theme.accentInk }}
            >
              <span className="flex flex-col items-center gap-1">
                <Play className="size-5 fill-current" />
                Reel
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
