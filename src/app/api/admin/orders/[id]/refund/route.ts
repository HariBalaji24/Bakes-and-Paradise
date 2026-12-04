import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/auth";
import { ApiError, parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { refundPayment } from "@/lib/razorpay";
import { updateOrderStatus } from "@/lib/orders";

const bodySchema = z.object({
  amount: z.number().int().min(100).optional(), // paise; omit for a full refund
  cancelOrder: z.boolean().default(true),
  reason: z.string().trim().max(200).optional(),
});

// Issues a Razorpay refund for the order's captured payment.
export const POST = route<RouteContext<"/api/admin/orders/[id]/refund">>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const { amount, cancelOrder, reason } = await parseJson(req, bodySchema);

  const payment = await db.payment.findFirst({ where: { orderId: id, status: "PAID", method: "ONLINE" } });
  if (!payment?.razorpayPaymentId) throw new ApiError(409, "This order has no captured online payment to refund", "NO_PAYMENT");
  const refundAmount = amount ?? payment.amount;
  if (refundAmount > payment.amount) throw new ApiError(422, "Refund can't be more than the amount paid", "BAD_AMOUNT");

  const order = await db.order.findUniqueOrThrow({ where: { id }, select: { orderNumber: true } });
  const refund = await refundPayment(payment.razorpayPaymentId, refundAmount, {
    orderNumber: order.orderNumber,
    reason: reason ?? "Refund by bakery",
  });

  await db.$transaction([
    db.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED", razorpayRefundId: refund.id } }),
    db.order.update({ where: { id }, data: { paymentStatus: "REFUNDED" } }),
  ]);
  if (cancelOrder) await updateOrderStatus(id, "CANCELLED", reason ?? "Refunded");

  return NextResponse.json({ ok: true, refundId: refund.id, amount: refundAmount });
});
