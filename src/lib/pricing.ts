// Pure pricing logic shared by the quote endpoint, order creation and tests.
// The server ALWAYS recalculates prices with these functions. Client prices are never trusted.
// All amounts are integer paise.

export type PricingOption = {
  id: string;
  type: string;
  label: string;
  priceDelta: number;
  multiplier: number;
  isMulti?: boolean;
};

export type PricingProduct = {
  id: string;
  name: string;
  basePrice: number;
  isAvailable: boolean;
  allowsMessage: boolean;
  images?: string[];
  options: PricingOption[];
};

export type CartLineInput = {
  productId: string;
  optionIds: string[];
  quantity: number;
  message?: string | null;
  notes?: string | null;
};

export type StoreSettings = {
  deliveryFee: number;
  freeDeliveryThreshold: number;
  leadTimeHours: number;
  blockedDates: string[];
  timeSlots: string[];
  acceptingOrders: boolean;
  maxQtyPerItem: number;
  pickupAddress: string;
};

export type CouponLike = {
  code: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export class PricingError extends Error {
  constructor(
    message: string,
    public code = "PRICING_ERROR",
  ) {
    super(message);
  }
}

export const MESSAGE_MAX = 30;
export const NOTES_MAX = 300;

export type PricedLine = {
  productId: string;
  name: string;
  imageUrl: string | null;
  options: { type: string; label: string }[];
  message: string | null;
  notes: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

/** unit price = (basePrice + Σ priceDelta) × Π multiplier, rounded to whole rupees */
export function priceLine(product: PricingProduct, line: CartLineInput, maxQty = 20): PricedLine {
  if (!product.isAvailable) throw new PricingError(`${product.name} is not available right now`, "UNAVAILABLE");
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > maxQty)
    throw new PricingError(`Quantity for ${product.name} must be between 1 and ${maxQty}`, "BAD_QUANTITY");

  const byId = new Map(product.options.map((o) => [o.id, o]));
  const groups = [...new Set(product.options.map((o) => o.type))];
  const multiGroups = new Set(product.options.filter((o) => o.isMulti).map((o) => o.type));
  const chosen = new Map<string, PricingOption[]>();

  for (const id of new Set(line.optionIds)) {
    const opt = byId.get(id);
    if (!opt) throw new PricingError(`Invalid option for ${product.name}`, "BAD_OPTION");
    const list = chosen.get(opt.type) ?? [];
    if (list.length && !multiGroups.has(opt.type))
      throw new PricingError(`Choose only one ${opt.type} for ${product.name}`, "BAD_OPTION");
    chosen.set(opt.type, [...list, opt]);
  }
  for (const g of groups) {
    if (!multiGroups.has(g) && !chosen.has(g))
      throw new PricingError(`Please choose ${g} for ${product.name}`, "MISSING_OPTION");
  }

  const text = (v: string | null | undefined, max: number, what: string) => {
    if (!v || !v.trim()) return null;
    if (!product.allowsMessage) throw new PricingError(`${product.name} does not take a ${what}`, "BAD_MESSAGE");
    const t = v.trim();
    if (t.length > max) throw new PricingError(`${what[0].toUpperCase()}${what.slice(1)} must be ${max} characters or fewer`, "BAD_MESSAGE");
    return t;
  };
  const message = text(line.message, MESSAGE_MAX, "message");
  const notes = text(line.notes, NOTES_MAX, "note");

  // Keep the product's option order (groups in order, then options within a group).
  const ordered = groups.flatMap((g) => {
    const picked = new Set((chosen.get(g) ?? []).map((o) => o.id));
    return product.options.filter((o) => o.type === g && picked.has(o.id));
  });
  const delta = ordered.reduce((s, o) => s + o.priceDelta, 0);
  const mult = ordered.reduce((m, o) => m * o.multiplier, 1);
  // Round to whole rupees so customers never see paise.
  const unitPrice = Math.round(((product.basePrice + delta) * mult) / 100) * 100;
  if (unitPrice <= 0) throw new PricingError(`Invalid price for ${product.name}`);

  return {
    productId: product.id,
    name: product.name,
    imageUrl: product.images?.[0] ?? null,
    options: ordered.map((o) => ({ type: o.type, label: o.label })),
    message,
    notes,
    unitPrice,
    quantity: line.quantity,
    lineTotal: unitPrice * line.quantity,
  };
}

export function couponDiscount(
  coupon: CouponLike | null,
  subtotal: number,
  now = new Date(),
): { discount: number; error?: string } {
  if (!coupon) return { discount: 0 };
  if (!coupon.isActive) return { discount: 0, error: "This coupon is no longer active" };
  if (coupon.expiresAt && coupon.expiresAt.getTime() < now.getTime()) return { discount: 0, error: "This coupon has expired" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return { discount: 0, error: "This coupon has reached its usage limit" };
  if (subtotal < coupon.minOrder)
    return { discount: 0, error: `Add items worth ₹${Math.ceil((coupon.minOrder - subtotal) / 100)} more to use this coupon` };

  let discount = coupon.type === "PERCENT" ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, subtotal);
  discount = Math.floor(discount / 100) * 100; // whole rupees
  return { discount };
}

export function deliveryFeeFor(fulfilment: "DELIVERY" | "PICKUP", amountAfterDiscount: number, s: StoreSettings) {
  if (fulfilment === "PICKUP") return 0;
  if (s.freeDeliveryThreshold > 0 && amountAfterDiscount >= s.freeDeliveryThreshold) return 0;
  return s.deliveryFee;
}

export type Quote = {
  lines: PricedLine[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  couponError?: string;
  deliveryFee: number;
  total: number;
};

export function buildQuote(args: {
  products: PricingProduct[];
  lines: CartLineInput[];
  fulfilment: "DELIVERY" | "PICKUP";
  coupon: CouponLike | null;
  settings: StoreSettings;
  now?: Date;
}): Quote {
  if (args.lines.length === 0) throw new PricingError("Your cart is empty", "EMPTY_CART");
  const byId = new Map(args.products.map((p) => [p.id, p]));
  const lines = args.lines.map((l) => {
    const p = byId.get(l.productId);
    if (!p) throw new PricingError("A product in your cart no longer exists", "UNKNOWN_PRODUCT");
    return priceLine(p, l, args.settings.maxQtyPerItem);
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const { discount, error } = couponDiscount(args.coupon, subtotal, args.now);
  const deliveryFee = deliveryFeeFor(args.fulfilment, subtotal - discount, args.settings);
  return {
    lines,
    subtotal,
    discount,
    couponCode: discount > 0 && args.coupon ? args.coupon.code : null,
    couponError: error,
    deliveryFee,
    total: subtotal - discount + deliveryFee,
  };
}

// ---------- Delivery dates (all in India Standard Time) ----------

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** YYYY-MM-DD in IST for a given instant */
export function istDateString(d: Date) {
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Earliest date a customer may pick, honouring the lead time. */
export function earliestDeliveryDate(leadTimeHours: number, now = new Date()) {
  return istDateString(new Date(now.getTime() + leadTimeHours * 3600_000));
}

export function validateDeliveryDate(date: string, s: StoreSettings, now = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Choose a valid date";
  if (date < earliestDeliveryDate(s.leadTimeHours, now))
    return `Please order at least ${s.leadTimeHours} hours in advance`;
  if (s.blockedDates.includes(date)) return "We are not taking orders for that date";
  const max = istDateString(new Date(now.getTime() + 60 * 86400_000));
  if (date > max) return "Orders can be placed up to 60 days ahead";
  return null;
}
