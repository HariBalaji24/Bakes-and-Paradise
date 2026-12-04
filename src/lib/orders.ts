import "server-only";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import {
  buildQuote,
  validateDeliveryDate,
  type CartLineInput,
  type CouponLike,
  type PricingProduct,
  type Quote,
} from "@/lib/pricing";
import { createRazorpayOrder, razorpayConfigured } from "@/lib/razorpay";
import type { CheckoutInput } from "@/lib/validators";
import type { OrderNotice } from "@/lib/notify";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";

export const UNPAID_TIMEOUT_MINUTES = 30;

export type HistoryEntry = { status: OrderStatus; at: string; note?: string };

export function formatOrderNumber(seq: number, date = new Date()) {
  return `CS-${date.getFullYear()}-${String(seq).padStart(6, "0")}`;
}

async function loadPricingProducts(ids: string[]): Promise<PricingProduct[]> {
  const products = await db.product.findMany({
    where: { id: { in: [...new Set(ids)] } },
    include: { options: true },
  });
  return products.map((p) => ({
    id: p.id,
    name: p.name,
    basePrice: p.basePrice,
    isAvailable: p.isAvailable,
    allowsMessage: p.allowsMessage,
    images: p.images,
    options: p.options.map((o) => ({
      id: o.id,
      type: o.type,
      label: o.label,
      priceDelta: o.priceDelta,
      multiplier: Number(o.multiplier),
      isMulti: o.isMulti,
    })),
  }));
}

export async function findCoupon(code?: string | null): Promise<CouponLike | null> {
  if (!code) return null;
  const c = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  return c;
}

export async function quoteCart(input: {
  items: CartLineInput[];
  fulfilment: "DELIVERY" | "PICKUP";
  couponCode?: string | null;
}): Promise<Quote> {
  const [products, coupon, settings] = await Promise.all([
    loadPricingProducts(input.items.map((i) => i.productId)),
    findCoupon(input.couponCode),
    getSettings(),
  ]);
  const quote = buildQuote({ products, lines: input.items, fulfilment: input.fulfilment, coupon, settings });
  if (input.couponCode && !coupon) quote.couponError = "This coupon code is not valid";
  return quote;
}

function pushHistory(current: Prisma.JsonValue, status: OrderStatus, note?: string): HistoryEntry[] {
  const list = Array.isArray(current) ? (current as unknown as HistoryEntry[]) : [];
  return [...list, { status, at: new Date().toISOString(), ...(note ? { note } : {}) }];
}

/** `customerId` links the order to a signed-in customer (null for guest checkout). */
export async function createOrder(input: CheckoutInput, customerId: string | null = null) {
  const settings = await getSettings();
  if (!settings.acceptingOrders) throw new ApiError(409, "We're not taking new orders right now. Please message us on WhatsApp.", "CLOSED");
  const dateError = validateDeliveryDate(input.deliveryDate, settings);
  if (dateError) throw new ApiError(422, dateError, "BAD_DATE", { deliveryDate: dateError });
  if (!settings.timeSlots.includes(input.timeSlot)) throw new ApiError(422, "Choose a valid time slot", "BAD_SLOT");
  if (input.paymentMethod === "ONLINE" && !razorpayConfigured())
    throw new ApiError(503, "Online payment is unavailable right now. Please choose Cash on Delivery.", "PAYMENTS_DOWN");

  const quote = await quoteCart(input);
  if (input.couponCode && quote.couponError) throw new ApiError(422, quote.couponError, "BAD_COUPON", { couponCode: quote.couponError });

  const isCod = input.paymentMethod === "COD";
  const delivery = input.fulfilment === "DELIVERY";
  const initialStatus: OrderStatus = isCod ? "CONFIRMED" : "PENDING";

  const order = await db.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: `TMP-${crypto.randomUUID()}`,
        status: initialStatus,
        paymentMethod: input.paymentMethod,
        paymentStatus: isCod ? "COD" : "PENDING",
        fulfilment: input.fulfilment,
        customerName: input.customerName,
        customerId,
        phone: input.phone,
        email: input.email ?? null,
        addressLine: delivery ? input.addressLine : null,
        landmark: delivery ? input.landmark : null,
        city: delivery ? input.city : null,
        pincode: delivery ? input.pincode : null,
        deliveryDate: new Date(`${input.deliveryDate}T00:00:00Z`),
        timeSlot: input.timeSlot,
        notes: input.notes ?? null,
        couponCode: quote.couponCode,
        subtotal: quote.subtotal,
        discount: quote.discount,
        deliveryFee: quote.deliveryFee,
        total: quote.total,
        statusHistory: pushHistory([], initialStatus, isCod ? "Cash on Delivery order" : "Awaiting payment"),
        items: {
          create: quote.lines.map((l) => ({
            productId: l.productId,
            name: l.name,
            imageUrl: l.imageUrl,
            options: l.options,
            message: l.message,
            notes: l.notes,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            lineTotal: l.lineTotal,
          })),
        },
        payments: isCod ? { create: { method: "COD", status: "COD", amount: quote.total } } : undefined,
      },
    });
    const updated = await tx.order.update({
      where: { id: created.id },
      data: { orderNumber: formatOrderNumber(created.seq, created.createdAt) },
      include: { items: true },
    });
    if (isCod && quote.couponCode) {
      await tx.coupon.update({ where: { code: quote.couponCode }, data: { usedCount: { increment: 1 } } });
    }
    return updated;
  });

  const payment = isCod ? null : await startOnlinePayment(order.id);
  return { order, payment };
}

