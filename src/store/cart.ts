"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  key: string; // product + options + message + notes, so identical configs merge
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  optionIds: string[];
  optionLabels: { type: string; label: string }[];
  message?: string;
  notes?: string;
  quantity: number;
  unitPrice: number; // display only; the server recalculates
};

type CartState = {
  items: CartItem[];
  open: boolean;
  couponCode: string | null;
  add: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setCoupon: (code: string | null) => void;
};

const keyOf = (i: Omit<CartItem, "key">) =>
  [i.productId, [...i.optionIds].sort().join("."), i.message ?? "", i.notes ?? ""].join("|");

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      couponCode: null,
      add: (item) =>
        set((s) => {
          const key = keyOf(item);
          const existing = s.items.find((i) => i.key === key);
          const items = existing
            ? s.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(20, i.quantity + item.quantity), unitPrice: item.unitPrice } : i))
            : [...s.items, { ...item, key }];
          return { items, open: true };
        }),
      setQty: (key, qty) =>
        set((s) => ({
          items: qty <= 0 ? s.items.filter((i) => i.key !== key) : s.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(20, qty) } : i)),
        })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [], couponCode: null }),
      setOpen: (open) => set({ open }),
      setCoupon: (couponCode) => set({ couponCode }),
    }),
    {
      name: "cake-studio-cart",
      version: 1,
      partialize: (s) => ({ items: s.items, couponCode: s.couponCode }),
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);

/** The only cart data sent to the server: IDs, options and quantities. */
export const toCartLines = (items: CartItem[]) =>
  items.map((i) => ({ productId: i.productId, optionIds: i.optionIds, quantity: i.quantity, message: i.message, notes: i.notes }));
