"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight, Heart, Leaf, PenLine, Scale } from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { formatINR } from "@/lib/money";
import { cakeTheme } from "@/lib/cake-theme";
import { useWishlist } from "@/store/wishlist";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/catalog";

type Option = ProductDTO["options"][number];

/** The size-like option group (the one that scales the price), e.g. Weight, Box, Pack, Size. */
function sizeGroup(options: Option[]) {
  const groups = new Map<string, Option[]>();
  for (const o of options) groups.set(o.type, [...(groups.get(o.type) ?? []), o]);
  return [...groups.values()].find((g) => g.length > 1 && g.some((o) => o.multiplier !== 1)) ?? null;
}

/** "0.5 – 2 kg", "Box of 4 – 9", "Whole or half loaf", "Single cup – Box of 4". */
function sizeRange(group: Option[] | null) {
  if (!group) return null;
  const labels = group.map((o) => o.label);
  const first = labels[0];
  const last = labels[labels.length - 1];
  if (labels.length === 1) return first;
  // Same wording, different number: "0.5 kg" … "2 kg" → "0.5 – 2 kg"
  const a = first.match(/^(.*?)([\d.]+)\s*(\D*)$/);
  const b = last.match(/^(.*?)([\d.]+)\s*(\D*)$/);
  if (a && b && a[1] === b[1] && a[3] === b[3]) return `${a[1]}${a[2]} – ${b[2]}${a[3] ? ` ${a[3].trim()}` : ""}`.trim();
  // Two choices sharing a noun: "Whole loaf", "Half loaf" → "Whole or half loaf"
  const [w1, n1] = first.split(/ (?=\S+$)/);
  const [w2, n2] = last.split(/ (?=\S+$)/);
  if (labels.length === 2 && n1 && n1 === n2) return `${w1} or ${w2.toLowerCase()} ${n1}`;
  // Otherwise show the ends if they're short enough for a chip
  const ends = `${first} – ${last}`;
  return ends.length <= 22 ? ends : `${labels.length} sizes`;
}

export function ProductCard({ product, priority, className }: { product: ProductDTO; priority?: boolean; className?: string }) {
  const toggle = useWishlist((s) => s.toggle);
  const saved = useWishlist((s) => s.slugs.includes(product.slug));
  const mounted = useMounted();
  const t = cakeTheme(product.name);

  const hasOptions = product.options.length > 0;
  const sizes = sizeGroup(product.options);
  const range = sizeRange(sizes);
  const baseSize = sizes?.find((o) => o.isDefault)?.label ?? sizes?.[0]?.label;
  const egglessOption = !product.isEggless && product.options.some((o) => /eggless/i.test(o.label));
  const soldOut = product.isAvailable === false;

  const facts = [
    range && { icon: Scale, text: range },
    product.isEggless ? { icon: Leaf, text: "Eggless" } : egglessOption && { icon: Leaf, text: "Eggless option" },
    product.allowsMessage && { icon: PenLine, text: "Message on cake" },
  ].filter(Boolean) as { icon: typeof Scale; text: string }[];

  const vars = {
    "--c-from": t.from,
    "--c-to": t.to,
    "--c-surface": t.surface,
    "--c-accent": t.accent,
    "--c-accent-to": t.accentTo,
    "--c-ink": t.accentInk,
    "--c-chip": t.chip,
    "--c-text": t.text,
  } as CSSProperties;

  return (
    <article
      style={vars}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-[var(--c-surface)] p-2 shadow-[var(--shadow-soft)] transition-[box-shadow,translate] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]",
        className,
      )}
    >
      <Link href={`/product/${product.slug}`} className="flex flex-1 flex-col rounded-[1.5rem] focus-visible:outline-offset-4">
        {/* Photo, inset with its own radius so the card reads as a frame */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.35rem] bg-gradient-to-br from-[var(--c-from)] to-[var(--c-to)]">
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            priority={priority}
            className={cn("transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]", soldOut && "grayscale-[60%]")}
          />
          {(product.isBestseller || soldOut) && (
            <span
              className={cn(
                "absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold shadow-[var(--shadow-soft)]",
                soldOut ? "bg-cocoa text-cream" : "bg-cream/95 text-cocoa backdrop-blur",
              )}
            >
              {soldOut ? "Sold out" : "★ Bestseller"}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-3 pt-4 pb-2 sm:px-4">
          {product.subcategory && (
            <p className="text-xs font-semibold tracking-[0.12em] text-[var(--c-text)] uppercase">{product.subcategory}</p>
          )}
          <h3 className="mt-1 font-display text-[1.4rem] leading-tight font-semibold text-cocoa">{product.name}</h3>

          {product.description && <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-cocoa-soft">{product.description}</p>}

          {facts.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Details">
              {facts.map(({ icon: Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-1 rounded-full bg-[var(--c-chip)] px-2.5 py-1 text-xs font-medium text-cocoa-soft">
                  <Icon className="size-3.5" aria-hidden strokeWidth={2} />
                  {text}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-cocoa/8 pt-4">
            <div className="min-w-0">
              <p className="tabular text-xl leading-none font-semibold text-[var(--c-text)]">
                {hasOptions && <span className="mr-1 align-middle text-xs font-medium text-muted-foreground">from</span>}
                {formatINR(product.basePrice)}
              </p>
              {baseSize && <p className="mt-1 text-xs text-muted-foreground">for {baseSize.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}</p>}
            </div>
            <span
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-[13px] font-semibold transition-[transform,gap] duration-300 group-hover:gap-1.5 group-active:scale-[0.97]",
                soldOut
                  ? "bg-cream-deep text-cocoa-soft"
                  : "bg-gradient-to-r from-[var(--c-accent)] to-[var(--c-accent-to)] text-[var(--c-ink)] shadow-[0_10px_24px_-10px_var(--c-accent-to)]",
              )}
            >
              {soldOut ? "View" : hasOptions ? "Customise" : "Order now"}
              {!soldOut && <ArrowRight className="size-3.5" aria-hidden />}
            </span>
          </div>
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => {
          const on = toggle(product.slug);
          toast(on ? `Saved ${product.name}` : `Removed ${product.name} from saved`);
        }}
        aria-pressed={mounted ? saved : false}
        aria-label={mounted && saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
        className="absolute top-5 right-5 grid size-10 place-items-center rounded-full bg-cream/90 text-cocoa shadow-[var(--shadow-soft)] backdrop-blur transition-transform duration-300 hover:scale-105 active:scale-90"
      >
        <Heart className={cn("size-[18px] transition-colors", mounted && saved && "fill-cocoa")} strokeWidth={1.8} />
      </button>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[1.75rem] bg-card p-2 shadow-[var(--shadow-soft)]">
      <div className="aspect-[4/3] animate-pulse rounded-[1.35rem] bg-cream-deep" />
      <div className="space-y-3 px-3 pt-4 pb-3">
        <div className="h-3 w-1/4 animate-pulse rounded-full bg-cream-deep" />
        <div className="h-6 w-2/3 animate-pulse rounded-full bg-cream-deep" />
        <div className="h-4 w-full animate-pulse rounded-full bg-cream-deep" />
        <div className="flex gap-2">
          <div className="h-6 w-20 animate-pulse rounded-full bg-cream-deep" />
          <div className="h-6 w-24 animate-pulse rounded-full bg-cream-deep" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="h-8 w-24 animate-pulse rounded-full bg-cream-deep" />
          <div className="h-11 w-32 animate-pulse rounded-full bg-cream-deep" />
        </div>
      </div>
    </div>
  );
}