/** Creates a Razorpay order for an unpaid ONLINE order (first attempt or a retry). */
export async function startOnlinePayment(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");
  if (order.paymentMethod !== "ONLINE") throw new ApiError(409, "This order is Cash on Delivery", "NOT_ONLINE");
  if (order.paymentStatus === "PAID") throw new ApiError(409, "This order is already paid", "ALREADY_PAID");
  if (order.status === "CANCELLED")
    throw new ApiError(409, "This order was cancelled because payment wasn't completed in time. Please place a new order.", "CANCELLED");

  const rp = await createRazorpayOrder(order.total, order.orderNumber, { orderNumber: order.orderNumber, phone: order.phone });
  await db.payment.create({
    data: { orderId: order.id, method: "ONLINE", status: "PENDING", amount: order.total, razorpayOrderId: rp.id },
  });
  return {
    keyId: process.env.RAZORPAY_KEY_ID!,
    razorpayOrderId: rp.id,
    amount: order.total,
    currency: "INR",
    orderNumber: order.orderNumber,
    prefill: { name: order.customerName, contact: `+91${order.phone}`, email: order.email ?? undefined },
  };
}

/**
 * Marks a Razorpay payment as captured. Safe to call many times (browser
 * verify + webhook retries): only the first call changes anything.
 * Returns the order when this call confirmed it, else null.
 */
export async function markPaymentPaid(args: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature?: string;
  amount?: number;
}) {
  return db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { razorpayOrderId: args.razorpayOrderId }, include: { order: true } });
    if (!payment) throw new ApiError(404, "Payment not found", "NOT_FOUND");
    if (args.amount !== undefined && args.amount !== payment.amount) {
      console.error(`[payments] amount mismatch for ${args.razorpayOrderId}: got ${args.amount}, expected ${payment.amount}`);
      throw new ApiError(409, "Payment amount mismatch", "AMOUNT_MISMATCH");
    }

    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: {
        status: "PAID",
        razorpayPaymentId: args.razorpayPaymentId,
        ...(args.signature ? { razorpaySignature: args.signature } : {}),
        failureReason: null,
      },
    });
    if (changed.count === 0) return null; // already processed

    const order = payment.order;
    const wasCancelled = order.status === "CANCELLED";
    const nextStatus: OrderStatus = order.status === "PENDING" || wasCancelled ? "CONFIRMED" : order.status;
    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PAID",
        status: nextStatus,
        cancelledReason: wasCancelled ? null : order.cancelledReason,
        statusHistory:
          nextStatus !== order.status
            ? pushHistory(order.statusHistory, nextStatus, wasCancelled ? "Payment received after auto-cancel" : "Payment received")
            : order.statusHistory ?? [],
      },
      include: { items: true },
    });
    if (updated.couponCode) {
      await tx.coupon.updateMany({ where: { code: updated.couponCode }, data: { usedCount: { increment: 1 } } });
    }
    return updated;
  });
}

