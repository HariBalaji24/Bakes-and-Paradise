"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { EmptyState, fmtDate, PageHeader, StatusPill, STATUS_LABEL } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

type Row = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfilment: string;
  deliveryDate: string;
  timeSlot: string;
  total: number;
  createdAt: string;
  _count: { items: number };
};

const STATUSES = ["", "PENDING", "CONFIRMED", "BAKING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export function OrdersTable() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const status = sp.get("status") ?? "";
  const date = sp.get("date") ?? "";
  const page = Number(sp.get("page") ?? 1);
  const [q, setQ] = useState(sp.get("q") ?? "");
  const query = useDeferredValue(q.trim());

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(sp);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== "page") next.delete("page");
    router.replace(`${pathname}?${next}`, { scroll: false });
  };

  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  if (date) params.set("date", date);
  if (query) params.set("q", query);

  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "orders", params.toString()],
    queryFn: () => api<{ orders: Row[]; total: number; pages: number }>(`/api/admin/orders?${params}`),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Orders" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order ID, name or phone" className="pl-10" aria-label="Search orders" />
        </div>
        <Input type="date" value={date} onChange={(e) => setParam("date", e.target.value)} className="sm:w-48" aria-label="Delivery date" />
      </div>
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto" role="tablist" aria-label="Filter by status">
        {STATUSES.map((s) => (
          <button
            key={s || "all"}
            role="tab"
            aria-selected={status === s}
            onClick={() => setParam("status", s)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors",
              status === s ? "bg-cocoa text-cream" : "hover:bg-cocoa/6",
            )}
          >
            {s ? STATUS_LABEL[s] : "All"}
          </button>
        ))}
      </div>

      {isError ? (
        <EmptyState title="Couldn’t load orders" body="Refresh the page to try again." />
      ) : isPending ? (
        <div className="h-96 animate-pulse rounded-2xl bg-card" />
      ) : data.orders.length === 0 ? (
        <EmptyState title="No orders here" body="Try another filter or date." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="tabular w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">For</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.orders.map((o) => (
                  <tr key={o.id} className="cursor-pointer transition-colors hover:bg-cream" onClick={() => router.push(`/admin/orders/${o.id}`)}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-muted-foreground">{fmtDate(o.createdAt, true)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{o.customerName}</p>
                      <p className="text-xs text-muted-foreground">{o.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>
                        {fmtDate(o.deliveryDate.slice(0, 10))} · {o.fulfilment === "PICKUP" ? "Pickup" : "Delivery"}
                      </p>
                      <p className="text-xs text-muted-foreground">{o.timeSlot}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={o.status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={o.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatINR(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button disabled={page <= 1} onClick={() => setParam("page", String(page - 1))} className="rounded-full px-4 py-2 hover:bg-cocoa/6 disabled:opacity-40">
                ← Newer
              </button>
              <span className="tabular text-muted-foreground">
                Page {page} of {data.pages}
              </span>
              <button disabled={page >= data.pages} onClick={() => setParam("page", String(page + 1))} className="rounded-full px-4 py-2 hover:bg-cocoa/6 disabled:opacity-40">
                Older →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
