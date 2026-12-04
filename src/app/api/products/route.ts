import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/lib/api";
import { listProducts } from "@/lib/catalog";
import { rateLimit } from "@/lib/rate-limit";

const bool = z.enum(["true", "false", "1", "0"]).transform((v) => v === "true" || v === "1").optional();

const querySchema = z.object({
  category: z.string().max(60).optional(),
  q: z.string().trim().max(60).optional(),
  eggless: bool,
  bestseller: bool,
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["popular", "price-asc", "price-desc", "name"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

// GET /api/products?category=brownies&q=nutella&eggless=true&minPrice=50000&sort=price-asc&page=1
export const GET = route(async (req) => {
  await rateLimit(req, "public");
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const query = querySchema.parse(params);
  const result = await listProducts(query);
  return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" } });
});
