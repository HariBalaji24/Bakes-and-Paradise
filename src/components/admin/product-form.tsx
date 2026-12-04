"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ChevronLeft, Copy, Eye, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/form-field";
import { ProductCard } from "@/components/product-card";
import { ImageDropzone } from "@/components/admin/image-dropzone";
import { cakeTheme } from "@/lib/cake-theme";
import { api, ClientApiError } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { priceLine } from "@/lib/pricing";
import { Panel, toPaise, toRupees } from "@/components/admin/ui";

type OptionRow = { key: string; type: string; label: string; price: string; multiplier: string; isMulti: boolean; isDefault: boolean };
type ApiOption = { type: string; label: string; priceDelta: number; multiplier: string | number; isMulti: boolean; isDefault: boolean };
type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  subcategory: string | null;
  categoryId: string;
  basePrice: number;
  images: string[];
  isEggless: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  allowsMessage: boolean;
  sortOrder: number;
  options: ApiOption[];
};

const newKey = () => Math.random().toString(36).slice(2);

const toRows = (opts: ApiOption[]): OptionRow[] =>
  opts.map((o) => ({
    key: newKey(),
    type: o.type,
    label: o.label,
    price: toRupees(o.priceDelta),
    multiplier: String(Number(o.multiplier)),
    isMulti: o.isMulti,
    isDefault: o.isDefault,
  }));

