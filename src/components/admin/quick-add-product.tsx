"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/form-field";
import { ImageDropzone } from "@/components/admin/image-dropzone";
import { api, ClientApiError } from "@/lib/fetcher";
import { cakeTheme } from "@/lib/cake-theme";
import { toPaise } from "@/components/admin/ui";

/** Post a new item in under a minute: just the essentials. Options can be added later. */
export function QuickAddProduct() {
  const router = useRouter();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => api<{ categories: { id: string; name: string }[] }>("/api/admin/categories"),
    enabled: open,
  });

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [eggless, setEggless] = useState(false);
  const [live, setLive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<null | "close" | "edit">(null);

  const catId = categoryId || categories.data?.categories[0]?.id || "";
  const theme = cakeTheme(name);

  const reset = () => {
    setName("");
    setPrice("");
    setDescription("");
    setImages([]);
    setEggless(false);
    setLive(true);
    setErrors({});
  };

  const submit = async (then: "close" | "edit") => {
    setSaving(then);
    setErrors({});
    try {
      const r = await api<{ product: { id: string } }>("/api/admin/products", {
        method: "POST",
        json: { name, description, categoryId: catId, basePrice: toPaise(price), images, isEggless: eggless, isAvailable: live, options: [] },
      });
      qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success(`${name} is ${live ? "live on the menu" : "saved as hidden"}`);
      reset();
      setOpen(false);
      if (then === "edit") router.push(`/admin/products/${r.product.id}`);
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(err.details);
      toast.error(err instanceof Error ? err.message : "Couldn't create");
    } finally {
      setSaving(null);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Zap className="size-4" /> Quick add
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-2xl">
              <span className="size-4 rounded-full" style={{ backgroundImage: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }} />
              Quick add an item
            </DialogTitle>
            <DialogDescription>Name, price, a photo and you’re live. Add sizes and toppings later from the full editor.</DialogDescription>
          </DialogHeader>
          <form
            id="quick-add"
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit("close");
            }}
          >
            <Field label="Name" name="name" error={errors.name} className="sm:col-span-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Red Velvet Cake" required autoFocus />
            </Field>
            <Field label="Category" name="categoryId" error={errors.categoryId}>
              <Select value={catId} onValueChange={(v) => setCategoryId(v as string)}>
                <SelectTrigger className="w-full">
                  <SelectValue>{categories.data?.categories.find((c) => c.id === catId)?.name ?? "Choose"}</SelectValue>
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
            <Field label="Price (₹)" name="basePrice" error={errors.basePrice}>
              <Input type="number" inputMode="decimal" min={1} value={price} onChange={(e) => setPrice(e.target.value)} required className="tabular" />
            </Field>
            <Field label="Description" name="description" error={errors.description} className="sm:col-span-2">
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} required />
            </Field>
            <div className="sm:col-span-2">
              <p className="mb-2 text-sm font-medium">Photos</p>
              <ImageDropzone value={images} onChange={setImages} compact />
            </div>
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={eggless} onCheckedChange={setEggless} /> Eggless
            </label>
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={live} onCheckedChange={setLive} /> Show on the menu now
            </label>
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={!!saving} onClick={() => submit("edit")}>
              {saving === "edit" && <Loader2 className="size-4 animate-spin" />} Create & add options
            </Button>
            <Button type="submit" form="quick-add" disabled={!!saving}>
              {saving === "close" && <Loader2 className="size-4 animate-spin" />} Post item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
