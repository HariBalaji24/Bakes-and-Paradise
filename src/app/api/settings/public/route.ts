import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { earliestDeliveryDate } from "@/lib/pricing";
import { razorpayConfigured } from "@/lib/razorpay";
import { getSettings } from "@/lib/settings";

export const GET = route(async () => {
  const s = await getSettings();
  return NextResponse.json(
    {
      deliveryFee: s.deliveryFee,
      freeDeliveryThreshold: s.freeDeliveryThreshold,
      leadTimeHours: s.leadTimeHours,
      blockedDates: s.blockedDates,
      timeSlots: s.timeSlots,
      acceptingOrders: s.acceptingOrders,
      maxQtyPerItem: s.maxQtyPerItem,
      pickupAddress: s.pickupAddress,
      earliestDate: earliestDeliveryDate(s.leadTimeHours),
      onlinePayments: razorpayConfigured(),
      razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? null, // public key only
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});