export function ProductForm({ id }: { id: string | null }) {
  const router = useRouter();
  const qc = useQueryClient();
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => api<{ categories: { id: string; name: string }[] }>("/api/admin/categories"),
  });
  const existing = useQuery({
    queryKey: ["admin", "product", id],
    queryFn: () => api<{ product: ApiProduct }>(`/api/admin/products/${id}`),
    enabled: Boolean(id),
  });

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [flags, setFlags] = useState({ isEggless: false, isBestseller: false, isAvailable: true, allowsMessage: false });
  const [rows, setRows] = useState<OptionRow[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);

  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setName(p.name);
    setSlug(p.slug);
    setDescription(p.description);
    setSubcategory(p.subcategory ?? "");
    setCategoryId(p.categoryId);
    setPrice(toRupees(p.basePrice));
    setImages(p.images);
    setFlags({ isEggless: p.isEggless, isBestseller: p.isBestseller, isAvailable: p.isAvailable, allowsMessage: p.allowsMessage });
    setRows(toRows(p.options));
  }, [existing.data]);

  useEffect(() => {
    if (!id && !categoryId && categories.data?.categories[0]) setCategoryId(categories.data.categories[0].id);
  }, [id, categoryId, categories.data]);

  const setRow = (key: string, patch: Partial<OptionRow>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setRows((r) => {
      const n = [...r];
      const j = i + d;
      if (j < 0 || j >= n.length) return r;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const options = rows
    .filter((r) => r.type.trim() && r.label.trim())
    .map((r) => ({
      type: r.type.trim(),
      label: r.label.trim(),
      priceDelta: toPaise(r.price),
      multiplier: Number(r.multiplier) || 1,
      isMulti: r.isMulti,
      isDefault: r.isDefault,
    }));

  // Preview: price with each group's default (or first) choice.
  const preview = (() => {
    try {
      const withIds = options.map((o, i) => ({ ...o, id: String(i) }));
      const groups = [...new Set(withIds.map((o) => o.type))];
      const picks = groups.flatMap((g) => {
        const inGroup = withIds.filter((o) => o.type === g);
        if (inGroup.some((o) => o.isMulti)) return inGroup.filter((o) => o.isDefault).map((o) => o.id);
        return [(inGroup.find((o) => o.isDefault) ?? inGroup[0]).id];
      });
      return priceLine(
        { id: "x", name: name || "Product", basePrice: toPaise(price), isAvailable: true, allowsMessage: true, options: withIds },
        { productId: "x", optionIds: picks, quantity: 1 },
      ).unitPrice;
    } catch {
      return null;
    }
  })();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      name,
      ...(slug ? { slug } : {}),
      description,
      subcategory: subcategory || null,
      categoryId,
      basePrice: toPaise(price),
      images,
      ...flags,
      options,
    };
    try {
      if (id) {
        await api(`/api/admin/products/${id}`, { method: "PATCH", json: body });
        toast.success("Saved");
      } else {
        const r = await api<{ product: { id: string } }>("/api/admin/products", { method: "POST", json: body });
        toast.success("Product created");
        router.replace(`/admin/products/${r.product.id}`);
      }
      qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(err.details);
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const duplicate = async () => {
    if (!id) return;
    setDuplicating(true);
    try {
      const r = await api<{ product: { id: string } }>(`/api/admin/products/${id}/duplicate`, { method: "POST" });
      toast.success("Copy created. It's hidden until you switch on “Show on the menu”.");
      qc.invalidateQueries({ queryKey: ["admin"] });
      router.push(`/admin/products/${r.product.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't duplicate");
    } finally {
      setDuplicating(false);
    }
  };

  const categoryName = categories.data?.categories.find((c) => c.id === categoryId)?.name ?? "Category";
  const previewProduct = {
    id: id ?? "preview",
    name: name || "Your new cake",
    slug: slug || "preview",
    description: description || "A short, mouth-watering description appears here.",
    subcategory: subcategory || null,
    basePrice: toPaise(price),
    images,
    isEggless: flags.isEggless,
    isBestseller: flags.isBestseller,
    isAvailable: flags.isAvailable,
    allowsMessage: flags.allowsMessage,
    category: { slug: "preview", name: categoryName },
    options: options.map((o, i) => ({ ...o, id: String(i) })),
  };
  const theme = cakeTheme(previewProduct.name);

  const remove = async () => {
    if (!id || !confirm(`Delete ${name}? If it has past orders it will be hidden instead.`)) return;
    try {
      const r = await api<{ archived?: boolean }>(`/api/admin/products/${id}`, { method: "DELETE" });
      toast.success(r.archived ? "Hidden from the menu (it has past orders)" : "Deleted");
      qc.invalidateQueries({ queryKey: ["admin"] });
      router.push("/admin/products");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete");
    }
  };

  if (id && existing.isPending) return <div className="mx-auto h-96 max-w-4xl animate-pulse rounded-2xl bg-card" />;
  if (id && existing.isError) return <p>Couldn’t load this product.</p>;

  return (
    <form onSubmit={save} className="mx-auto grid max-w-6xl gap-6 pb-24 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
      <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-cocoa">
        <ChevronLeft className="size-4" /> Products
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">{id ? name || "Edit product" : "New product"}</h1>
        {id && (
          <div className="flex gap-2">
            <Link href={`/product/${slug}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm hover:bg-card">
              <Eye className="size-4" /> View live
            </Link>
            <Button type="button" variant="outline" size="sm" onClick={duplicate} disabled={duplicating}>
              {duplicating ? <Loader2 className="size-4 animate-spin" /> : <Copy className="size-4" />} Duplicate
            </Button>
          </div>
        )}
      </div>

      <Panel>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" name="name" error={errors.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="URL slug" name="slug" error={errors.slug} hint={id ? undefined : "Leave empty to generate from the name."}>
            <Input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="chocolate-cake" />
          </Field>
          <Field label="Category" name="categoryId" error={errors.categoryId}>
            <Select value={categoryId} onValueChange={(v) => setCategoryId(v as string)}>
              <SelectTrigger className="w-full">
                <SelectValue>{categories.data?.categories.find((c) => c.id === categoryId)?.name ?? "Choose"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.data?.categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Sub-category (optional)" name="subcategory" error={errors.subcategory} hint="e.g. Classic, Premium, Fruity">
            <Input value={subcategory} onChange={(e) => setSubcategory(e.target.value)} />
          </Field>
          <Field label="Base price (₹)" name="basePrice" error={errors.basePrice} hint="Price before any options, e.g. for 0.5 kg.">
            <Input type="number" inputMode="decimal" min={1} step={1} value={price} onChange={(e) => setPrice(e.target.value)} required className="tabular" />
          </Field>
          <div className="flex items-end">
            <p className="tabular text-sm text-muted-foreground">
              Default price shown to customers: <span className="font-medium text-cocoa">{preview !== null ? formatINR(preview) : "—"}</span>
            </p>
          </div>
          <Field label="Description" name="description" error={errors.description} className="sm:col-span-2">
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required />
          </Field>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {(
            [
              ["isAvailable", "Show on the menu"],
              ["isBestseller", "Bestseller"],
              ["isEggless", "Eggless by default"],
              ["allowsMessage", "Message on cake and other notes"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="flex items-center gap-3">
              <Switch checked={flags[k]} onCheckedChange={(v) => setFlags((f) => ({ ...f, [k]: v }))} />
              {label}
            </label>
          ))}
        </div>
      </Panel>

      <Panel>
        <h2 className="font-display text-xl font-semibold">Photos</h2>
        <div className="mt-4">
          <ImageDropzone value={images} onChange={setImages} />
        </div>
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Options and prices</h2>
            <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
              Rows with the same <b>group</b> form one choice (e.g. Weight). Price = (base + every “+ ₹” you pick) × every “×”.
              Tick <b>Many</b> for groups like Toppings where customers can pick several or none.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setRows((r) => [...r, { key: newKey(), type: r.at(-1)?.type ?? "", label: "", price: "0", multiplier: "1", isMulti: r.at(-1)?.isMulti ?? false, isDefault: false }])
            }
          >
            <Plus className="size-4" /> Add option
          </Button>
        </div>
        {rows.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No options: customers buy it at the base price.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="tabular w-full min-w-[720px] text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Group</th>
                  <th className="pb-2 font-medium">Choice</th>
                  <th className="pb-2 font-medium">+ ₹</th>
                  <th className="pb-2 font-medium">×</th>
                  <th className="pb-2 font-medium">Many</th>
                  <th className="pb-2 font-medium">Default</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.key} className="align-middle">
                    <td className="py-1 pr-2">
                      <Input value={r.type} onChange={(e) => setRow(r.key, { type: e.target.value })} placeholder="Weight" aria-label="Group" className="h-9" />
                    </td>
                    <td className="py-1 pr-2">
                      <Input value={r.label} onChange={(e) => setRow(r.key, { label: e.target.value })} placeholder="1 kg" aria-label="Choice" className="h-9" />
                    </td>
                    <td className="w-24 py-1 pr-2">
                      <Input type="number" step={1} value={r.price} onChange={(e) => setRow(r.key, { price: e.target.value })} aria-label="Extra price in rupees" className="h-9" />
                    </td>
                    <td className="w-20 py-1 pr-2">
                      <Input type="number" step={0.05} min={0.1} value={r.multiplier} onChange={(e) => setRow(r.key, { multiplier: e.target.value })} aria-label="Multiplier" className="h-9" />
                    </td>
                    <td className="py-1 pr-2 text-center">
                      <input
                        type="checkbox"
                        className="size-4 accent-cocoa"
                        checked={r.isMulti}
                        onChange={(e) => setRows((all) => all.map((x) => (x.type === r.type ? { ...x, isMulti: e.target.checked } : x)))}
                        aria-label="Customers can pick many in this group"
                      />
                    </td>
                    <td className="py-1 pr-2 text-center">
                      <input
                        type="checkbox"
                        className="size-4 accent-cocoa"
                        checked={r.isDefault}
                        onChange={(e) =>
                          setRows((all) =>
                            all.map((x) =>
                              x.key === r.key ? { ...x, isDefault: e.target.checked } : !r.isMulti && x.type === r.type && e.target.checked ? { ...x, isDefault: false } : x,
                            ),
                          )
                        }
                        aria-label="Selected by default"
                      />
                    </td>
                    <td className="py-1 whitespace-nowrap">
                      <button type="button" onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-muted" aria-label="Move up">
                        <ArrowUp className="size-4" />
                      </button>
                      <button type="button" onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-muted" aria-label="Move down">
                        <ArrowDown className="size-4" />
                      </button>
                      <button type="button" onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} className="rounded p-1.5 text-destructive hover:bg-destructive/10" aria-label="Delete option">
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {errors.options && <p className="mt-2 text-sm text-destructive">{errors.options}</p>}
      </Panel>
      </div>

      <aside className="xl:row-span-2">
        <div className="space-y-3 xl:sticky xl:top-8">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Live preview</p>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-3 rounded-full" style={{ backgroundImage: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }} />
              Colour from the name
            </span>
          </div>
          <div className="pointer-events-none select-none" aria-hidden>
            <ProductCard product={previewProduct} />
          </div>
          <p className="text-xs text-muted-foreground">
            This is how the card looks on the menu. Its colours follow flavour words in the name, like “chocolate”, “mango” or “strawberry”.
            {!flags.isAvailable && " It’s hidden from the menu right now."}
          </p>
        </div>
      </aside>

      <div className="sticky bottom-4 z-10 flex xl:col-start-1 items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-[var(--shadow-lift)] backdrop-blur">
        {id ? (
          <Button type="button" variant="destructive" onClick={remove}>
            Delete
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" size="lg" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />} {id ? "Save changes" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
