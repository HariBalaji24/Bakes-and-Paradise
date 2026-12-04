import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = route(async (req) => {
  await requireAdmin();
  const status = new URL(req.url).searchParams.get("status");
  const requests = await db.customRequest.findMany({
    where: status && ["NEW", "QUOTED", "ACCEPTED", "DECLINED"].includes(status) ? { status: status as "NEW" } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ requests });
});
