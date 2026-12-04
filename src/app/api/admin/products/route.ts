import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { ApiError, parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { productInputSchema } from "@/lib/validators";

export const GET = route(async () => {
  await requireAdmin();
  const products = await db.product.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    include: { category: { select: { name: true, slug: true } }, options: { orderBy: { sortOrder: "asc" } } },
  });
  return NextResponse.json({ products });
});

export const POST = route(async (req) => {
  await requireAdmin();
  const { options, ...data } = await parseJson(req, productInputSchema);
  const slug = data.slug ?? slugify(data.name);
  if (await db.product.findUnique({ where: { slug } })) throw new ApiError(409, "A product with this URL slug already exists", "SLUG_TAKEN");
  const product = await db.product.create({
    data: {
      ...data,
      slug,
      options: { create: options.map((o, i) => ({ ...o, sortOrder: i })) },
    },
    include: { options: true },
  });
  revalidatePath("/", "layout");
  return NextResponse.json({ product }, { status: 201 });
});
