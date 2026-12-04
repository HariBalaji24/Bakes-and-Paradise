import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { db } from "@/lib/db";
import { cancelStaleUnpaidOrders, publicOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { trackSchema } from "@/lib/validators";

// GET /api/orders/track?orderNumber=CS-2026-000123&phone=9876543210
export const GET = route(async (req) => {
  await rateLimit(req, "track");
  const sp = new URL(req.url).searchParams;
  const { orderNumber, phone } = trackSchema.parse({ orderNumber: sp.get("orderNumber") ?? "", phone: sp.get("phone") ?? "" });
  await cancelStaleUnpaidOrders();
  const order = await db.order.findUnique({ where: { orderNumber }, include: { items: true } });
  // Same message for "not found" and "wrong phone", so order numbers can't be probed.
  if (!order || order.phone !== phone)
    throw new ApiError(404, "We couldn't find an order with that ID and phone number", "NOT_FOUND");
  return NextResponse.json({ order: publicOrder(order) }, { headers: { "Cache-Control": "no-store" } });
});
