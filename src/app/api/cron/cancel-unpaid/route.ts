import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { cancelStaleUnpaidOrders } from "@/lib/orders";

// Called by Vercel Cron (see vercel.json) or any external scheduler with
// "Authorization: Bearer $CRON_SECRET". Unpaid orders are also cancelled
// lazily whenever orders are tracked or listed, so a missed run is harmless.
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) throw new ApiError(401, "Unauthorized", "UNAUTHORIZED");
  const cancelled = await cancelStaleUnpaidOrders();
  return NextResponse.json({ ok: true, cancelled });
});
