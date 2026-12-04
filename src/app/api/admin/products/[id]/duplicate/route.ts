import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { ApiError, route } from "@/lib/api";
import { db } from "@/lib/db";

type Ctx = RouteContext<"/api/admin/products/[id]/duplicate">;

// Copies a product with its options. The copy starts hidden so it can be edited before going live.
export const POST = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const src = await db.product.findUnique({ where: { id }, include: { options: { orderBy: { sortOrder: "asc" } } } });
  if (!src) throw new ApiError(404, "Product not found", "NOT_FOUND");

  let slug = `${src.slug}-copy`;
  for (let n = 2; await db.product.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${src.slug}-copy-${n}`;

  const product = await db.product.create({
    data: {
      name: `${src.name} (copy)`,
      slug,
      description: src.description,
      subcategory: src.subcategory,
      basePrice: src.basePrice,
      images: src.images,
      isEggless: src.isEggless,
      isBestseller: false,
      isAvailable: false,
      allowsMessage: src.allowsMessage,
      sortOrder: src.sortOrder + 1,
      categoryId: src.categoryId,
      options: {
        create: src.options.map((o) => ({
          type: o.type,
          label: o.label,
          priceDelta: o.priceDelta,
          multiplier: o.multiplier,
          isMulti: o.isMulti,
          isDefault: o.isDefault,
          sortOrder: o.sortOrder,
        })),
      },
    },
    select: { id: true },
  });
  revalidatePath("/admin/products");
  return NextResponse.json({ product }, { status: 201 });
});
