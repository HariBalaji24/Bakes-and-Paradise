import { describe, expect, it } from "vitest";
import {
  buildQuote,
  couponDiscount,
  deliveryFeeFor,
  earliestDeliveryDate,
  priceLine,
  PricingError,
  validateDeliveryDate,
  type CouponLike,
  type PricingProduct,
  type StoreSettings,
} from "./pricing";

const settings: StoreSettings = {
  deliveryFee: 8000,
  freeDeliveryThreshold: 150000,
  leadTimeHours: 24,
  blockedDates: ["2026-12-25"],
  timeSlots: ["10-12"],
  acceptingOrders: true,
  maxQtyPerItem: 10,
  pickupAddress: "x",
};

const cake: PricingProduct = {
  id: "cake",
  name: "Chocolate Cake",
  basePrice: 55000,
  isAvailable: true,
  allowsMessage: true,
  options: [
    { id: "w05", type: "Weight", label: "0.5 kg", priceDelta: 0, multiplier: 1 },
    { id: "w1", type: "Weight", label: "1 kg", priceDelta: 0, multiplier: 1.9 },
    { id: "egg", type: "Egg / Eggless", label: "With egg", priceDelta: 0, multiplier: 1 },
    { id: "eggless", type: "Egg / Eggless", label: "Eggless", priceDelta: 4000, multiplier: 1 },
    { id: "t-choc", type: "Toppings", label: "Chocolate shavings", priceDelta: 3000, multiplier: 1, isMulti: true },
    { id: "t-fruit", type: "Toppings", label: "Fresh fruits", priceDelta: 6000, multiplier: 1, isMulti: true },
  ],
};

const brownie: PricingProduct = {
  id: "brownie",
  name: "Brownie",
  basePrice: 32000,
  isAvailable: true,
  allowsMessage: false,
  options: [{ id: "b4", type: "Box", label: "Box of 4", priceDelta: 0, multiplier: 1 }],
};

const coupon = (over: Partial<CouponLike> = {}): CouponLike => ({
  code: "WELCOME10",
  type: "PERCENT",
  value: 10,
  minOrder: 50000,
  maxDiscount: 20000,
  expiresAt: null,
  usageLimit: null,
  usedCount: 0,
  isActive: true,
  ...over,
});

describe("priceLine", () => {
  it("applies (base + deltas) × multipliers, rounded to whole rupees", () => {
    const line = priceLine(cake, { productId: "cake", optionIds: ["w1", "eggless"], quantity: 2 });
    // (550 + 40) × 1.9 = 1121
    expect(line.unitPrice).toBe(112100);
    expect(line.lineTotal).toBe(224200);
    expect(line.options).toEqual([
      { type: "Weight", label: "1 kg" },
      { type: "Egg / Eggless", label: "Eggless" },
    ]);
  });

  it("allows zero or many choices in multi-select groups, each priced", () => {
    const none = priceLine(cake, { productId: "cake", optionIds: ["w05", "egg"], quantity: 1 });
    expect(none.unitPrice).toBe(55000);
    const both = priceLine(cake, { productId: "cake", optionIds: ["t-fruit", "w05", "egg", "t-choc"], quantity: 1 });
    // 550 + 30 + 60, listed in the product's option order
    expect(both.unitPrice).toBe(64000);
    expect(both.options.map((o) => o.label)).toEqual(["0.5 kg", "With egg", "Chocolate shavings", "Fresh fruits"]);
  });

  it("keeps other notes and caps their length", () => {
    const line = priceLine(cake, { productId: "cake", optionIds: ["w05", "egg"], quantity: 1, notes: " Unicorn theme " });
    expect(line.notes).toBe("Unicorn theme");
    expect(() => priceLine(cake, { productId: "cake", optionIds: ["w05", "egg"], quantity: 1, notes: "x".repeat(301) })).toThrow(
      /300/,
    );
  });

  it("requires one choice in every option group", () => {
    expect(() => priceLine(cake, { productId: "cake", optionIds: ["w1"], quantity: 1 })).toThrow(/Egg \/ Eggless/);
  });

  it("rejects two choices in the same group", () => {
    expect(() => priceLine(cake, { productId: "cake", optionIds: ["w1", "w05", "egg"], quantity: 1 })).toThrow(PricingError);
  });

  it("rejects options from another product", () => {
    expect(() => priceLine(cake, { productId: "cake", optionIds: ["w1", "b4", "egg"], quantity: 1 })).toThrow(/Invalid option/);
  });

  it("validates quantity and availability", () => {
    expect(() => priceLine(cake, { productId: "cake", optionIds: ["w1", "egg"], quantity: 0 })).toThrow(/Quantity/);
    expect(() => priceLine(cake, { productId: "cake", optionIds: ["w1", "egg"], quantity: 1.5 })).toThrow(/Quantity/);
    expect(() =>
      priceLine({ ...cake, isAvailable: false }, { productId: "cake", optionIds: ["w1", "egg"], quantity: 1 }),
    ).toThrow(/not available/);
  });

  it("limits the cake message to 30 characters and only where allowed", () => {
    expect(priceLine(cake, { productId: "cake", optionIds: ["w05", "egg"], quantity: 1, message: " Happy Birthday " }).message).toBe(
      "Happy Birthday",
    );
    expect(() =>
      priceLine(cake, { productId: "cake", optionIds: ["w05", "egg"], quantity: 1, message: "x".repeat(31) }),
    ).toThrow(/30/);
    expect(() => priceLine(brownie, { productId: "brownie", optionIds: ["b4"], quantity: 1, message: "Hi" })).toThrow();
  });
});

