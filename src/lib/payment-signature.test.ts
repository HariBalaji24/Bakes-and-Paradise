import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyCheckoutSignature, verifyWebhookSignature } from "./payment-signature";

const keySecret = "test_key_secret";
const webhookSecret = "test_webhook_secret";

describe("verifyCheckoutSignature", () => {
  const razorpayOrderId = "order_ABC123";
  const razorpayPaymentId = "pay_XYZ789";
  const signature = createHmac("sha256", keySecret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest("hex");

  it("accepts a valid signature", () => {
    expect(verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature, keySecret })).toBe(true);
  });

  it("rejects a tampered payment id, order id or secret", () => {
    expect(verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId: "pay_other", signature, keySecret })).toBe(false);
    expect(verifyCheckoutSignature({ razorpayOrderId: "order_other", razorpayPaymentId, signature, keySecret })).toBe(false);
    expect(verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature, keySecret: "wrong" })).toBe(false);
  });

  it("rejects empty or malformed signatures without throwing", () => {
    expect(verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature: "", keySecret })).toBe(false);
    expect(verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature: "abc", keySecret })).toBe(false);
    expect(verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature, keySecret: "" })).toBe(false);
  });
});

describe("verifyWebhookSignature", () => {
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1" } } } });
  const sig = createHmac("sha256", webhookSecret).update(body).digest("hex");

  it("accepts the exact raw body", () => {
    expect(verifyWebhookSignature(body, sig, webhookSecret)).toBe(true);
  });

  it("rejects a re-serialised or modified body", () => {
    expect(verifyWebhookSignature(body.replace("pay_1", "pay_2"), sig, webhookSecret)).toBe(false);
    expect(verifyWebhookSignature(JSON.stringify(JSON.parse(body), null, 2), sig, webhookSecret)).toBe(false);
  });

  it("rejects a missing signature or secret", () => {
    expect(verifyWebhookSignature(body, null, webhookSecret)).toBe(false);
    expect(verifyWebhookSignature(body, sig, "")).toBe(false);
  });
});
