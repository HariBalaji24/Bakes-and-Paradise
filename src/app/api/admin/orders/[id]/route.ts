import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { ApiError, parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { updateOrderStatus } from "@/lib/orders";
import { orderStatusSchema } from "@/lib/validators";

type Ctx = RouteContext<"/api/admin/orders/[id]">;

export const GET = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, payments: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");
  return NextResponse.json({ order });
});

export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const { status, note } = await parseJson(req, orderStatusSchema);
  const order = await updateOrderStatus(id, status, note);
  return NextResponse.json({ order });
});
