import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { ApiError, parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { couponInputSchema } from "@/lib/validators";

export const GET = route(async () => {
  await requireAdmin();
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ coupons });
});

export const POST = route(async (req) => {
  await requireAdmin();
  const data = await parseJson(req, couponInputSchema);
  if (await db.coupon.findUnique({ where: { code: data.code } })) throw new ApiError(409, "That code already exists", "CODE_TAKEN");
  const coupon = await db.coupon.create({ data });
  return NextResponse.json({ coupon }, { status: 201 });
});
