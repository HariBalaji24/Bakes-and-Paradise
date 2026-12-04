import "server-only";
import { db } from "@/lib/db";
import type { StoreSettings } from "@/lib/pricing";

export const DEFAULT_SETTINGS: StoreSettings = {
  deliveryFee: 8000, // ₹80
  freeDeliveryThreshold: 150000, // ₹1,500
  leadTimeHours: 24,
  blockedDates: [],
  timeSlots: ["10:00 AM – 12:00 PM", "12:00 PM – 3:00 PM", "3:00 PM – 6:00 PM", "6:00 PM – 8:00 PM"],
  acceptingOrders: true,
  maxQtyPerItem: 20,
  pickupAddress: "12 Baker Street, Indiranagar, Bengaluru 560038",
};

const KEY = "store";

export async function getSettings(): Promise<StoreSettings> {
  const row = await db.setting.findUnique({ where: { key: KEY } });
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<StoreSettings>) ?? {}) };
}

export async function saveSettings(s: StoreSettings) {
  await db.setting.upsert({ where: { key: KEY }, create: { key: KEY, value: s }, update: { value: s } });
  return s;
}
