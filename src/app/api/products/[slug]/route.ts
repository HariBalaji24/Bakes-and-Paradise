import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { getProductBySlug } from "@/lib/catalog";

export const GET = route<RouteContext<"/api/products/[slug]">>(async (_req, ctx) => {
  const { slug } = await ctx.params;
  const product = await getProductBySlug(slug);
  if (!product) throw new ApiError(404, "Product not found", "NOT_FOUND");
  return NextResponse.json({ product });
});
