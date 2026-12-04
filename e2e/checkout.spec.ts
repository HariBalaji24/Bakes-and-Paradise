import { createHmac } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { HAS_TEST_DATABASE, TEST_KEY_SECRET, TEST_WEBHOOK_SECRET } from "../playwright.config";

const PHONE = "9876543210";

/** Tests that create orders or webhook events must never run against the dev/production database. */
const needsTestDatabase = () =>
  test.skip(!HAS_TEST_DATABASE, "Writes to the database: set E2E_DATABASE_URL to a Neon test branch to run it");

/** Replaces Razorpay's checkout.js with a fake that "pays" and returns a correctly signed response. */
async function mockRazorpayCheckout(page: Page, outcome: "pay" | "dismiss") {
  await page.route("https://checkout.razorpay.com/v1/checkout.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
        window.Razorpay = function (opts) {
          this.on = function () {};
          this.open = async function () {
            if (${JSON.stringify(outcome)} === "dismiss") { setTimeout(() => opts.modal.ondismiss(), 50); return; }
            const paymentId = "pay_e2e_" + Math.random().toString(36).slice(2, 12);
            const sig = await window.__signPayment(opts.order_id, paymentId);
            setTimeout(() => opts.handler({ razorpay_order_id: opts.order_id, razorpay_payment_id: paymentId, razorpay_signature: sig }), 50);
          };
        };`,
    }),
  );
  await page.exposeFunction("__signPayment", (orderId: string, paymentId: string) =>
    createHmac("sha256", TEST_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex"),
  );
}

async function addChocolateCakeToCart(page: Page) {
  await page.goto("/product/chocolate-cake");
  await page.getByRole("radio", { name: /^1 kg/ }).click();
  await page.getByRole("checkbox", { name: /Chocolate shavings/ }).click();
  await page.getByLabel("Message on the cake").fill("Happy Birthday Asha");
  await page.getByRole("button", { name: /Add to cart/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();
  await expect(page).toHaveURL(/\/checkout/);
}

async function fillCheckout(page: Page, method: "Pay online" | "Cash on delivery") {
  await page.getByLabel("Name").fill("Asha Test");
  await page.getByLabel("Mobile number").fill(PHONE);
  await page.getByLabel("Address").fill("Flat 4B, Test Residency, 5th Cross");
  await page.getByLabel("Pincode").fill("560038");
  const dateInput = page.getByLabel("Date");
  const min = await dateInput.getAttribute("min");
  await dateInput.fill(min!);
  await page.locator("#slot-group").getByRole("radio").first().click();
  await page.getByRole("radio", { name: new RegExp(method) }).click();
}

test("cash on delivery order is confirmed and trackable", async ({ page }) => {
  needsTestDatabase();
  await addChocolateCakeToCart(page);
  await fillCheckout(page, "Cash on delivery");

  // Server-calculated total is shown before placing the order.
  await expect(page.getByText("Total", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(page).toHaveURL(/\/order\/CS-\d{4}-\d{6}\?placed=1/);
  await expect(page.getByRole("heading", { name: /Your order is in/ })).toBeVisible();
  await expect(page.getByText("Cash on delivery")).toBeVisible();
  await expect(page.getByText("“Happy Birthday Asha”")).toBeVisible();
});

test("online payment: verified signature confirms the order", async ({ page }) => {
  needsTestDatabase();
  await mockRazorpayCheckout(page, "pay");
  await addChocolateCakeToCart(page);
  await fillCheckout(page, "Pay online");
  await page.getByRole("button", { name: /^Pay / }).click();

  await expect(page).toHaveURL(/\/order\/CS-\d{4}-\d{6}\?placed=1/);
  await expect(page.getByText("Paid online")).toBeVisible();
  await expect(page.getByText("Confirmed")).toBeVisible();
});

test("abandoned payment can be retried from the order page", async ({ page }) => {
  needsTestDatabase();
  await mockRazorpayCheckout(page, "dismiss");
  await addChocolateCakeToCart(page);
  await fillCheckout(page, "Pay online");
  await page.getByRole("button", { name: /^Pay / }).click();

  await expect(page).toHaveURL(/\/order\/CS-\d{4}-\d{6}$/);
  await expect(page.getByText("Payment not completed")).toBeVisible();

  // Second attempt succeeds.
  await page.unroute("https://checkout.razorpay.com/v1/checkout.js");
  await page.evaluate(() => delete (window as { Razorpay?: unknown }).Razorpay);
  await mockRazorpayCheckout(page, "pay");
  await page.getByRole("button", { name: /Pay .* now/ }).click();
  await expect(page.getByText("Paid online")).toBeVisible({ timeout: 15_000 });
});

test("client-side prices are ignored: the server recalculates", async ({ request }) => {
  const res = await request.get("/api/products/chocolate-cake");
  const { product } = await res.json();
  const opts = product.options as { id: string; type: string; label: string }[];
  const pick = (type: string, label: string) => opts.find((o) => o.type === type && o.label === label)!.id;

  const quote = await request.post("/api/orders/quote", {
    data: {
      // Extra fields like unitPrice/total are not part of the contract and are ignored.
      items: [{ productId: product.id, optionIds: [pick("Weight", "0.5 kg"), pick("Egg / Eggless", "With egg"), pick("Filling", "Chef's choice (matches flavour)"), pick("Design", "Classic cream finish"), pick("Candles", "No candles")], quantity: 1, unitPrice: 1 }],
      fulfilment: "PICKUP",
      total: 1,
    },
  });
  expect(quote.ok()).toBeTruthy();
  const { quote: q } = await quote.json();
  expect(q.total).toBe(product.basePrice);
});

test("webhook rejects bad signatures and is idempotent", async ({ request }) => {
  needsTestDatabase();
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_x", order_id: "order_unknown", amount: 100, status: "captured" } } } });

  const bad = await request.post("/api/payments/webhook", { data: body, headers: { "content-type": "application/json", "x-razorpay-signature": "nope" } });
  expect(bad.status()).toBe(400);

  const sig = createHmac("sha256", TEST_WEBHOOK_SECRET).update(body).digest("hex");
  const headers = { "content-type": "application/json", "x-razorpay-signature": sig, "x-razorpay-event-id": `evt_e2e_${Date.now()}` };
  const first = await request.post("/api/payments/webhook", { data: body, headers });
  expect(first.ok()).toBeTruthy();
  const second = await request.post("/api/payments/webhook", { data: body, headers });
  expect(await second.json()).toMatchObject({ ok: true, duplicate: true });
});
