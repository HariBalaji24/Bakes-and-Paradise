"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/form-field";
import { OrderView } from "@/components/order/order-view";
import { api } from "@/lib/fetcher";
import { useMounted } from "@/hooks/use-mounted";
import { recallOrderPhone, rememberOrderPhone } from "@/lib/razorpay-client";
import { fieldErrors, trackSchema } from "@/lib/validators";
import type { PublicOrder } from "@/lib/orders";

/**
 * Finds an order by number + phone. Used by /track (both fields editable)
 * and /order/[orderNumber] (number fixed, phone remembered from checkout).
 */
export function OrderLookup({ fixedOrderNumber, initialOrderNumber = "" }: { fixedOrderNumber?: string; initialOrderNumber?: string }) {
  const [orderNumber, setOrderNumber] = useState(fixedOrderNumber ?? initialOrderNumber);
  // null until the customer types: until then, show the phone remembered from checkout.
  const [typedPhone, setPhone] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<{ orderNumber: string; phone: string } | null>(null);

  // sessionStorage only exists in the browser, so read it after hydration (keeps server and client HTML identical).
  const mounted = useMounted();
  const remembered = mounted && fixedOrderNumber ? recallOrderPhone(fixedOrderNumber) : null;
  const phone = typedPhone ?? remembered ?? "";
  // On /order/[orderNumber], look the order up straight away with the remembered phone.
  const active = submitted ?? (fixedOrderNumber && remembered ? { orderNumber: fixedOrderNumber, phone: remembered } : null);

  const query = useQuery({
    queryKey: ["order", active],
    queryFn: () =>
      api<{ order: PublicOrder }>(
        `/api/orders/track?${new URLSearchParams({ orderNumber: active!.orderNumber, phone: active!.phone })}`,
      ),
    enabled: Boolean(active),
    retry: false,
    // Keep an eye on unpaid/in-progress orders without a manual refresh.
    refetchInterval: (q) => {
      const s = q.state.data?.order.status;
      return s && !["DELIVERED", "CANCELLED"].includes(s) ? 30_000 : false;
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Keep the last 10 digits, so "+91 98765 43210" and "09876543210" both work.
    const check = trackSchema.safeParse({ orderNumber, phone: phone.replace(/\D/g, "").slice(-10) });
    if (!check.success) {
      const found = fieldErrors(check.error);
      setErrors(found);
      document.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    setErrors({});
    const { orderNumber: num, phone: ph } = check.data;
    // Same details as last time (e.g. retrying after an error): the query key won't change, so ask again.
    if (active?.orderNumber === num && active.phone === ph) void query.refetch();
    else setSubmitted({ orderNumber: num, phone: ph });
    rememberOrderPhone(num, ph);
  };

  if (query.data && active) return <OrderView order={query.data.order} phone={active.phone} />;

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-5" noValidate>
      {!fixedOrderNumber && (
        <Field label="Order ID" name="orderNumber" error={errors.orderNumber} hint="It looks like CS-2026-000123. You’ll find it in your confirmation.">
          <Input
            name="orderNumber"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="CS-2026-000123"
            autoCapitalize="characters"
            className="uppercase placeholder:normal-case"
            required
          />
        </Field>
      )}
      <Field label="Mobile number used for the order" name="phone" error={errors.phone}>
        <Input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} required />
      </Field>
      {query.isError && (
        <p role="alert" className="text-sm text-destructive">
          {query.error instanceof Error ? query.error.message : "Couldn't find that order"}
        </p>
      )}
      <Button type="submit" size="lg" disabled={query.isFetching}>
        {query.isFetching && <Loader2 className="size-4 animate-spin" />} Find my order
      </Button>
    </form>
  );
}
