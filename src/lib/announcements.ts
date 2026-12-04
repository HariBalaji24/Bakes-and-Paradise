import "server-only";
import { db } from "@/lib/db";
import { announcementSchema, type Announcement } from "@/lib/validators";

const KEY = "announcements";

export async function getAnnouncements(): Promise<Announcement[]> {
  const row = await db.setting.findUnique({ where: { key: KEY } });
  const raw = Array.isArray(row?.value) ? row.value : [];
  return raw.flatMap((a) => {
    const p = announcementSchema.safeParse(a);
    return p.success ? [p.data] : [];
  });
}

export async function saveAnnouncements(list: Announcement[]) {
  await db.setting.upsert({ where: { key: KEY }, create: { key: KEY, value: list }, update: { value: list } });
  return list;
}

/** Active announcements whose date window includes today (store time, IST). */
export async function getLiveAnnouncements(): Promise<Announcement[]> {
  const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
  const all = await getAnnouncements().catch(() => []);
  return all.filter((a) => a.isActive && (!a.startsAt || a.startsAt <= today) && (!a.endsAt || a.endsAt >= today));
}
