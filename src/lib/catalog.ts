import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

const productInclude = {
  category: { select: { slug: true, name: true } },
  options: { orderBy: [{ sortOrder: "asc" }] },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function toProductDTO(p: ProductRow) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    subcategory: p.subcategory,
    basePrice: p.basePrice,
    images: p.images,
    isEggless: p.isEggless,
    isBestseller: p.isBestseller,
    isAvailable: p.isAvailable,
    allowsMessage: p.allowsMessage,
    category: p.category,
    options: p.options.map((o) => ({
      id: o.id,
      type: o.type,
      label: o.label,
      priceDelta: o.priceDelta,
      multiplier: Number(o.multiplier),
      isMulti: o.isMulti,
      isDefault: o.isDefault,
    })),
  };
}

export type ProductDTO = ReturnType<typeof toProductDTO>;

export async function getCategories() {
  return db.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, description: true, imageUrl: true, _count: { select: { products: { where: { isAvailable: true } } } } },
  });
}

export type ProductQuery = {
  category?: string;
  q?: string;
  eggless?: boolean;
  bestseller?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: "popular" | "price-asc" | "price-desc" | "name";
  page?: number;
  pageSize?: number;
};

export async function listProducts(query: ProductQuery = {}) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 60));
  const where: Prisma.ProductWhereInput = {
    isAvailable: true,
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.eggless ? { isEggless: true } : {}),
    ...(query.bestseller ? { isBestseller: true } : {}),
    ...(query.minPrice !== undefined || query.maxPrice !== undefined
      ? { basePrice: { gte: query.minPrice, lte: query.maxPrice } }
      : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { description: { contains: query.q, mode: "insensitive" } },
            { subcategory: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "price-asc"
      ? [{ basePrice: "asc" }]
      : query.sort === "price-desc"
        ? [{ basePrice: "desc" }]
        : query.sort === "name"
          ? [{ name: "asc" }]
          : [{ category: { sortOrder: "asc" } }, { isBestseller: "desc" }, { sortOrder: "asc" }];

  const [items, total] = await Promise.all([
    db.product.findMany({ where, orderBy, include: productInclude, skip: (page - 1) * pageSize, take: pageSize }),
    db.product.count({ where }),
  ]);
  return { items: items.map(toProductDTO), total, page, pageSize, pages: Math.ceil(total / pageSize) };
}

export async function getProductBySlug(slug: string) {
  const p = await db.product.findUnique({ where: { slug }, include: productInclude });
  return p && p.isAvailable ? toProductDTO(p) : null;
}

export async function getBestsellers(limit = 10) {
  const items = await db.product.findMany({
    where: { isAvailable: true, isBestseller: true },
    include: productInclude,
    orderBy: { sortOrder: "asc" },
    take: limit,
  });
  return items.map(toProductDTO);
}
