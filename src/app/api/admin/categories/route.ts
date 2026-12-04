import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = route(async () => {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } });
  return NextResponse.json({ categories });
});
