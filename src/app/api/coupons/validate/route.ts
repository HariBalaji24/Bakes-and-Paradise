import { NextResponse } from "next/server";
import { ApiError, parseJson, route } from "@/lib/api";
import { findCoupon, quoteCart } from "@/lib/orders";
import { couponDiscount } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { couponValidateSchema } from "@/lib/validators";

// Checks a coupon against the cart. Pass `items` so the subtotal is computed server-side.
export const POST = route(async (req) => {
  await rateLimit(req, "track");
  const { code, items, subtotal } = await parseJson(req, couponValidateSchema);
  const coupon = await findCoupon(code);
  if (!coupon) throw new ApiError(404, "This coupon code is not valid", "BAD_COUPON");

  const base = items?.length ? (await quoteCart({ items, fulfilment: "PICKUP" })).subtotal : (subtotal ?? 0);
  const { discount, error } = couponDiscount(coupon, base);
  if (error) throw new ApiError(422, error, "BAD_COUPON");
  return NextResponse.json({ code: coupon.code, discount, type: coupon.type, value: coupon.value });
});
