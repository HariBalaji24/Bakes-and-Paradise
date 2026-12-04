import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { cancelStaleUnpaidOrders, startOnlinePayment } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { phoneSchema } from "@/lib/validators";

// Starts a fresh Razorpay payment for an unpaid ONLINE order. Phone proves ownership.
export const POST = route<RouteContext<"/api/orders/[orderNumber]/retry">>(async (req, ctx) => {
  await rateLimit(req, "checkout");
  const { orderNumber } = await ctx.params;
  const { phone } = await parseJson(req, z.object({ phone: phoneSchema }));
  await cancelStaleUnpaidOrders();
  const order = await db.order.findUnique({ where: { orderNumber: orderNumber.toUpperCase() } });
  if (!order || order.phone !== phone) throw new ApiError(404, "Order not found", "NOT_FOUND");
  const payment = await startOnlinePayment(order.id);
  return NextResponse.json({ payment });
});
