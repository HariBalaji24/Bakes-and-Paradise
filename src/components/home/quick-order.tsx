"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { TipBadge } from "@/components/piping";
import { cakeTheme } from "@/lib/cake-theme";
import { formatINR } from "@/lib/money";
import { priceLine } from "@/lib/pricing";
import { useCart } from "@/store/cart";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/catalog";

type Option = ProductDTO["options"][number];

/** Each group's default pick (multi groups: their defaults; single: default or first). */
function defaults(options: Option[]) {
  const types = [...new Set(options.map((o) => o.type))];
  return Object.fromEntries(
    types.map((t) => {
      const g = options.filter((o) => o.type === t);
      if (g.some((o) => o.isMulti)) return [t, g.filter((o) => o.isDefault).map((o) => o.id)];
      return [t, [(g.find((o) => o.isDefault) ?? g[0]).id]];
    }),
  ) as Record<string, string[]>;
}

/** Order straight from the home page: pick a bestseller, pick a size, add to cart. */
export function QuickOrder({ products }: { products: ProductDTO[] }) {
  const [index, setIndex] = useState(0);
  const product = products[index];
  const [picks, setPicks] = useState<Record<string, Record<string, string[]>>>({});
  const add = useCart((s) => s.add);

  const sizeGroup = useMemo(() => {
    if (!product) return null;
    const single = product.options.filter((o) => !o.isMulti);
    const type = single[0]?.type;
    return type ? { type, options: single.filter((o) => o.type === type) } : null;
  }, [product]);

  if (!product) {
    return (
      <div className="rounded-[2rem] bg-cream p-7 text-cocoa shadow-[var(--shadow-lift)]">
        <p className="font-display text-3xl font-semibold">Order in a minute</p>
        <p className="mt-2 text-cocoa-soft">Browse the full menu to choose your cake, size and toppings.</p>
        <Link href="/menu" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-cocoa px-6 font-semibold text-cream">
          Open the menu <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  const selection = picks[product.id] ?? defaults(product.options);
  const optionIds = Object.values(selection).flat();
  const theme = cakeTheme(product.name);
  let unitPrice: number | null = null;
  let options: { type: string; label: string }[] = [];
  try {
    const line = priceLine(product, { productId: product.id, optionIds, quantity: 1 });
    unitPrice = line.unitPrice;
    options = line.options;
  } catch {
    unitPrice = null;
  }

  const choose = (type: string, id: string) => setPicks((p) => ({ ...p, [product.id]: { ...selection, [type]: [id] } }));

  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-cream text-cocoa shadow-[var(--shadow-lift)]">
      {/* Photo on its flavour colour */}
      <div className="relative aspect-[16/11] overflow-hidden" style={{ backgroundImage: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={product.id}
            className="absolute inset-0"
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <ProductImage src={product.images[0]} alt={product.name} priority sizes="(min-width: 1024px) 34vw, 100vw" />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="p-5 sm:p-6">
        {/* Bestseller picker */}
        <div role="tablist" aria-label="Bestsellers" className="-mt-14 flex gap-2 sm:-mt-16">
          {products.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={p.name}
              onClick={() => setIndex(i)}
              className={cn(
                "relative size-14 overflow-hidden rounded-2xl border-[3px] transition-[transform,border-color] duration-300 sm:size-16",
                i === index ? "-translate-y-1 border-cocoa" : "border-cream hover:-translate-y-0.5",
              )}
            >
              <ProductImage src={p.images[0]} alt="" sizes="64px" />
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight font-semibold sm:text-3xl">{product.name}</p>
            <p className="mt-1 line-clamp-1 text-sm text-cocoa-soft">{product.description}</p>
          </div>
          <p className="tabular shrink-0 pt-1 font-display text-2xl font-semibold" style={{ color: theme.text }} aria-live="polite">
            {unitPrice !== null ? formatINR(unitPrice) : "—"}
          </p>
        </div>

        {sizeGroup && (
          <fieldset className="mt-5">
            <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
              <TipBadge tip="#1M" /> {sizeGroup.type}
            </legend>
            <div role="radiogroup" className="flex flex-wrap gap-2">
              {sizeGroup.options.map((o) => {
                const on = selection[sizeGroup.type]?.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => choose(sizeGroup.type, o.id)}
                    className={cn(
                      "min-h-10 rounded-full border px-4 text-sm transition-colors",
                      on ? "border-cocoa bg-cocoa text-cream" : "border-cocoa/20 bg-transparent hover:border-cocoa/60",
                    )}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            disabled={unitPrice === null}
            onClick={() => {
              if (unitPrice === null) return;
              add({ productId: product.id, slug: product.slug, name: product.name, image: product.images[0] ?? null, optionIds, optionLabels: options, quantity: 1, unitPrice });
              toast.success(`${product.name} added`, { description: options.map((o) => o.label).join(" · ") });
            }}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-cocoa px-5 font-semibold text-cream transition-[background-color,transform] hover:bg-cocoa-soft active:scale-[0.98] disabled:opacity-50"
          >
            <Plus className="size-4" /> Add to cart
          </button>
          <Link href={`/product/${product.slug}`} className="pipe-link shrink-0 text-sm font-medium">
            More options
          </Link>
        </div>
      </div>
    </div>
  );
}