export async function markPaymentFailed(razorpayOrderId: string, reason: string, razorpayPaymentId?: string) {
  const payment = await db.payment.findUnique({ where: { razorpayOrderId } });
  if (!payment || payment.status !== "PENDING") return;
  await db.$transaction([
    db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", failureReason: reason.slice(0, 300), razorpayPaymentId: razorpayPaymentId ?? undefined },
    }),
    db.order.updateMany({ where: { id: payment.orderId, paymentStatus: "PENDING" }, data: { paymentStatus: "FAILED" } }),
  ]);
}

export async function markRefunded(razorpayPaymentId: string, refundId: string) {
  const payment = await db.payment.findUnique({ where: { razorpayPaymentId } });
  if (!payment || payment.status === "REFUNDED") return;
  await db.$transaction([
    db.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED", razorpayRefundId: refundId } }),
    db.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "REFUNDED" } }),
  ]);
}

/** Cancels ONLINE orders that stayed unpaid past the timeout. Runs from cron and lazily on reads. */
export async function cancelStaleUnpaidOrders(now = new Date()) {
  const cutoff = new Date(now.getTime() - UNPAID_TIMEOUT_MINUTES * 60_000);
  const stale = await db.order.findMany({
    where: { paymentMethod: "ONLINE", status: "PENDING", paymentStatus: { in: ["PENDING", "FAILED"] }, createdAt: { lt: cutoff } },
    select: { id: true, statusHistory: true },
    take: 200,
  });
  for (const o of stale) {
    await db.$transaction([
      db.order.updateMany({
        where: { id: o.id, status: "PENDING", paymentStatus: { not: "PAID" } },
        data: {
          status: "CANCELLED",
          cancelledReason: `Payment not completed within ${UNPAID_TIMEOUT_MINUTES} minutes`,
          statusHistory: pushHistory(o.statusHistory, "CANCELLED", "Auto-cancelled: unpaid"),
        },
      }),
      db.payment.updateMany({ where: { orderId: o.id, status: "PENDING" }, data: { status: "FAILED", failureReason: "Expired" } }),
    ]);
  }
  return stale.length;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus, note?: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");
  if (order.status === status) return order;
  return db.order.update({
    where: { id: orderId },
    data: {
      status,
      cancelledReason: status === "CANCELLED" ? note ?? "Cancelled by bakery" : null,
      statusHistory: pushHistory(order.statusHistory, status, note),
    },
  });
}

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export function toNotice(o: OrderWithItems): OrderNotice {
  return {
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    phone: o.phone,
    email: o.email,
    fulfilment: o.fulfilment,
    address: o.fulfilment === "DELIVERY" ? [o.addressLine, o.landmark, o.city, o.pincode].filter(Boolean).join(", ") : null,
    deliveryDate: o.deliveryDate.toISOString().slice(0, 10),
    timeSlot: o.timeSlot,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    notes: o.notes,
    items: o.items.map((i) => ({
      name: i.name,
      options: i.options as { type: string; label: string }[],
      message: i.message,
      notes: i.notes,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    subtotal: o.subtotal,
    discount: o.discount,
    deliveryFee: o.deliveryFee,
    total: o.total,
  };
}

/** Public view of an order: no internal IDs or payment secrets. */
export function publicOrder(o: OrderWithItems) {
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    fulfilment: o.fulfilment,
    customerName: o.customerName,
    deliveryDate: o.deliveryDate.toISOString().slice(0, 10),
    timeSlot: o.timeSlot,
    subtotal: o.subtotal,
    discount: o.discount,
    deliveryFee: o.deliveryFee,
    total: o.total,
    cancelledReason: o.cancelledReason,
    statusHistory: (o.statusHistory as unknown as HistoryEntry[]) ?? [],
    createdAt: o.createdAt.toISOString(),
    canRetryPayment: o.paymentMethod === "ONLINE" && o.status === "PENDING" && o.paymentStatus !== "PAID",
    items: o.items.map((i) => ({
      name: i.name,
      imageUrl: i.imageUrl,
      options: i.options as { type: string; label: string }[],
      message: i.message,
      notes: i.notes,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
  };
}

export type PublicOrder = ReturnType<typeof publicOrder>;
