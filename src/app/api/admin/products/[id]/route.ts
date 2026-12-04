import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { ApiError, route } from "@/lib/api";
import { db } from "@/lib/db";
import { productInputSchema } from "@/lib/validators";

type Ctx = RouteContext<"/api/admin/products/[id]">;

export const GET = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const product = await db.product.findUnique({ where: { id }, include: { options: { orderBy: { sortOrder: "asc" } } } });
  if (!product) throw new ApiError(404, "Product not found", "NOT_FOUND");
  return NextResponse.json({ product });
});

// Full or partial update. If `options` is sent, the option list is replaced.
// Past orders are unaffected because order items store a snapshot.
export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const raw = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw || typeof raw !== "object") throw new ApiError(400, "Request body must be JSON", "BAD_JSON");
  const parsed = productInputSchema.partial().parse(raw);
  // Only touch fields the client actually sent; schema defaults must not overwrite other fields.
  const sent = Object.fromEntries(Object.entries(parsed).filter(([k]) => k in raw)) as typeof parsed;
  const { options, ...data } = sent;
  if (data.slug) {
    const clash = await db.product.findFirst({ where: { slug: data.slug, NOT: { id } }, select: { id: true } });
    if (clash) throw new ApiError(409, "A product with this URL slug already exists", "SLUG_TAKEN");
  }
  const product = await db.$transaction(async (tx) => {
    if (options) {
      await tx.productOption.deleteMany({ where: { productId: id } });
      await tx.productOption.createMany({ data: options.map((o, i) => ({ ...o, productId: id, sortOrder: i })) });
    }
    return tx.product.update({ where: { id }, data, include: { options: { orderBy: { sortOrder: "asc" } } } });
  });
  revalidatePath("/", "layout");
  return NextResponse.json({ product });
});

// Products that appear in orders are hidden instead of deleted, keeping order history intact.
export const DELETE = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const used = await db.orderItem.count({ where: { productId: id } });
  if (used > 0) {
    await db.product.update({ where: { id }, data: { isAvailable: false } });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, archived: true });
  }
  await db.product.delete({ where: { id } });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, deleted: true });
});
