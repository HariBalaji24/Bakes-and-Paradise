"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type WishlistState = {
  slugs: string[];
  toggle: (slug: string) => boolean;
  has: (slug: string) => boolean;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      slugs: [],
      toggle: (slug) => {
        const on = !get().slugs.includes(slug);
        set((s) => ({ slugs: on ? [...s.slugs, slug] : s.slugs.filter((x) => x !== slug) }));
        return on;
      },
      has: (slug) => get().slugs.includes(slug),
    }),
    { name: "cake-studio-wishlist" },
  ),
);
