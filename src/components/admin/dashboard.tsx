"use client";

import Link from "next/link";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { PageHeader, Panel, StatusPill, fmtDate } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

type Row = { label: string; value: number; count: number };
type Stats = {
  range: number;
  today: { orders: number; revenue: number };
  pipeline: { pending: number; confirmed: number; baking: number; out: number };
  newRequests: number;
  totals: {
    revenue: number;
    orders: number;
    aov: number;
    customers: number;
    returning: number;
    prev: { revenue: number; orders: number; aov: number };
  };
  daily: { date: string; orders: number; revenue: number }[];
  topProducts: Row[];
  categories: Row[];
  payment: Row[];
  fulfilment: Row[];
  slots: Row[];
  dueToday: {
    id: string;
    orderNumber: string;
    customerName: string;
    timeSlot: string;
    status: string;
    fulfilment: "DELIVERY" | "PICKUP";
    items: { name: string; quantity: number; options: unknown; message: string | null }[];
  }[];
  recentOrders: { id: string; orderNumber: string; customerName: string; total: number; status: string; paymentStatus: string; createdAt: string }[];
};

const RANGES = [7, 30, 90] as const;

export function Dashboard() {
  const [range, setRange] = useState<number>(30);
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["admin", "stats", range],
    queryFn: () => api<Stats>(`/api/admin/stats?range=${range}`),
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });

  const greeting = (() => {
    const h = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  })();

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={greeting}>
        <div role="radiogroup" aria-label="Date range" className="inline-flex rounded-full border border-border bg-card p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={range === r}
              onClick={() => setRange(r)}
              className={cn(
                "tabular rounded-full px-3.5 py-1.5 text-sm transition-colors",
                range === r ? "bg-cocoa text-cream" : "text-muted-foreground hover:text-cocoa",
              )}
            >
              {r} days
            </button>
          ))}
        </div>
      </PageHeader>

      {isError ? (
        <Panel>
          <p>Couldn’t load the numbers.</p>
          <button className="mt-2 underline" onClick={() => refetch()}>
            Try again
          </button>
        </Panel>
      ) : (
        <div className={cn("space-y-6 transition-opacity", isFetching && !isPending && "opacity-70")}>
          {/* Right now */}
          <section aria-labelledby="now-heading">
            <h2 id="now-heading" className="sr-only">Right now</h2>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
              <Tile label="Orders today" value={data?.today.orders} href="/admin/orders" />
              <Tile label="Revenue today" value={data && formatINR(data.today.revenue)} />
              <Tile label="Awaiting payment" value={data?.pipeline.pending} href="/admin/orders?status=PENDING" />
              <Tile label="Confirmed" value={data?.pipeline.confirmed} href="/admin/orders?status=CONFIRMED" />
              <Tile label="Baking" value={data?.pipeline.baking} href="/admin/orders?status=BAKING" />
              <Tile label="Out for delivery" value={data?.pipeline.out} href="/admin/orders?status=OUT_FOR_DELIVERY" />
            </div>
            {data && data.newRequests > 0 && (
              <Link
                href="/admin/custom-requests"
                className="mt-4 flex items-center justify-between rounded-2xl bg-blush px-5 py-4 transition-colors hover:bg-blush-deep"
              >
                <span>
                  <span className="font-medium">
                    {data.newRequests} new custom cake {data.newRequests === 1 ? "request" : "requests"}
                  </span>{" "}
                  waiting for a quote
                </span>
                <span aria-hidden>→</span>
              </Link>
            )}
          </section>

          {/* Period KPIs */}
          <section aria-labelledby="kpi-heading">
            <h2 id="kpi-heading" className="sr-only">Last {range} days</h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi label="Revenue" value={data && formatINR(data.totals.revenue)} now={data?.totals.revenue} prev={data?.totals.prev.revenue} range={range} />
              <Kpi label="Orders" value={data?.totals.orders} now={data?.totals.orders} prev={data?.totals.prev.orders} range={range} />
              <Kpi label="Average order" value={data && formatINR(data.totals.aov)} now={data?.totals.aov} prev={data?.totals.prev.aov} range={range} />
              <Kpi
                label="Returning customers"
                value={data && (data.totals.customers ? `${Math.round((data.totals.returning / data.totals.customers) * 100)}%` : "–")}
                hint={data && `${data.totals.returning} of ${data.totals.customers} customers`}
              />
            </div>
          </section>

          <Panel>
            <h2 className="font-display text-xl font-semibold">Revenue by day</h2>
            {isPending || !data ? <div className="mt-6 h-56 animate-pulse rounded-xl bg-muted" /> : <RevenueChart data={data.daily} />}
          </Panel>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            <Panel>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-semibold">Due today</h2>
                <Link href="/admin/orders" className="text-sm underline-offset-4 hover:underline">All orders</Link>
              </div>
              {!data ? (
                <Skeleton rows={4} />
              ) : data.dueToday.length === 0 ? (
                <p className="mt-4 text-muted-foreground">Nothing to hand over today.</p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {data.dueToday.map((o) => (
                    <li key={o.id}>
                      <Link href={`/admin/orders/${o.id}`} className="-mx-2 flex gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-cream">
                        <div className="w-24 shrink-0 text-sm">
                          <p className="font-medium">{o.timeSlot.split("–")[0].trim()}</p>
                          <p className="text-xs text-muted-foreground">{o.fulfilment === "PICKUP" ? "Pickup" : "Delivery"}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {o.customerName} <span className="tabular font-normal text-muted-foreground">#{o.orderNumber}</span>
                          </p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {o.items.map((it) => `${it.quantity}× ${it.name}${optionSummary(it.options)}`).join(" · ")}
                          </p>
                          {o.items.some((it) => it.message) && (
                            <p className="mt-0.5 truncate text-sm italic">“{o.items.find((it) => it.message)?.message}”</p>
                          )}
                        </div>
                        <StatusPill status={o.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel>
              <h2 className="font-display text-xl font-semibold">Latest orders</h2>
              {!data ? (
                <Skeleton rows={6} />
              ) : data.recentOrders.length === 0 ? (
                <p className="mt-4 text-muted-foreground">No orders yet. They’ll show up here as they come in.</p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {data.recentOrders.map((o) => (
                    <li key={o.id}>
                      <Link href={`/admin/orders/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-cream">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{o.customerName}</p>
                          <p className="tabular text-xs text-muted-foreground">
                            #{o.orderNumber} · {fmtDate(o.createdAt, true)}
                          </p>
                        </div>
                        <StatusPill status={o.status} />
                        <span className="tabular w-20 text-right text-sm font-medium">{formatINR(o.total)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel className="lg:col-span-2">
              <h2 className="font-display text-xl font-semibold">Best sellers</h2>
              <p className="text-sm text-muted-foreground">By revenue, last {range} days</p>
              <BarList rows={data?.topProducts} unit={(r) => `${r.count} sold`} empty="No sales in this period yet." />
            </Panel>
            <Panel>
              <h2 className="font-display text-xl font-semibold">By category</h2>
              <p className="text-sm text-muted-foreground">Share of revenue</p>
              <BarList rows={data?.categories} share empty="No sales yet." />
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel>
              <h2 className="font-display text-xl font-semibold">How customers pay</h2>
              <BarList rows={data?.payment} share unit={(r) => `${r.count} orders`} empty="No orders yet." />
            </Panel>
            <Panel>
              <h2 className="font-display text-xl font-semibold">Delivery or pickup</h2>
              <BarList rows={data?.fulfilment} share unit={(r) => `${r.count} orders`} empty="No orders yet." />
            </Panel>
            <Panel>
              <h2 className="font-display text-xl font-semibold">Popular time slots</h2>
              <BarList rows={data?.slots} byCount unit={(r) => `${r.count} orders`} empty="No orders yet." />
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

/** Option labels like "1 kg, Eggless" from the stored option snapshot. */
function optionSummary(options: unknown) {
  if (!Array.isArray(options)) return "";
  const labels = options.map((o) => (o && typeof o === "object" && "label" in o ? String((o as { label: unknown }).label) : "")).filter(Boolean);
  return labels.length ? ` (${labels.slice(0, 3).join(", ")}${labels.length > 3 ? "…" : ""})` : "";
}

function Tile({ label, value, href }: { label: string; value: React.ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="tabular mt-1.5 font-display text-2xl font-semibold">
        {value ?? <span className="inline-block h-7 w-12 animate-pulse rounded bg-muted" />}
      </p>
    </>
  );
  return href ? (
    <Link href={href} className="bg-card p-4 transition-colors hover:bg-cream">{body}</Link>
  ) : (
    <div className="bg-card p-4">{body}</div>
  );
}

function Kpi({ label, value, now, prev, range, hint }: { label: string; value: React.ReactNode; now?: number; prev?: number; range?: number; hint?: React.ReactNode }) {
  let delta: React.ReactNode = hint ? <span>{hint}</span> : null;
  if (now !== undefined && prev !== undefined) {
    if (prev === 0) {
      delta = <span>No data for the {range} days before</span>;
    } else {
      const pct = Math.round(((now - prev) / prev) * 100);
      const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
      delta = (
        <span className="inline-flex items-center gap-1">
          <Icon className={cn("size-3.5", pct > 0 && "text-[#1e6b3a]", pct < 0 && "text-destructive")} aria-hidden />
          <span className="tabular">{pct > 0 ? "+" : ""}{pct}%</span> vs previous {range} days
        </span>
      );
    }
  }
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="tabular mt-2 font-display text-3xl font-semibold">
        {value ?? <span className="inline-block h-8 w-20 animate-pulse rounded bg-muted" />}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{delta}</p>
    </div>
  );
}

/** Horizontal bars, one hue, labelled directly. Values stay in text colour; the bar carries magnitude only. */
function BarList({ rows, share, byCount, unit, empty }: { rows?: Row[]; share?: boolean; byCount?: boolean; unit?: (r: Row) => string; empty: string }) {
  if (!rows) return <Skeleton rows={4} />;
  if (rows.length === 0) return <p className="mt-4 text-muted-foreground">{empty}</p>;
  const metric = (r: Row) => (byCount ? r.count : r.value);
  const max = Math.max(1, ...rows.map(metric));
  const total = rows.reduce((s, r) => s + metric(r), 0) || 1;
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="group">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{r.label}</span>
            <span className="tabular shrink-0 text-muted-foreground">
              {share ? `${Math.round((metric(r) / total) * 100)}%` : byCount ? r.count : formatINR(r.value)}
              {unit && <span className="ml-2 text-xs">{unit(r)}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-muted" aria-hidden>
            <div
              className="h-full rounded-full bg-cocoa transition-[width,background-color] duration-500 group-hover:bg-gold"
              style={{ width: `${Math.max(2, (metric(r) / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Skeleton({ rows }: { rows: number }) {
  return (
    <div className="mt-4 space-y-3" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

/** Daily revenue bars with a hover readout, plus a data table for screen readers. */
function RevenueChart({ data }: { data: Stats["daily"] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const total = data.reduce((s, d) => s + d.revenue, 0);
  const orders = data.reduce((s, d) => s + d.orders, 0);
  const shown = active !== null ? data[active] : null;
  const label = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const gap = data.length > 60 ? "gap-px" : "gap-[3px]";

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1" aria-live="polite">
        {shown ? (
          <>
            <p className="tabular font-display text-2xl font-semibold">{formatINR(shown.revenue)}</p>
            <p className="tabular text-muted-foreground">
              {label(shown.date)} · {shown.orders} {shown.orders === 1 ? "order" : "orders"}
            </p>
          </>
        ) : (
          <>
            <p className="tabular font-display text-2xl font-semibold">{formatINR(total)}</p>
            <p className="tabular text-muted-foreground">{orders} paid or COD orders · hover a day for details</p>
          </>
        )}
      </div>
      <div className="relative mt-6 h-48" onMouseLeave={() => setActive(null)}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-border" aria-hidden />
        <span className="tabular absolute -top-2.5 right-0 bg-card pl-2 text-xs text-muted-foreground" aria-hidden>
          {formatINR(max)}
        </span>
        <div className={cn("flex h-full items-end", gap)} aria-hidden>
          {data.map((d, i) => (
            <button
              key={d.date}
              type="button"
              tabIndex={-1}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="group flex h-full flex-1 items-end"
            >
              <span
                className={cn(
                  "block w-full rounded-t-[4px] transition-colors",
                  d.revenue === 0 ? "h-[2px] bg-border" : active === i ? "bg-gold" : "bg-cocoa group-hover:bg-gold",
                )}
                style={d.revenue ? { height: `${Math.max(3, (d.revenue / max) * 100)}%` } : undefined}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="tabular mt-2 flex justify-between text-xs text-muted-foreground" aria-hidden>
        <span>{label(data[0].date)}</span>
        <span>{label(data[data.length - 1].date)}</span>
      </div>
      <table className="sr-only">
        <caption>Daily revenue</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Orders</th>
            <th>Revenue</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{label(d.date)}</td>
              <td>{d.orders}</td>
              <td>{formatINR(d.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