describe("couponDiscount", () => {
  it("applies percent with a cap", () => {
    expect(couponDiscount(coupon(), 100000).discount).toBe(10000);
    expect(couponDiscount(coupon(), 500000).discount).toBe(20000); // capped at ₹200
  });

  it("applies flat amounts, never above the subtotal", () => {
    expect(couponDiscount(coupon({ type: "FLAT", value: 15000, maxDiscount: null }), 60000).discount).toBe(15000);
    expect(couponDiscount(coupon({ type: "FLAT", value: 90000, maxDiscount: null, minOrder: 0 }), 60000).discount).toBe(60000);
  });

  it("rejects expired, inactive, used-up and below-minimum coupons", () => {
    const now = new Date("2026-06-01");
    expect(couponDiscount(coupon({ expiresAt: new Date("2026-05-01") }), 100000, now).error).toMatch(/expired/);
    expect(couponDiscount(coupon({ isActive: false }), 100000).error).toMatch(/active/);
    expect(couponDiscount(coupon({ usageLimit: 5, usedCount: 5 }), 100000).error).toMatch(/limit/);
    expect(couponDiscount(coupon(), 40000).error).toMatch(/₹100 more/);
  });
});

describe("delivery fee", () => {
  it("is free for pickup and above the threshold", () => {
    expect(deliveryFeeFor("PICKUP", 1000, settings)).toBe(0);
    expect(deliveryFeeFor("DELIVERY", 150000, settings)).toBe(0);
    expect(deliveryFeeFor("DELIVERY", 149900, settings)).toBe(8000);
  });
});

describe("buildQuote", () => {
  it("recalculates totals from server data only", () => {
    const q = buildQuote({
      products: [cake, brownie],
      lines: [
        { productId: "cake", optionIds: ["w1", "egg"], quantity: 1 }, // 1045
        { productId: "brownie", optionIds: ["b4"], quantity: 1 }, // 320
      ],
      fulfilment: "DELIVERY",
      coupon: coupon(),
      settings,
    });
    expect(q.subtotal).toBe(136500);
    expect(q.discount).toBe(13600); // 10% = 136.5 -> floored to ₹136
    expect(q.deliveryFee).toBe(8000); // 1229 after discount < 1500
    expect(q.total).toBe(136500 - 13600 + 8000);
    expect(q.couponCode).toBe("WELCOME10");
  });

  it("rejects unknown products and empty carts", () => {
    expect(() => buildQuote({ products: [], lines: [], fulfilment: "PICKUP", coupon: null, settings })).toThrow(/empty/);
    expect(() =>
      buildQuote({ products: [], lines: [{ productId: "x", optionIds: [], quantity: 1 }], fulfilment: "PICKUP", coupon: null, settings }),
    ).toThrow(/no longer exists/);
  });
});

describe("delivery dates", () => {
  const now = new Date("2026-12-04T10:00:00+05:30");

  it("honours lead time in IST", () => {
    expect(earliestDeliveryDate(24, now)).toBe("2026-12-05");
    expect(validateDeliveryDate("2026-12-04", settings, now)).toMatch(/24 hours/);
    expect(validateDeliveryDate("2026-12-05", settings, now)).toBeNull();
  });

  it("blocks blocked dates and far-future dates", () => {
    expect(validateDeliveryDate("2026-12-25", settings, now)).toMatch(/not taking/);
    expect(validateDeliveryDate("2027-06-01", settings, now)).toMatch(/60 days/);
    expect(validateDeliveryDate("not-a-date", settings, now)).toMatch(/valid/);
  });
});
