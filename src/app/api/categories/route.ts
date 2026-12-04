import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getCategories } from "@/lib/catalog";

export const GET = route(async () => {
  const categories = await getCategories();
  return NextResponse.json({ categories }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
});
