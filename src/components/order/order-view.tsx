"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, RotateCw } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/product-image";
import { WhatsAppIcon } from "@/components/site/icons";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { payWithRazorpay, type PaymentStart } from "@/lib/razorpay-client";
import { whatsappLink } from "@/config/site";
import { cn } from "@/lib/utils";
import type { PublicOrder } from "@/lib/orders";

const FLOW = [
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "BAKING", label: "Baking" },
  { status: "OUT_FOR_DELIVERY", label: "On its way" },
  { status: "DELIVERED", label: "Delivered" },
] as const;

const PAYMENT_LABEL: Record<string, string> = {
  PAID: "Paid online",
  COD: "Cash on delivery",
  PENDING: "Awaiting payment",
  FAILED: "Payment failed",
  REFUNDED: "Refunded",
};

function fmtDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function OrderView({ order, phone }: { order: PublicOrder; phone: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [paying, setPaying] = useState(false);

  const isPickup = order.fulfilment === "PICKUP";
  const flow = FLOW.map((s) => (s.status === "OUT_FOR_DELIVERY" && isPickup ? { ...s, label: "Ready for pickup" } : s)).map((s) =>
    s.status === "DELIVERED" && isPickup ? { ...s, label: "Picked up" } : s,
  );
  const reached = new Map(order.statusHistory.map((h) => [h.status, h.at]));
  const currentIdx = flow.findIndex((s) => s.status === order.status);

  const retry = async () => {
    setPaying(true);
    try {
      const { payment } = await api<{ payment: PaymentStart }>(`/api/orders/${order.orderNumber}/retry`, { method: "POST", json: { phone } });
      const outcome = await payWithRazorpay(payment);
      if (outcome === "paid") toast.success("Payment received. Thank you!");
      else if (outcome === "failed") toast.error("We couldn't confirm the payment yet. If money was deducted, it will update shortly.");
      await qc.invalidateQueries({ queryKey: ["order"] });
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't start the payment");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div>
        {order.status === "CANCELLED" ? (
          <div className="rounded-[2rem] bg-gold-soft p-6">
            <p className="font-display text-2xl font-semibold">This order was cancelled</p>
            {order.cancelledReason && <p className="mt-2">{order.cancelledReason}</p>}
            {order.paymentStatus === "REFUNDED" && <p className="mt-2">Your refund has been issued and should reach you in 5–7 working days.</p>}
          </div>
        ) : order.canRetryPayment ? (
          <div className="rounded-[2rem] bg-gold-soft p-6">
            <p className="font-display text-2xl font-semibold">Payment not completed</p>
            <p className="mt-2">
              Your order is saved but not confirmed until it’s paid. Unpaid orders are cancelled after 30 minutes.
            </p>
            <Button className="mt-5" onClick={retry} disabled={paying}>
              {paying ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />} Pay {formatINR(order.total)} now
            </Button>
          </div>
        ) : (
          <ol className="relative" aria-label="Order progress">
            {flow.map((s, i) => {
              const done = i <= currentIdx;
              const at = reached.get(s.status);
              return (
                <li key={s.status} className="relative flex gap-4 pb-8 last:pb-0">
                  {i < flow.length - 1 && (
                    <span className="absolute top-8 left-[15px] h-[calc(100%-2rem)] w-px bg-border" aria-hidden>
                      <motion.span
                        className="absolute inset-x-0 top-0 block bg-cocoa"
                        initial={{ height: 0 }}
                        animate={{ height: i < currentIdx ? "100%" : 0 }}
                        transition={{ duration: 0.7, delay: 0.15 * i, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </span>
                  )}
                  <span
                    className={cn(
                      "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 transition-colors",
                      done ? "border-cocoa bg-cocoa text-cream" : "border-input bg-cream",
                    )}
                  >
                    {done && <Check className="size-4" strokeWidth={2.5} />}
                  </span>
                  <div className="pt-0.5">
                    <p className={cn("font-medium", !done && "text-muted-foreground")}>
                      {s.label}
                      {i === currentIdx && <span className="sr-only"> (current)</span>}
                    </p>
                    {at && (
                      <p className="tabular text-sm text-muted-foreground">
                        {new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <dl className="mt-10 grid grid-cols-2 gap-6 text-[15px] sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted-foreground">{isPickup ? "Pickup" : "Delivery"}</dt>
            <dd className="mt-1 font-medium">{fmtDate(order.deliveryDate)}</dd>
            <dd className="tabular text-muted-foreground">{order.timeSlot}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Payment</dt>
            <dd className="mt-1 font-medium">{PAYMENT_LABEL[order.paymentStatus] ?? order.paymentStatus}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Questions?</dt>
            <dd className="mt-1">
              <a
                href={whatsappLink(`Hi! About my order ${order.orderNumber}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium underline"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp us
              </a>
            </dd>
          </div>
        </dl>
      </div>

      <aside className="rounded-[2rem] bg-blush p-6 sm:p-7" aria-label="Items">
        <ul className="divide-y divide-border">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex gap-3 py-3 first:pt-0">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-blush">
                <ProductImage src={i.imageUrl} alt="" sizes="56px" />
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex justify-between gap-2">
                  <p className="font-medium">
                    {i.quantity} × {i.name}
                  </p>
                  <p className="tabular">{formatINR(i.lineTotal)}</p>
                </div>
                <p className="text-muted-foreground">{i.options.map((o) => o.label).join(" · ")}</p>
                {i.message && <p className="text-muted-foreground">“{i.message}”</p>}
                {i.notes && <p className="text-muted-foreground">Note: {i.notes}</p>}
              </div>
            </li>
          ))}
        </ul>
        <dl className="tabular mt-4 space-y-1.5 border-t border-border pt-4 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatINR(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd>−{formatINR(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{isPickup ? "Pickup" : "Delivery"}</dt>
            <dd>{order.deliveryFee ? formatINR(order.deliveryFee) : "Free"}</dd>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <dt className="font-medium">Total</dt>
            <dd className="font-display text-2xl font-semibold">{formatINR(order.total)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
