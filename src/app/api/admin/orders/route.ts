import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/auth";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { cancelStaleUnpaidOrders } from "@/lib/orders";
import type { Prisma } from "@/generated/prisma/client";

const querySchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "BAKING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]).optional(),
  q: z.string().trim().max(60).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const GET = route(async (req) => {
  await requireAdmin();
  const { status, q, date, page } = querySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  await cancelStaleUnpaidOrders();
  const pageSize = 25;
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(date ? { deliveryDate: new Date(`${date}T00:00:00Z`) } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { customerName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : {}),
  };
  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        phone: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        fulfilment: true,
        deliveryDate: true,
        timeSlot: true,
        total: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
    db.order.count({ where }),
  ]);
  return NextResponse.json({ orders, total, page, pages: Math.ceil(total / pageSize) });
});
