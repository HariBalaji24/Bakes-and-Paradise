"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Loader2, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/site/icons";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { fmtDate, Panel, StatusPill, STATUS_LABEL } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfilment: string;
  customerName: string;
  phone: string;
  email: string | null;
  addressLine: string | null;
  landmark: string | null;
  city: string | null;
  pincode: string | null;
  deliveryDate: string;
  timeSlot: string;
  notes: string | null;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  cancelledReason: string | null;
  createdAt: string;
  statusHistory: { status: string; at: string; note?: string }[];
  items: { id: string; name: string; options: { type: string; label: string }[]; message: string | null; notes: string | null; quantity: number; unitPrice: number; lineTotal: number }[];
  payments: { id: string; method: string; status: string; amount: number; razorpayOrderId: string | null; razorpayPaymentId: string | null; failureReason: string | null; createdAt: string }[];
};

const NEXT_STEPS = ["CONFIRMED", "BAKING", "OUT_FOR_DELIVERY", "DELIVERED"];

export function OrderDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: () => api<{ order: Order }>(`/api/admin/orders/${id}`),
  });

  const updateStatus = useMutation({
    mutationFn: (status: string) => api(`/api/admin/orders/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: (_d, status) => {
      toast.success(`Marked ${STATUS_LABEL[status].toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const refund = useMutation({
    mutationFn: (amount?: number) => api<{ amount: number }>(`/api/admin/orders/${id}/refund`, { method: "POST", json: { amount, cancelOrder: true } }),
    onSuccess: (r) => {
      toast.success(`Refunded ${formatINR(r.amount)}`);
      setRefundOpen(false);
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (isError) return <p>Couldn’t load this order.</p>;
  if (isPending) return <div className="mx-auto h-96 max-w-5xl animate-pulse rounded-2xl bg-card" />;
  const o = data.order;
  const address = [o.addressLine, o.landmark, o.city, o.pincode].filter(Boolean).join(", ");
  const canRefund = o.paymentMethod === "ONLINE" && o.paymentStatus === "PAID";
  const waText = `Hi ${o.customerName.split(" ")[0]}, this is about your Bakes and Paradise order ${o.orderNumber}.`;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-cocoa">
        <ChevronLeft className="size-4" /> Orders
      </Link>
      <div className="mt-3 mb-8 flex flex-wrap items-center gap-3">
        <h1 className="tabular text-3xl font-semibold sm:text-4xl">{o.orderNumber}</h1>
        <StatusPill status={o.status} />
        <StatusPill status={o.paymentStatus} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel>
            <h2 className="font-display text-xl font-semibold">Update status</h2>
            {o.status === "CANCELLED" ? (
              <p className="mt-2 text-muted-foreground">Cancelled{o.cancelledReason ? `: ${o.cancelledReason}` : ""}.</p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {NEXT_STEPS.map((s) => (
                  <Button
                    key={s}
                    variant={o.status === s ? "default" : "outline"}
                    size="sm"
                    disabled={updateStatus.isPending || o.status === s || (o.status === "PENDING" && o.paymentMethod === "ONLINE")}
                    onClick={() => updateStatus.mutate(s)}
                  >
                    {STATUS_LABEL[s]}
                  </Button>
                ))}
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={updateStatus.isPending}
                  onClick={() => {
                    if (confirm(canRefund ? "Cancel this order? Use “Refund” as well if the customer should get their money back." : "Cancel this order?"))
                      updateStatus.mutate("CANCELLED");
                  }}
                >
                  Cancel order
                </Button>
              </div>
            )}
            {o.status === "PENDING" && o.paymentMethod === "ONLINE" && (
              <p className="mt-3 text-sm text-muted-foreground">Waiting for online payment. It confirms automatically when paid.</p>
            )}
          </Panel>

          <Panel>
            <h2 className="font-display text-xl font-semibold">Items</h2>
            <ul className="mt-3 divide-y divide-border">
              {o.items.map((i) => (
                <li key={i.id} className="py-3">
                  <div className="flex justify-between gap-3">
                    <p className="font-medium">
                      {i.quantity} × {i.name}
                    </p>
                    <p className="tabular">{formatINR(i.lineTotal)}</p>
                  </div>
                  <ul className="mt-1 text-sm text-muted-foreground">
                    {i.options.map((op, k) => (
                      <li key={k}>
                        {op.type}: <span className="text-cocoa">{op.label}</span>
                      </li>
                    ))}
                  </ul>
                  {i.message && (
                    <p className="mt-2 rounded-lg bg-blush px-3 py-2 text-sm">
                      Message on cake: <span className="font-medium">“{i.message}”</span>
                    </p>
                  )}
                  {i.notes && <p className="mt-2 rounded-lg bg-cream-deep px-3 py-2 text-sm">Notes: {i.notes}</p>}
                </li>
              ))}
            </ul>
            <dl className="tabular mt-3 space-y-1 border-t border-border pt-3 text-sm">
              <Line label="Subtotal" value={formatINR(o.subtotal)} />
              {o.discount > 0 && <Line label={`Discount (${o.couponCode})`} value={`−${formatINR(o.discount)}`} />}
              <Line label={o.fulfilment === "PICKUP" ? "Pickup" : "Delivery"} value={o.deliveryFee ? formatINR(o.deliveryFee) : "Free"} />
              <Line label="Total" value={formatINR(o.total)} strong />
            </dl>
          </Panel>

          <Panel>
            <h2 className="font-display text-xl font-semibold">Payments</h2>
            {o.payments.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No payment attempts yet.</p>
            ) : (
              <ul className="tabular mt-3 space-y-2 text-sm">
                {o.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream px-3 py-2">
                    <span className="flex items-center gap-2">
                      <StatusPill status={p.status} /> {formatINR(p.amount)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {p.razorpayPaymentId ?? p.razorpayOrderId ?? p.method} · {fmtDate(p.createdAt, true)}
                      {p.failureReason ? ` · ${p.failureReason}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {canRefund && (
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setRefundOpen(true)}>
                Refund via Razorpay
              </Button>
            )}
          </Panel>

          <Panel>
            <h2 className="font-display text-xl font-semibold">History</h2>
            <ol className="tabular mt-3 space-y-2 text-sm">
              {o.statusHistory.map((h, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span>
                    {STATUS_LABEL[h.status]}
                    {h.note ? <span className="text-muted-foreground"> · {h.note}</span> : null}
                  </span>
                  <span className="text-muted-foreground">{fmtDate(h.at, true)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel>
            <h2 className="font-display text-xl font-semibold">Customer</h2>
            <p className="mt-3 font-medium">{o.customerName}</p>
            <p className="tabular text-muted-foreground">{o.phone}</p>
            {o.email && <p className="text-muted-foreground">{o.email}</p>}
            <div className="mt-4 flex gap-2">
              <a href={`tel:+91${o.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-input px-3 text-sm hover:bg-cream">
                <Phone className="size-4" /> Call
              </a>
              <a
                href={`https://wa.me/91${o.phone}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-whatsapp px-3 text-sm text-white"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
            </div>
          </Panel>
          <Panel>
            <h2 className="font-display text-xl font-semibold">{o.fulfilment === "PICKUP" ? "Pickup" : "Delivery"}</h2>
            <p className="mt-3 font-medium">
              {fmtDate(o.deliveryDate.slice(0, 10))} · {o.timeSlot}
            </p>
            {o.fulfilment === "DELIVERY" && (
              <>
                <p className="mt-2">{address}</p>
                <a
                  className="mt-2 inline-block text-sm underline"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Maps
                </a>
              </>
            )}
            {o.notes && <p className="mt-3 rounded-lg bg-cream-deep px-3 py-2 text-sm">Notes: {o.notes}</p>}
          </Panel>
          <p className="tabular px-1 text-xs text-muted-foreground">Placed {fmtDate(o.createdAt, true)}</p>
        </div>
      </div>

      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refund {o.orderNumber}</DialogTitle>
            <DialogDescription>
              The money goes back to the customer’s original payment method in 5–7 working days. The order will be marked cancelled.
            </DialogDescription>
          </DialogHeader>
          <label className="text-sm font-medium" htmlFor="refund-amount">
            Amount in ₹ (leave empty for the full {formatINR(o.total)})
          </label>
          <Input id="refund-amount" type="number" min={1} max={o.total / 100} value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundOpen(false)}>
              Keep payment
            </Button>
            <Button
              variant="destructive"
              disabled={refund.isPending}
              onClick={() => refund.mutate(refundAmount ? Math.round(Number(refundAmount) * 100) : undefined)}
            >
              {refund.isPending && <Loader2 className="size-4 animate-spin" />} Refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between", strong && "pt-1 text-base font-semibold")}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
