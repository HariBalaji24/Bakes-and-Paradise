"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/catalog";

type ListResponse = { items: ProductDTO[]; total: number };

const PRICE_BANDS = [
  { id: "all", label: "Any price", min: undefined, max: undefined },
  { id: "u500", label: "Under ₹500", min: undefined, max: 50000 },
  { id: "500-800", label: "₹500 – ₹800", min: 50000, max: 80000 },
  { id: "800+", label: "₹800 and up", min: 80000, max: undefined },
] as const;

const SORTS = [
  { id: "popular", label: "Popular first" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name" },
] as const;

export function MenuBrowser({ categories }: { categories: { slug: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const category = sp.get("category") ?? "";
  const eggless = sp.get("eggless") === "true";
  const bestseller = sp.get("bestseller") === "true";
  const band = (sp.get("price") ?? "all") as (typeof PRICE_BANDS)[number]["id"];
  const sort = (sp.get("sort") ?? "popular") as (typeof SORTS)[number]["id"];
  const [q, setQ] = useState(sp.get("q") ?? "");
  const query = useDeferredValue(q.trim());
  const [filtersOpen, setFiltersOpen] = useState(false);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(sp);
    if (value === null || value === "" || value === "false" || value === "all" || (key === "sort" && value === "popular")) next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const priceBand = PRICE_BANDS.find((b) => b.id === band) ?? PRICE_BANDS[0];
  const params = useMemo(() => {
    const p = new URLSearchParams({ pageSize: "100", sort });
    if (category) p.set("category", category);
    if (eggless) p.set("eggless", "true");
    if (bestseller) p.set("bestseller", "true");
    if (priceBand.min !== undefined) p.set("minPrice", String(priceBand.min));
    if (priceBand.max !== undefined) p.set("maxPrice", String(priceBand.max));
    if (query) p.set("q", query);
    return p.toString();
  }, [category, eggless, bestseller, priceBand, query, sort]);

  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["products", params],
    queryFn: () => api<ListResponse>(`/api/products?${params}`),
    placeholderData: keepPreviousData,
  });

  const activeFilters = Number(eggless) + Number(bestseller) + Number(band !== "all");
  const tabs = [{ slug: "", name: "All" }, ...categories];

  return (
    <div>
      {/* Sticky category tabs + search */}
      <div className="sticky top-16 z-20 bg-cream pt-4 shadow-[0_12px_20px_-18px_rgb(59_36_24/0.45)] sm:top-[72px]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <nav aria-label="Categories" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 py-3 sm:mx-0 sm:px-0">
            {tabs.map((t) => {
              const on = category === t.slug;
              return (
                <button
                  key={t.slug || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setParam("category", t.slug || null)}
                  className={cn(
                    "relative shrink-0 rounded-full px-5 py-2.5 font-display text-lg font-semibold tracking-tight whitespace-nowrap transition-colors",
                    on ? "text-cream" : "text-cocoa-soft hover:text-cocoa",
                  )}
                >
                  {on && (
                    <motion.span
                      layoutId="menu-tab"
                      className="absolute inset-0 -z-10 rounded-full bg-cocoa"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                  {t.name}
                </button>
              );
            })}
          </nav>
          <div className="flex items-center gap-2 pb-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setParam("q", e.target.value.trim() || null);
                }}
                placeholder="Search Biscoff, eggless, mango…"
                aria-label="Search the menu"
                className="h-12 rounded-full border-cocoa/15 bg-blush/40 pl-10"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              aria-controls="menu-filters"
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-full border border-cocoa/15 bg-blush/40 px-4 text-[15px] transition-colors hover:border-cocoa/50",
                activeFilters > 0 && "border-cocoa",
              )}
            >
              <SlidersHorizontal className="size-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilters > 0 && (
                <span className="tabular grid size-5 place-items-center rounded-full bg-cocoa text-xs text-cream">{activeFilters}</span>
              )}
            </button>
          </div>
          {filtersOpen && (
            <div id="menu-filters" className="flex flex-wrap items-center gap-2 pb-4">
              <FilterChip on={eggless} onClick={() => setParam("eggless", eggless ? null : "true")}>
                Eggless
              </FilterChip>
              <FilterChip on={bestseller} onClick={() => setParam("bestseller", bestseller ? null : "true")}>
                Bestsellers
              </FilterChip>
              <Select value={band} onValueChange={(v) => setParam("price", v as string)}>
                <SelectTrigger className="min-w-40" aria-label="Price range">
                  <SelectValue>{priceBand.label}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PRICE_BANDS.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => setParam("sort", v as string)}>
                <SelectTrigger className="min-w-44" aria-label="Sort">
                  <SelectValue>{SORTS.find((s) => s.id === sort)?.label}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SORTS.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {activeFilters > 0 && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 px-2 py-2 text-sm text-muted-foreground hover:text-cocoa"
                  onClick={() => {
                    const next = new URLSearchParams(sp);
                    ["eggless", "bestseller", "price"].forEach((k) => next.delete(k));
                    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
                  }}
                >
                  <X className="size-4" /> Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 pt-10 pb-28 sm:px-8">
        <p className="tabular mb-6 text-sm text-muted-foreground" aria-live="polite">
          {isPending ? "Loading…" : isError ? "" : `${data.total} ${data.total === 1 ? "item" : "items"}`}
        </p>
        {isError ? (
          <div className="rounded-[2rem] bg-blush p-12 text-center">
            <p className="font-display text-3xl font-semibold">We couldn’t load the menu</p>
            <p className="mt-2 text-muted-foreground">Check your connection and try again.</p>
            <button type="button" onClick={() => refetch()} className="mt-5 font-medium underline">
              Try again
            </button>
          </div>
        ) : isPending ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="rounded-[2rem] bg-blush p-12 text-center">
            <p className="font-display text-3xl font-semibold">Nothing matches that</p>
            <p className="mt-2 text-muted-foreground">Try a different search, or clear the filters.</p>
          </div>
        ) : (
          <ul className={cn("grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", isFetching && "opacity-60")}>
            {data.items.map((p, i) => (
              <motion.li
                key={p.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: Math.min(i, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProductCard product={p} priority={i < 4} />
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-11 rounded-full border px-4 text-[15px] transition-colors",
        on ? "border-cocoa bg-cocoa text-cream" : "border-cocoa/15 bg-blush/40 hover:border-cocoa/50",
      )}
    >
      {children}
    </button>
  );
}
