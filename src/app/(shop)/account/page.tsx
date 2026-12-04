import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { auth } from "@/auth";
import { PageBand } from "@/components/piping";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { customerSignOut } from "../login/actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const STATUS: Record<string, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  BAKING: "Baking",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function AccountPage() {
  const session = await auth();
  if (session?.user?.role !== "customer") redirect("/login?next=/account");

  const customer = await db.customer.findUnique({ where: { id: session.user.id } });
  if (!customer) redirect("/login?next=/account");

  // Orders placed while signed in, plus earlier guest orders that used this (Google-verified) email.
  const orders = await db.order.findMany({
    where: {
      OR: [{ customerId: customer.id }, { customerId: null, email: { equals: customer.email, mode: "insensitive" } }],
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      orderNumber: true,
      status: true,
      total: true,
      deliveryDate: true,
      timeSlot: true,
      fulfilment: true,
      items: { select: { quantity: true } },
    },
  });

  return (
    <>
      <PageBand title={customer.name ? `Hello, ${customer.name.split(" ")[0]}` : "Your account"} intro={`Signed in with Google as ${customer.email}.`}>
        <form action={customerSignOut} className="mt-6">
          <button type="submit" className="inline-flex h-11 items-center rounded-full border border-cocoa/25 px-6 text-sm font-semibold transition-colors hover:border-cream hover:bg-cream">
            Sign out
          </button>
        </form>
      </PageBand>

      <div className="mx-auto max-w-7xl px-5 pt-14 pb-28 sm:px-8">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your orders</h2>

        {orders.length === 0 ? (
          <div className="mt-6 max-w-md">
            <p className="text-lg text-cocoa-soft">No orders yet. When you order while signed in, it will show up here.</p>
            <Link href="/menu" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-cocoa px-7 font-semibold text-cream transition-colors hover:bg-cocoa-soft">
              See the menu <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : (
          <ul className="mt-8 divide-y divide-cocoa/10 border-y border-cocoa/10">
            {orders.map((o) => {
              const count = o.items.reduce((n, i) => n + i.quantity, 0);
              return (
                <li key={o.orderNumber}>
                  <Link href={`/order/${o.orderNumber}`} className="group flex flex-wrap items-center gap-x-8 gap-y-2 py-5 transition-colors hover:bg-cream-deep/50 sm:px-3">
                    <span className="tabular min-w-36 font-semibold">{o.orderNumber}</span>
                    <span className="min-w-44 text-cocoa-soft">
                      {o.fulfilment === "DELIVERY" ? "Delivery" : "Pickup"} {day.format(o.deliveryDate)}, {o.timeSlot}
                    </span>
                    <span className="min-w-20 text-cocoa-soft">
                      {count} {count === 1 ? "item" : "items"}
                    </span>
                    <span className="rounded-full bg-blush px-3 py-1 text-sm font-medium">{STATUS[o.status] ?? o.status}</span>
                    <span className="tabular ml-auto font-semibold">{formatINR(o.total)}</span>
                    <ArrowRight className="size-4 text-cocoa-soft transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
