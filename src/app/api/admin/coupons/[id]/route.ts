import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { couponInputSchema } from "@/lib/validators";

type Ctx = RouteContext<"/api/admin/coupons/[id]">;

export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const data = await parseJson(req, couponInputSchema);
  const coupon = await db.coupon.update({ where: { id }, data });
  return NextResponse.json({ coupon });
});

export const DELETE = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  await db.coupon.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
