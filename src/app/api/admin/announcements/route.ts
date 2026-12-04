import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { parseJson, route } from "@/lib/api";
import { getAnnouncements, saveAnnouncements } from "@/lib/announcements";
import { announcementsInputSchema } from "@/lib/validators";

export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json({ announcements: await getAnnouncements() });
});

// Replaces the whole list (it's small and edited as one board).
export const PUT = route(async (req) => {
  await requireAdmin();
  const { announcements } = await parseJson(req, announcementsInputSchema);
  await saveAnnouncements(announcements);
  revalidatePath("/", "layout");
  return NextResponse.json({ announcements });
});
