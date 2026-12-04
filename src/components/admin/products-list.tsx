"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ProductImage } from "@/components/product-image";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { QuickAddProduct } from "@/components/admin/quick-add-product";

type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  subcategory: string | null;
  basePrice: number;
  images: string[];
  isAvailable: boolean;
  isBestseller: boolean;
  isEggless: boolean;
  category: { name: string; slug: string };
  options: unknown[];
};

export function ProductsList() {
  const qc = useQueryClient();
  const router = useRouter();
  const [q, setQ] = useState("");
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => api<{ products: AdminProduct[] }>("/api/admin/products"),
  });

  const toggle = useMutation({
    mutationFn: ({ id, field, value }: { id: string; field: "isAvailable" | "isBestseller"; value: boolean }) =>
      api(`/api/admin/products/${id}`, { method: "PATCH", json: { [field]: value } }),
    onMutate: async ({ id, field, value }) => {
      await qc.cancelQueries({ queryKey: ["admin", "products"] });
      const prev = qc.getQueryData<{ products: AdminProduct[] }>(["admin", "products"]);
      qc.setQueryData<{ products: AdminProduct[] }>(["admin", "products"], (d) =>
        d ? { products: d.products.map((p) => (p.id === id ? { ...p, [field]: value } : p)) } : d,
      );
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["admin", "products"], ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => api<{ product: { id: string } }>(`/api/admin/products/${id}/duplicate`, { method: "POST" }),
    onSuccess: (r) => {
      toast.success("Copy created (hidden). Opening it now.");
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      router.push(`/admin/products/${r.product.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = (data?.products ?? []).filter((p) => !needle || p.name.toLowerCase().includes(needle));
    const map = new Map<string, AdminProduct[]>();
    for (const p of list) map.set(p.category.name, [...(map.get(p.category.name) ?? []), p]);
    return [...map.entries()];
  }, [data, q]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Products">
        <QuickAddProduct />
        <Link href="/admin/products/new" className={buttonVariants()}>
          <Plus className="size-4" /> New product
        </Link>
      </PageHeader>
      <div className="relative mb-6">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a product" className="pl-10" aria-label="Find a product" />
      </div>

      {isError ? (
        <EmptyState title="Couldn’t load products" />
      ) : isPending ? (
        <div className="h-96 animate-pulse rounded-2xl bg-card" />
      ) : groups.length === 0 ? (
        <EmptyState title="No products match" />
      ) : (
        <div className="space-y-8">
          {groups.map(([cat, products]) => (
            <section key={cat}>
              <h2 className="mb-3 font-display text-xl font-semibold">{cat}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {products.map((p) => (
                  <li key={p.id} className="flex items-center gap-4 px-4 py-3">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-blush">
                      <ProductImage src={p.images[0]} alt="" sizes="48px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">
                        {p.name}
                      </Link>
                      <p className="tabular text-sm text-muted-foreground">
                        {formatINR(p.basePrice)}
                        {p.subcategory ? ` · ${p.subcategory}` : ""} · {p.options.length} options
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => duplicate.mutate(p.id)}
                      disabled={duplicate.isPending}
                      className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-cocoa/6 hover:text-cocoa"
                      aria-label={`Duplicate ${p.name}`}
                      title="Duplicate"
                    >
                      {duplicate.isPending && duplicate.variables === p.id ? <Loader2 className="size-4 animate-spin" /> : <Copy className="size-4" />}
                    </button>
                    <label className="hidden items-center gap-2 text-sm sm:flex">
                      <Switch
                        checked={p.isBestseller}
                        onCheckedChange={(v) => toggle.mutate({ id: p.id, field: "isBestseller", value: v })}
                        aria-label={`Bestseller: ${p.name}`}
                      />
                      Bestseller
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <Switch
                        checked={p.isAvailable}
                        onCheckedChange={(v) => toggle.mutate({ id: p.id, field: "isAvailable", value: v })}
                        aria-label={`Available: ${p.name}`}
                      />
                      <span className={p.isAvailable ? "" : "text-muted-foreground"}>{p.isAvailable ? "On menu" : "Hidden"}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
