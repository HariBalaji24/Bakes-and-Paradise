import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductCustomizer } from "@/components/product/product-customizer";
import { getProductBySlug } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { site } from "@/config/site";
import { cakeTheme } from "@/lib/cake-theme";
import { PipedRule } from "@/components/piping";

export const revalidate = 300;

export async function generateMetadata(props: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: { title: `${product.name} | ${site.name}`, description: product.description, images: product.images.slice(0, 1) },
  };
}

export default async function ProductPage(props: PageProps<"/product/[slug]">) {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((i) => new URL(i, site.url).toString()),
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (product.basePrice / 100).toFixed(0),
      availability: "https://schema.org/InStock",
      url: `${site.url}/product/${product.slug}`,
    },
  };

  const theme = cakeTheme(product.name);

  return (
    <div className="relative">
      {/* Flavour wash behind the top of the page */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[420px]" style={{ backgroundImage: `linear-gradient(180deg, ${theme.chip}, transparent)` }} />
    <div className="relative mx-auto max-w-7xl px-5 pt-28 pb-24 sm:px-8 sm:pt-32">
      <Link href={`/menu?category=${product.category.slug}`} className="pipe-link inline-flex items-center gap-1 py-2 text-sm font-medium text-cocoa-soft hover:text-cocoa">
        <ChevronLeft className="size-4" /> {product.category.name}
      </Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery
          images={product.images}
          name={product.name}
          price={`From ${formatINR(product.basePrice)}`}
          tagline={product.subcategory ? `${product.subcategory} · ${product.isEggless ? "Eggless" : "Freshly baked"}` : product.category.name}
        />
        <div>
          <div className="flex flex-wrap gap-2">
            {product.isBestseller && <span className="rounded-full bg-cocoa px-3 py-1 text-xs font-semibold text-cream">Bestseller</span>}
            {product.isEggless && <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: theme.chip }}>Eggless</span>}
            {product.subcategory && <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: theme.chip }}>{product.subcategory}</span>}
          </div>
          <h1 className="mt-5 text-5xl leading-[0.98] font-semibold tracking-[-0.03em] sm:text-7xl">{product.name}</h1>
          <p className="tabular mt-4 flex items-baseline gap-2">
            <span className="text-cocoa-soft">From</span>
            <span className="font-display text-3xl font-semibold" style={{ color: theme.text }}>
              {formatINR(product.basePrice)}
            </span>
          </p>
          <p className="mt-5 text-lg leading-relaxed text-cocoa-soft">{product.description}</p>
          <PipedRule color={theme.accent} className="mt-8" />
          <div className="mt-8">
            <ProductCustomizer product={product} />
          </div>
        </div>
      </div>
    </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
