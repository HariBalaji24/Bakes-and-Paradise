import { after, NextResponse } from "next/server";
import { ApiError, parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { markPaymentPaid, toNotice } from "@/lib/orders";
import { notifyOrderPlaced } from "@/lib/notify";
import { verifyCheckoutSignature } from "@/lib/payment-signature";
import { rateLimit } from "@/lib/rate-limit";
import { verifyPaymentSchema } from "@/lib/validators";

// Called by the browser after Razorpay Checkout succeeds.
// The webhook is the source of truth; this just confirms faster.
export const POST = route(async (req) => {
  await rateLimit(req, "checkout");
  const body = await parseJson(req, verifyPaymentSchema);

  const valid = verifyCheckoutSignature({
    razorpayOrderId: body.razorpay_order_id,
    razorpayPaymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
    keySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  });
  if (!valid) throw new ApiError(400, "Payment verification failed. If money was deducted, it will be confirmed automatically.", "BAD_SIGNATURE");

  const confirmed = await markPaymentPaid({
    razorpayOrderId: body.razorpay_order_id,
    razorpayPaymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
  });
  if (confirmed) after(() => notifyOrderPlaced(toNotice(confirmed)));

  const payment = await db.payment.findUnique({
    where: { razorpayOrderId: body.razorpay_order_id },
    select: { order: { select: { orderNumber: true } } },
  });
  return NextResponse.json({ ok: true, orderNumber: payment?.order.orderNumber });
});
