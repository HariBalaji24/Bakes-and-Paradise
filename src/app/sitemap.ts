import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { site } from "@/config/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/menu", "/custom-cake", "/track", "/about", "/contact"].map((p) => ({
    url: `${site.url}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  const products = await db.product
    .findMany({ where: { isAvailable: true }, select: { slug: true, updatedAt: true } })
    .catch(() => []);
  return [
    ...pages,
    ...products.map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
