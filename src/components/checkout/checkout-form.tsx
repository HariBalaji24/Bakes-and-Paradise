"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/form-field";
import { Textarea } from "@/components/ui/textarea";
import { ProductImage } from "@/components/product-image";
import { api, ClientApiError } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { payWithRazorpay, rememberOrderPhone, type PaymentStart } from "@/lib/razorpay-client";
import { toCartLines, useCart } from "@/store/cart";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import { PipedRule, TipBadge } from "@/components/piping";
import type { Quote } from "@/lib/pricing";

type PublicSettings = {
  deliveryFee: number;
  freeDeliveryThreshold: number;
  leadTimeHours: number;
  blockedDates: string[];
  timeSlots: string[];
  acceptingOrders: boolean;
  pickupAddress: string;
  earliestDate: string;
  onlinePayments: boolean;
};

type Fields = {
  customerName: string;
  phone: string;
  email: string;
  addressLine: string;
  landmark: string;
  city: string;
  pincode: string;
  deliveryDate: string;
  timeSlot: string;
  notes: string;
};

const EMPTY: Fields = { customerName: "", phone: "", email: "", addressLine: "", landmark: "", city: "", pincode: "", deliveryDate: "", timeSlot: "", notes: "" };

/** `defaults` prefills the form for a signed-in customer (name and email from Google). */
export function CheckoutForm({ defaults }: { defaults?: Partial<Pick<Fields, "customerName" | "email">> }) {
  const router = useRouter();
  const mounted = useMounted();
  const { items, couponCode, setCoupon, clear } = useCart();
  const [fulfilment, setFulfilment] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [f, setF] = useState<Fields>(() => ({ ...EMPTY, ...defaults }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [couponInput, setCouponInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const lines = toCartLines(mounted ? items : []);
  const settings = useQuery({ queryKey: ["settings"], queryFn: () => api<PublicSettings>("/api/settings/public") });
  const quote = useQuery({
    queryKey: ["quote", lines, fulfilment, couponCode],
    queryFn: () => api<{ quote: Quote }>("/api/orders/quote", { method: "POST", json: { items: lines, fulfilment, couponCode } }),
    enabled: mounted && lines.length > 0,
    placeholderData: (prev) => prev,
    retry: false,
  });

  const s = settings.data;
  const q = quote.data?.quote;
  const online = s?.onlinePayments ?? true;
  const method = online ? paymentMethod : "COD";

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors(({ [k]: _drop, ...rest }) => rest);
  };

  const dateError =
    f.deliveryDate && s
      ? f.deliveryDate < s.earliestDate
        ? `The earliest we can do is ${new Date(`${s.earliestDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`
        : s.blockedDates.includes(f.deliveryDate)
          ? "We’re fully booked that day. Please choose another date."
          : null
      : null;

  if (!mounted) return <div className="mt-10 h-96 animate-pulse rounded-3xl bg-cream-deep" aria-hidden />;

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-[2rem] bg-blush p-12 text-center">
        <p className="font-display text-2xl">Your cart is empty</p>
        <p className="mt-2 text-muted-foreground">Add something from the menu to check out.</p>
        <Link href="/menu" className={cn(buttonVariants(), "mt-6")}>
          Browse the menu
        </Link>
      </div>
    );
  }

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    try {
      const r = await api<{ code: string; discount: number }>("/api/coupons/validate", { method: "POST", json: { code, items: lines } });
      setCoupon(r.code);
      setCouponInput("");
      toast.success(`${r.code} applied`, { description: `You save ${formatINR(r.discount)}` });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That coupon didn't work");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dateError) {
      setErrors((x) => ({ ...x, deliveryDate: dateError }));
      return;
    }
    if (!f.timeSlot) {
      setErrors((x) => ({ ...x, timeSlot: "Choose a time slot" }));
      document.getElementById("slot-group")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ orderNumber: string; payment: PaymentStart | null }>("/api/orders", {
        method: "POST",
        json: { ...f, items: lines, fulfilment, couponCode, paymentMethod: method },
      });
      rememberOrderPhone(res.orderNumber, f.phone.replace(/\D/g, "").slice(-10));

      if (method === "COD" || !res.payment) {
        clear();
        router.push(`/order/${res.orderNumber}?placed=1`);
        return;
      }
      const outcome = await payWithRazorpay(res.payment);
      if (outcome === "paid") clear();
      router.push(`/order/${res.orderNumber}${outcome === "paid" ? "?placed=1" : ""}`);
    } catch (err) {
      if (err instanceof ClientApiError && err.details) {
        setErrors(err.details);
        const first = Object.keys(err.details)[0];
        document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      }
      toast.error(err instanceof Error ? err.message : "Couldn't place the order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-10 grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
      <div className="space-y-12">
        {s && !s.acceptingOrders && (
          <p role="alert" className="rounded-2xl bg-blush px-5 py-4">
            We’re not taking online orders right now. Message us on WhatsApp and we’ll help.
          </p>
        )}

        <Section step={1} title="Your details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Name" name="customerName" error={errors.customerName}>
              <Input name="customerName" autoComplete="name" required value={f.customerName} onChange={set("customerName")} />
            </Field>
            <Field label="Mobile number" name="phone" error={errors.phone} hint="We’ll call this number about delivery.">
              <Input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required placeholder="98765 43210" value={f.phone} onChange={set("phone")} />
            </Field>
            <Field label="Email (optional)" name="email" error={errors.email} hint="For your order confirmation." className="sm:col-span-2">
              <Input name="email" type="email" autoComplete="email" value={f.email} onChange={set("email")} />
            </Field>
          </div>
        </Section>

        <Section step={2} title="Delivery or pickup">
          <div role="radiogroup" aria-label="Delivery or pickup" className="grid grid-cols-2 gap-3">
            {(
              [
                { id: "DELIVERY", icon: Truck, title: "Delivery", sub: s ? `${formatINR(s.deliveryFee)}, free over ${formatINR(s.freeDeliveryThreshold)}` : "" },
                { id: "PICKUP", icon: Store, title: "Pickup", sub: "Free, from our kitchen" },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={fulfilment === o.id}
                onClick={() => setFulfilment(o.id)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-colors",
                  fulfilment === o.id ? "border-cocoa bg-card shadow-[var(--shadow-soft)]" : "border-input hover:border-cocoa/50",
                )}
              >
                <o.icon className="mb-1 size-5" strokeWidth={1.6} />
                <span className="font-medium">{o.title}</span>
                <span className="text-sm text-muted-foreground">{o.sub}</span>
              </button>
            ))}
          </div>

          {fulfilment === "DELIVERY" ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Address" name="addressLine" error={errors.addressLine} className="sm:col-span-2" hint="House or flat, street, area. Sending a gift? Use the recipient’s address.">
                <Textarea name="addressLine" autoComplete="street-address" rows={2} value={f.addressLine} onChange={set("addressLine")} />
              </Field>
              <Field label="Landmark (optional)" name="landmark" error={errors.landmark}>
                <Input name="landmark" value={f.landmark} onChange={set("landmark")} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="City" name="city" error={errors.city}>
                  <Input name="city" autoComplete="address-level2" value={f.city} onChange={set("city")} />
                </Field>
                <Field label="Pincode" name="pincode" error={errors.pincode}>
                  <Input name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={f.pincode} onChange={set("pincode")} />
                </Field>
              </div>
            </div>
          ) : (
            <p className="mt-5 text-muted-foreground">Pick up from: {s?.pickupAddress}</p>
          )}
        </Section>

        <Section step={3} title="When">
          <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
            <Field label="Date" name="deliveryDate" error={errors.deliveryDate ?? dateError ?? undefined}>
              <Input name="deliveryDate" type="date" required min={s?.earliestDate} value={f.deliveryDate} onChange={set("deliveryDate")} />
            </Field>
            <fieldset id="slot-group">
              <legend className="mb-2 text-sm font-medium">Time slot</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {(s?.timeSlots ?? []).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={f.timeSlot === slot}
                    onClick={() => {
                      setF((v) => ({ ...v, timeSlot: slot }));
                      setErrors(({ timeSlot: _d, ...rest }) => rest);
                    }}
                    className={cn(
                      "tabular min-h-11 rounded-full border px-4 text-[15px] transition-colors",
                      f.timeSlot === slot ? "border-cocoa bg-cocoa text-cream" : "border-input bg-card hover:border-cocoa/50",
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              {errors.timeSlot && <p className="mt-2 text-sm text-destructive">{errors.timeSlot}</p>}
            </fieldset>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">We need at least {s?.leadTimeHours ?? 24} hours to bake your order.</p>
          <Field label="Notes for the bakery (optional)" name="notes" error={errors.notes} className="mt-5">
            <Textarea name="notes" rows={2} value={f.notes} onChange={set("notes")} placeholder="Gate code, call before delivery, surprise for someone…" />
          </Field>
        </Section>

        <Section step={4} title="Payment">
          <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-2">
            {(
              [
                { id: "ONLINE", title: "Pay online", sub: "UPI, cards, net banking, wallets", disabled: !online },
                { id: "COD", title: "Cash on delivery", sub: "Pay when it arrives", disabled: false },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={method === o.id}
                aria-disabled={o.disabled}
                disabled={o.disabled}
                onClick={() => setPaymentMethod(o.id)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-colors disabled:opacity-50",
                  method === o.id ? "border-cocoa bg-card shadow-[var(--shadow-soft)]" : "border-input hover:border-cocoa/50",
                )}
              >
                <span className="font-medium">{o.title}</span>
                <span className="text-sm text-muted-foreground">{o.disabled ? "Unavailable right now" : o.sub}</span>
              </button>
            ))}
          </div>
        </Section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="summary-heading">
        <div className="rounded-[2rem] bg-blush p-6 sm:p-7">
          <h2 id="summary-heading" className="font-display text-2xl font-semibold">
            Order summary
          </h2>
          <ul className="mt-5 divide-y divide-border">
            {items.map((i) => (
              <li key={i.key} className="flex gap-3 py-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-blush">
                  <ProductImage src={i.image} alt="" sizes="56px" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">
                    {i.quantity} × {i.name}
                  </p>
                  <p className="text-muted-foreground">{i.optionLabels.map((o) => o.label).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex gap-2">
            {couponCode ? (
              <p className="flex w-full items-center justify-between rounded-xl bg-blush px-4 py-2.5 text-sm">
                <span>
                  <span className="font-medium">{couponCode}</span> applied
                </span>
                <button type="button" onClick={() => setCoupon(null)} className="underline">
                  Remove
                </button>
              </p>
            ) : (
              <>
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyCoupon())}
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  className="uppercase placeholder:normal-case"
                />
                <Button type="button" variant="outline" onClick={applyCoupon}>
                  Apply
                </Button>
              </>
            )}
          </div>

          <dl className="tabular mt-5 space-y-2 text-[15px]">
            {quote.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {quote.error instanceof Error ? quote.error.message : "We couldn't price your cart."}
              </p>
            ) : (
              <>
                <Row label="Subtotal" value={q ? formatINR(q.subtotal) : "…"} />
                {q && q.discount > 0 && <Row label={`Discount (${q.couponCode})`} value={`−${formatINR(q.discount)}`} />}
                {q?.couponError && <p className="text-sm text-destructive">{q.couponError}</p>}
                <Row label={fulfilment === "PICKUP" ? "Pickup" : "Delivery"} value={q ? (q.deliveryFee ? formatINR(q.deliveryFee) : "Free") : "…"} />
                <div className="flex items-baseline justify-between border-t border-border pt-3">
                  <dt className="font-medium">Total</dt>
                  <dd className="font-display text-3xl font-semibold">{q ? formatINR(q.total) : "…"}</dd>
                </div>
              </>
            )}
          </dl>

          <Button type="submit" size="lg" className="mt-6 w-full" disabled={submitting || !q || quote.isError || s?.acceptingOrders === false}>
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {method === "ONLINE" ? `Pay ${q ? formatINR(q.total) : ""}` : "Place order"}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            {method === "ONLINE" ? "Secure payment by Razorpay." : "Pay in cash or UPI when your order arrives."}
          </p>
        </div>
      </aside>
    </form>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-5 flex items-center gap-3 font-display text-3xl font-semibold tracking-tight">
        <TipBadge tip={String(step)} className="font-sans text-xs" /> {title}
      </h2>
      {children}
      <PipedRule color="#e0cdb4" className="mt-10" />
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
