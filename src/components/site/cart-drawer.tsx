"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { ProductImage } from "@/components/product-image";
import { cartSubtotal, useCart } from "@/store/cart";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useMounted } from "@/hooks/use-mounted";

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove } = useCart();
  const mounted = useMounted();
  const list = mounted ? items : [];
  const subtotal = cartSubtotal(list);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 bg-cream p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="font-display text-2xl font-semibold">Your order</SheetTitle>
          <SheetDescription className="sr-only">Items in your cart</SheetDescription>
        </SheetHeader>

        {list.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="font-display text-2xl">Nothing in the box yet</p>
            <p className="max-w-[28ch] text-muted-foreground">Pick a cake, a box of brownies, or something small to start.</p>
            <Link href="/menu" onClick={() => setOpen(false)} className={cn(buttonVariants(), "mt-2")}>
              Browse the menu
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-6">
              <AnimatePresence initial={false}>
                {list.map((item) => (
                  <motion.li
                    key={item.key}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
                    className="flex gap-4 py-5"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setOpen(false)}
                      className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-blush"
                    >
                      <ProductImage src={item.image} alt="" sizes="80px" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium leading-snug">{item.name}</p>
                        <p className="tabular shrink-0 font-medium">{formatINR(item.unitPrice * item.quantity)}</p>
                      </div>
                      <p className="mt-1 text-sm leading-snug text-muted-foreground">
                        {item.optionLabels.map((o) => o.label).join(" · ")}
                      </p>
                      {item.message && <p className="mt-1 text-sm text-muted-foreground">“{item.message}”</p>}
                      {item.notes && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">Note: {item.notes}</p>}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-input bg-card">
                          <button
                            type="button"
                            className="grid size-9 place-items-center rounded-full hover:bg-muted"
                            aria-label={`Decrease ${item.name}`}
                            onClick={() => setQty(item.key, item.quantity - 1)}
                          >
                            <Minus className="size-4" />
                          </button>
                          <span className="tabular w-7 text-center text-sm font-medium" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="grid size-9 place-items-center rounded-full hover:bg-muted"
                            aria-label={`Increase ${item.name}`}
                            onClick={() => setQty(item.key, item.quantity + 1)}
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(item.key)}
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm text-muted-foreground hover:text-cocoa"
                        >
                          <Trash2 className="size-4" /> Remove
                        </button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <div className="border-t border-border bg-card px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular font-display text-2xl font-semibold">{formatINR(subtotal)}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Delivery and coupons are worked out at checkout.</p>
              <Link
                href="/checkout"
                onClick={() => setOpen(false)}
                className={cn(buttonVariants({ size: "lg" }), "mt-4 w-full")}
              >
                Checkout
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
