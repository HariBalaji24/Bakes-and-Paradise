import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { istDateString } from "@/lib/pricing";

// An order "counts" toward sales once it's paid online or placed as COD, and isn't cancelled.
const COUNTED = { OR: [{ paymentStatus: "PAID" as const }, { paymentStatus: "COD" as const }], NOT: { status: "CANCELLED" as const } };
const RANGES = [7, 30, 90] as const;
const DAY = 86400_000;

type Row = { label: string; value: number; count: number };
const top = (m: Map<string, { value: number; count: number }>, n = 8): Row[] =>
  [...m.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.value - a.value).slice(0, n);
const bump = (m: Map<string, { value: number; count: number }>, k: string, value: number, count = 1) => {
  const r = m.get(k) ?? { value: 0, count: 0 };
  r.value += value;
  r.count += count;
  m.set(k, r);
};

// Dashboard numbers. Days are India Standard Time. ?range=7|30|90 (default 30).
export const GET = route(async (req: Request) => {
  await requireAdmin();
  const asked = Number(new URL(req.url).searchParams.get("range"));
  const range = (RANGES as readonly number[]).includes(asked) ? asked : 30;

  const today = istDateString(new Date());
  const startOfToday = new Date(`${today}T00:00:00+05:30`);
  const from = new Date(startOfToday.getTime() - (range - 1) * DAY);
  const prevFrom = new Date(from.getTime() - range * DAY);
  const todayDate = new Date(`${today}T00:00:00Z`);

  const [todayAgg, statusCounts, newRequests, current, previous, dueToday, recentOrders, phonesBefore] = await Promise.all([
    db.order.aggregate({ _sum: { total: true }, _count: true, where: { createdAt: { gte: startOfToday }, ...COUNTED } }),
    db.order.groupBy({ by: ["status"], _count: true, where: { status: { in: ["PENDING", "CONFIRMED", "BAKING", "OUT_FOR_DELIVERY"] } } }),
    db.customRequest.count({ where: { status: "NEW" } }),
    db.order.findMany({
      where: { createdAt: { gte: from }, ...COUNTED },
      select: {
        createdAt: true,
        total: true,
        phone: true,
        paymentMethod: true,
        fulfilment: true,
        timeSlot: true,
        items: { select: { name: true, quantity: true, lineTotal: true, product: { select: { category: { select: { name: true } } } } } },
      },
    }),
    db.order.aggregate({ _sum: { total: true }, _count: true, where: { createdAt: { gte: prevFrom, lt: from }, ...COUNTED } }),
    db.order.findMany({
      where: { deliveryDate: todayDate, status: { in: ["CONFIRMED", "BAKING", "OUT_FOR_DELIVERY"] } },
      orderBy: [{ timeSlot: "asc" }, { seq: "asc" }],
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        timeSlot: true,
        status: true,
        fulfilment: true,
        items: { select: { name: true, quantity: true, options: true, message: true } },
      },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, customerName: true, total: true, status: true, paymentStatus: true, createdAt: true },
    }),
    // Phones that had ordered before this period, to tell new customers from returning ones.
    db.order.findMany({ where: { createdAt: { lt: from }, ...COUNTED }, select: { phone: true }, distinct: ["phone"] }),
  ]);

  // Daily series
  const series = new Map<string, { date: string; orders: number; revenue: number }>();
  for (let i = 0; i < range; i++) {
    const d = istDateString(new Date(from.getTime() + i * DAY));
    series.set(d, { date: d, orders: 0, revenue: 0 });
  }

  const products = new Map<string, { value: number; count: number }>();
  const categories = new Map<string, { value: number; count: number }>();
  const payment = new Map<string, { value: number; count: number }>();
  const fulfilment = new Map<string, { value: number; count: number }>();
  const slots = new Map<string, { value: number; count: number }>();
  const phoneCounts = new Map<string, number>();
  let revenue = 0;

  for (const o of current) {
    revenue += o.total;
    const row = series.get(istDateString(o.createdAt));
    if (row) { row.orders++; row.revenue += o.total; }
    bump(payment, o.paymentMethod === "COD" ? "Cash on delivery" : "Online", o.total);
    bump(fulfilment, o.fulfilment === "PICKUP" ? "Pickup" : "Delivery", o.total);
    bump(slots, o.timeSlot, o.total);
    phoneCounts.set(o.phone, (phoneCounts.get(o.phone) ?? 0) + 1);
    for (const it of o.items) {
      bump(products, it.name, it.lineTotal, it.quantity);
      bump(categories, it.product?.category.name ?? "Other", it.lineTotal, it.quantity);
    }
  }

  const before = new Set(phonesBefore.map((p) => p.phone));
  const customers = phoneCounts.size;
  const returning = [...phoneCounts.entries()].filter(([phone, n]) => n > 1 || before.has(phone)).length;
  const orders = current.length;
  const prevOrders = previous._count;
  const prevRevenue = previous._sum.total ?? 0;
  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;

  return NextResponse.json({
    range,
    today: { orders: todayAgg._count, revenue: todayAgg._sum.total ?? 0 },
    pipeline: { pending: count("PENDING"), confirmed: count("CONFIRMED"), baking: count("BAKING"), out: count("OUT_FOR_DELIVERY") },
    newRequests,
    totals: {
      revenue,
      orders,
      aov: orders ? Math.round(revenue / orders) : 0,
      customers,
      returning,
      prev: { revenue: prevRevenue, orders: prevOrders, aov: prevOrders ? Math.round(prevRevenue / prevOrders) : 0 },
    },
    daily: [...series.values()],
    topProducts: top(products, 8),
    categories: top(categories, 6),
    payment: top(payment),
    fulfilment: top(fulfilment),
    slots: top(slots).sort((a, b) => a.label.localeCompare(b.label)),
    dueToday,
    recentOrders,
  });
});
