import { z } from "zod";
import { MESSAGE_MAX, NOTES_MAX } from "@/lib/pricing";

// Strips HTML tags and control characters from free text.
export const cleanText = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .pipe(z.string().max(max));

// Empty form inputs arrive as "": treat them as "not given" before coercing (Number("") is 0).
const blankToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema);

/** Maps Zod issues to { field: message }, the same shape the API returns in error.details. */
export function fieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const i of error.issues) fields[i.path.join(".") || "_"] ??= i.message;
  return fields;
}

const optionalText = (max: number) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), cleanText(max).optional());

export const phoneSchema = z
  .string()
  .transform((s) => s.replace(/[\s-]/g, "").replace(/^\+?91/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"));

export const cartLineSchema = z.object({
  productId: z.string().min(1).max(40),
  optionIds: z.array(z.string().min(1).max(40)).max(30),
  quantity: z.number().int().min(1).max(50),
  message: optionalText(MESSAGE_MAX),
  notes: optionalText(NOTES_MAX),
});

export const quoteSchema = z.object({
  items: z.array(cartLineSchema).min(1, "Your cart is empty").max(30),
  fulfilment: z.enum(["DELIVERY", "PICKUP"]),
  couponCode: optionalText(30),
});

export const checkoutSchema = quoteSchema
  .extend({
    customerName: cleanText(80).pipe(z.string().min(2, "Enter your name")),
    phone: phoneSchema,
    email: z.preprocess((v) => (v === "" ? undefined : v), z.email("Enter a valid email").max(120).optional()),
    addressLine: optionalText(300),
    landmark: optionalText(120),
    city: optionalText(60),
    pincode: z.preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{6}$/, "Enter a 6-digit pincode").optional()),
    deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
    timeSlot: cleanText(60).pipe(z.string().min(1, "Choose a time slot")),
    notes: optionalText(500),
    paymentMethod: z.enum(["ONLINE", "COD"]),
  })
  .superRefine((v, ctx) => {
    if (v.fulfilment === "DELIVERY") {
      if (!v.addressLine || v.addressLine.length < 8)
        ctx.addIssue({ code: "custom", path: ["addressLine"], message: "Enter your full delivery address" });
      if (!v.pincode) ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter your pincode" });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1).max(60),
  razorpay_payment_id: z.string().min(1).max(60),
  razorpay_signature: z.string().min(1).max(200),
});

export const trackSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^CS-\d{4}-\d{6}$/, "Order ID looks like CS-2026-000123"),
  phone: phoneSchema,
});

export const customRequestSchema = z.object({
  name: cleanText(80).pipe(z.string().min(2, "Enter your name")),
  phone: phoneSchema,
  email: z.preprocess((v) => (v === "" ? undefined : v), z.email().max(120).optional()),
  occasion: optionalText(80),
  flavour: optionalText(80),
  weightKg: blankToUndefined(z.coerce.number().min(0.5, "Minimum 0.5 kg").max(10, "Maximum 10 kg").optional()),
  // Form posts send "true"/"false" strings; z.coerce.boolean would turn "false" into true.
  isEggless: z.preprocess((v) => v === true || v === "true", z.boolean()),
  requiredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  budget: blankToUndefined(z.coerce.number().int().min(0).max(1_000_000).optional()),
  description: cleanText(1500).pipe(z.string().min(10, "Tell us a little more about the cake")),
});

export const couponValidateSchema = z.object({
  code: cleanText(30).pipe(z.string().min(1)),
  subtotal: z.number().int().min(0).optional(),
  items: z.array(cartLineSchema).max(30).optional(),
});

// ---------- Admin ----------

export const optionInputSchema = z.object({
  type: cleanText(40).pipe(z.string().min(1)),
  label: cleanText(60).pipe(z.string().min(1)),
  priceDelta: z.number().int().min(-10_000_000).max(10_000_000).default(0),
  multiplier: z.number().min(0.1).max(20).default(1),
  isMulti: z.boolean().default(false),
  isDefault: z.boolean().default(false),
});

export const productInputSchema = z.object({
  name: cleanText(100).pipe(z.string().min(2)),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes").max(120).optional(),
  description: cleanText(1000).pipe(z.string().min(5)),
  subcategory: optionalText(60),
  categoryId: z.string().min(1),
  basePrice: z.number().int().min(100).max(10_000_000),
  images: z
    .array(z.string().max(500).refine((s) => /^https:\/\//.test(s) || /^\/[\w\-./]+$/.test(s), "Invalid image URL"))
    .max(8)
    .default([]),
  isEggless: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  allowsMessage: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  options: z.array(optionInputSchema).max(40).default([]),
});

export const couponInputSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "3–30 letters/numbers"),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.number().int().min(1),
  minOrder: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(0).nullable().default(null),
  expiresAt: z.preprocess((v) => (v === "" ? null : v), z.coerce.date().nullable().default(null)),
  usageLimit: z.number().int().min(1).nullable().default(null),
  isActive: z.boolean().default(true),
}).refine((c) => c.type === "FLAT" || c.value <= 100, { path: ["value"], message: "Percent must be 1–100" });

export const settingsInputSchema = z.object({
  deliveryFee: z.number().int().min(0),
  freeDeliveryThreshold: z.number().int().min(0),
  leadTimeHours: z.number().int().min(0).max(24 * 14),
  blockedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(366),
  timeSlots: z.array(cleanText(60).pipe(z.string().min(1))).min(1).max(12),
  acceptingOrders: z.boolean(),
  maxQtyPerItem: z.number().int().min(1).max(100),
  pickupAddress: cleanText(300),
});

export const orderStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "BAKING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
  note: optionalText(200),
});

export const customRequestUpdateSchema = z.object({
  status: z.enum(["NEW", "QUOTED", "ACCEPTED", "DECLINED"]).optional(),
  adminNotes: optionalText(1000),
});

// ---------- Announcements / offers ----------

export const announcementSchema = z.object({
  id: z.string().min(1).max(40),
  title: cleanText(80).pipe(z.string().min(2, "Give it a short title")),
  body: optionalText(240),
  badge: optionalText(24),
  ctaLabel: optionalText(30),
  href: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .string()
      .max(300)
      .refine((s) => /^https:\/\//.test(s) || /^\/[\w\-./?=&%#]*$/.test(s), "Use a site path like /menu or an https:// link")
      .optional(),
  ),
  image: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().max(500).refine((s) => /^https:\/\//.test(s) || /^\/[\w\-./]+$/.test(s), "Invalid image URL").optional(),
  ),
  tone: z.enum(["cocoa", "blush", "gold", "mint"]).default("cocoa"),
  isActive: z.boolean().default(true),
  showInBar: z.boolean().default(false),
  startsAt: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null)),
  endsAt: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null)),
});

export const announcementsInputSchema = z.object({ announcements: z.array(announcementSchema).max(20) });

export type Announcement = z.infer<typeof announcementSchema>;
