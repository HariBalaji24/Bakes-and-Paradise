import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { parseJson, route } from "@/lib/api";
import { getSettings, saveSettings } from "@/lib/settings";
import { settingsInputSchema } from "@/lib/validators";

export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json({ settings: await getSettings() });
});

export const PUT = route(async (req) => {
  await requireAdmin();
  const input = await parseJson(req, settingsInputSchema);
  const settings = await saveSettings({ ...input, blockedDates: [...new Set(input.blockedDates)].sort() });
  revalidatePath("/", "layout"); // FAQ copy on the home page shows delivery fees
  return NextResponse.json({ settings });
});
