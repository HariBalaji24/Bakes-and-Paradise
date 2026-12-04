"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/money";
import { MESSAGE_MAX, NOTES_MAX, priceLine, PricingError } from "@/lib/pricing";
import { useCart } from "@/store/cart";
import { cn } from "@/lib/utils";
import { TipBadge } from "@/components/piping";
import type { ProductDTO } from "@/lib/catalog";

type Option = ProductDTO["options"][number];

function groupOptions(options: Option[]) {
  const groups: { type: string; multi: boolean; options: Option[] }[] = [];
  for (const o of options) {
    let g = groups.find((x) => x.type === o.type);
    if (!g) groups.push((g = { type: o.type, multi: false, options: [] }));
    g.options.push(o);
    g.multi ||= o.isMulti;
  }
  return groups;
}

function initialSelection(options: Option[]) {
  const groups = groupOptions(options);
  const sel: Record<string, string[]> = {};
  for (const g of groups) {
    if (g.multi) sel[g.type] = g.options.filter((o) => o.isDefault).map((o) => o.id);
    else sel[g.type] = [(g.options.find((o) => o.isDefault) ?? g.options[0]).id];
  }
  return sel;
}

export function ProductCustomizer({ product }: { product: ProductDTO }) {
  const groups = useMemo(() => groupOptions(product.options), [product.options]);
  const [selected, setSelected] = useState<Record<string, string[]>>(() => initialSelection(product.options));
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState("");
  const add = useCart((s) => s.add);

  const optionIds = Object.values(selected).flat();
  const priced = useMemo(() => {
    try {
      return { line: priceLine(product, { productId: product.id, optionIds, quantity: qty, message, notes }, 20) };
    } catch (e) {
      return { error: e instanceof PricingError ? e.message : "Choose your options" };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, optionIds.join(","), qty, message, notes]);

  const pick = (type: string, id: string, multi: boolean) =>
    setSelected((s) => {
      const cur = s[type] ?? [];
      if (!multi) return { ...s, [type]: [id] };
      return { ...s, [type]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    });

  const onAdd = () => {
    if (!("line" in priced) || !priced.line) return;
    const l = priced.line;
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? null,
      optionIds,
      optionLabels: l.options,
      message: l.message ?? undefined,
      notes: l.notes ?? undefined,
      quantity: qty,
      unitPrice: l.unitPrice,
    });
    toast.success(`${product.name} added`, { description: l.options.map((o) => o.label).join(" · ") });
  };

  return (
    <div className="space-y-8">
      {groups.map((g, gi) => {
        const groupId = `grp-${g.type.replace(/\W+/g, "-")}`;
        return (
          <fieldset key={g.type}>
            <legend id={groupId} className="mb-3 flex w-full items-center justify-between">
              <span className="flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight">
                <TipBadge tip={String(gi + 1)} className="font-sans text-xs" /> {g.type}
              </span>
              {g.multi && <span className="text-sm text-muted-foreground">Optional · choose any</span>}
            </legend>
            <div role={g.multi ? "group" : "radiogroup"} aria-labelledby={groupId} className="flex flex-wrap gap-2">
              {g.options.map((o) => {
                const on = selected[g.type]?.includes(o.id) ?? false;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role={g.multi ? "checkbox" : "radio"}
                    aria-checked={on}
                    onClick={() => pick(g.type, o.id, g.multi)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-[15px] transition-[background-color,border-color,color,transform] duration-200 ease-[var(--ease-out-expo)] active:scale-[0.97]",
                      on ? "border-cocoa bg-cocoa text-cream" : "border-cocoa/15 bg-blush/35 hover:border-cocoa/50",
                    )}
                  >
                    {g.multi && (
                      <span
                        className={cn(
                          "grid size-4 place-items-center rounded-[5px] border transition-colors",
                          on ? "border-cream bg-cream text-cocoa" : "border-cocoa/40",
                        )}
                        aria-hidden
                      >
                        {on && <Check className="size-3" strokeWidth={3} />}
                      </span>
                    )}
                    {o.label}
                    {o.priceDelta > 0 && (
                      <span className={cn("tabular text-sm", on ? "text-cream/75" : "text-muted-foreground")}>
                        +{formatINR(o.priceDelta)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      {product.allowsMessage && (
        <div className="grid gap-6">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <Label htmlFor="cake-message" className="text-base font-medium">
                Message on the cake
              </Label>
              <span className={cn("tabular text-sm", message.length > MESSAGE_MAX ? "text-destructive" : "text-muted-foreground")}>
                {message.length}/{MESSAGE_MAX}
              </span>
            </div>
            <Input
              id="cake-message"
              value={message}
              maxLength={MESSAGE_MAX}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Happy Birthday Ananya"
              autoComplete="off"
            />
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <Label htmlFor="cake-notes" className="text-base font-medium">
                Other notes <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <span className="tabular text-sm text-muted-foreground">
                {notes.length}/{NOTES_MAX}
              </span>
            </div>
            <Textarea
              id="cake-notes"
              value={notes}
              maxLength={NOTES_MAX}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Theme, colours, number candle, less sugar, allergies…"
              rows={3}
            />
          </div>
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 bg-cream px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-12px_24px_-18px_rgb(59_36_24/0.4)] sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-full border border-cocoa/15 bg-blush/35">
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full hover:bg-muted disabled:opacity-40"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="size-4" />
            </button>
            <span className="tabular w-8 text-center font-medium" aria-live="polite" aria-label={`Quantity ${qty}`}>
              {qty}
            </span>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full hover:bg-muted disabled:opacity-40"
              onClick={() => setQty((q) => Math.min(20, q + 1))}
              disabled={qty >= 20}
              aria-label="Increase quantity"
            >
              <Plus className="size-4" />
            </button>
          </div>
          <Button size="lg" className="h-13 flex-1 text-base font-semibold" onClick={onAdd} disabled={!("line" in priced)}>
            Add to cart
            <span className="tabular opacity-60" aria-hidden>
              ·
            </span>
            <span className="tabular relative inline-grid overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={"line" in priced && priced.line ? priced.line.lineTotal : "x"}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                >
                  {"line" in priced && priced.line ? formatINR(priced.line.lineTotal) : "—"}
                </motion.span>
              </AnimatePresence>
            </span>
          </Button>
        </div>
        {"error" in priced && <p className="mt-2 text-sm text-destructive" role="alert">{priced.error}</p>}
      </div>
    </div>
  );
}
