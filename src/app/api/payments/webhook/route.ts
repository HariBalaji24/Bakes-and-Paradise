import { after, NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { db } from "@/lib/db";
import { markPaymentFailed, markPaymentPaid, markRefunded, toNotice } from "@/lib/orders";
import { notifyOrderPlaced } from "@/lib/notify";
import { verifyWebhookSignature } from "@/lib/payment-signature";

type RazorpayWebhook = {
  event: string;
  payload: {
    payment?: { entity: { id: string; order_id: string; amount: number; status: string; error_description?: string | null } };
    refund?: { entity: { id: string; payment_id: string } };
  };
};

// Razorpay -> POST /api/payments/webhook
// Source of truth for payments. Confirms orders even if the customer closed the browser.
// Events: payment.captured, payment.failed, refund.processed. Safe against duplicate deliveries.
export const POST = route(async (req) => {
  const raw = await req.text(); // raw body is required for the signature check
  const signature = req.headers.get("x-razorpay-signature");
  if (!verifyWebhookSignature(raw, signature, process.env.RAZORPAY_WEBHOOK_SECRET ?? ""))
    throw new ApiError(400, "Invalid webhook signature", "BAD_SIGNATURE");

  const body = JSON.parse(raw) as RazorpayWebhook;
  const eventId = req.headers.get("x-razorpay-event-id");

  if (eventId && (await db.webhookEvent.findUnique({ where: { id: eventId } })))
    return NextResponse.json({ ok: true, duplicate: true });

  const payment = body.payload.payment?.entity;
  switch (body.event) {
    case "payment.captured": {
      if (!payment) break;
      const known = await db.payment.findUnique({ where: { razorpayOrderId: payment.order_id }, select: { id: true } });
      if (!known) break; // payment for something this shop didn't create
      const confirmed = await markPaymentPaid({
        razorpayOrderId: payment.order_id,
        razorpayPaymentId: payment.id,
        amount: payment.amount,
      });
      if (confirmed) after(() => notifyOrderPlaced(toNotice(confirmed)));
      break;
    }
    case "payment.failed": {
      if (payment) await markPaymentFailed(payment.order_id, payment.error_description ?? "Payment failed", payment.id);
      break;
    }
    case "refund.processed": {
      const refund = body.payload.refund?.entity;
      if (refund) await markRefunded(refund.payment_id, refund.id);
      break;
    }
    default:
      break; // acknowledge events we don't use
  }

  if (eventId) await db.webhookEvent.upsert({ where: { id: eventId }, create: { id: eventId, event: body.event }, update: {} });
  return NextResponse.json({ ok: true });
});
