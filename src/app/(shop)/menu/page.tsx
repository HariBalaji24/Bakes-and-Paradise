import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuBrowser } from "@/components/menu/menu-browser";
import { getCategories } from "@/lib/catalog";
import { ProductCardSkeleton } from "@/components/product-card";
import { PageBand } from "@/components/piping";

export const metadata: Metadata = {
  title: "Menu",
  description: "Birthday cakes, brownies, tea cakes, bento cakes, jar cakes, cake pops and tiramisu. Eggless options available.",
  alternates: { canonical: "/menu" },
};

export const revalidate = 300;

export default async function MenuPage() {
  const categories = await getCategories().catch(() => []);
  return (
    <div>
      <PageBand title="The menu" intro="Every item is baked to order. Prices shown are where each one starts; customise to see yours." />
      <Suspense
        fallback={
          <div className="mx-auto mt-10 grid max-w-7xl gap-6 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <MenuBrowser categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />
      </Suspense>
    </div>
  );
}
