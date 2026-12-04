"use client";
// TEMPORARY test harness, delete after use.
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PromoStudio } from "@/components/admin/promo-studio";

export default function Page() {
  const [qc] = useState(() => {
    const c = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    c.setQueryData(["admin", "products"], {
      products: [{ id: "p1", name: "Strawberry Cream Cake", slug: "strawberry", subcategory: "Classic", description: "Fresh strawberries folded into whipped cream. Light and fruity.", basePrice: 650, images: ["/images/menu/strawberry.webp", "/images/menu/black-forest.webp"], isEggless: true, category: { name: "Birthday Cakes" } }],
    });
    return c;
  });
  return <QueryClientProvider client={qc}><div className="p-8"><PromoStudio /></div></QueryClientProvider>;
}
