import "server-only";
import Razorpay from "razorpay";

let client: Razorpay | null = null;

export function razorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function getRazorpay() {
  if (!razorpayConfigured()) throw new Error("Razorpay keys are not configured");
  client ??= new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
  return client;
}

/** E2E tests only: fake Razorpay's server API. Can never be on in production. */
const MOCK = process.env.RAZORPAY_MOCK === "1" && process.env.NODE_ENV !== "production";

export async function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  if (MOCK) return { id: `order_mock_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`, amount: amountPaise, receipt, notes };
  const order = await getRazorpay().orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt,
    notes,
  });
  return order;
}

export async function refundPayment(paymentId: string, amountPaise: number, notes: Record<string, string>) {
  return getRazorpay().payments.refund(paymentId, { amount: amountPaise, notes });
}
