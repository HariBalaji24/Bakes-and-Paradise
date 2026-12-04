import { NextResponse } from "next/server";
import { requireAdmin } from "@/auth";
import { parseJson, route } from "@/lib/api";
import { db } from "@/lib/db";
import { customRequestUpdateSchema } from "@/lib/validators";

export const PATCH = route<RouteContext<"/api/admin/custom-requests/[id]">>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const data = await parseJson(req, customRequestUpdateSchema);
  const request = await db.customRequest.update({ where: { id }, data });
  return NextResponse.json({ request });
});
