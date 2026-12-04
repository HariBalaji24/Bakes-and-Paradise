import { expect, test, type Page } from "@playwright/test";

// Storefront checks that never create orders or requests: safe against any database.

const PAGES = ["/", "/menu", "/product/chocolate-cake", "/custom-cake", "/track", "/about", "/contact", "/credits", "/checkout"];

/** Collects console errors and uncaught exceptions for the life of the page. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

async function addCakeToCart(page: Page) {
  await page.goto("/product/chocolate-cake");
  await page.getByRole("button", { name: /Add to cart/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

test.describe("every public page", () => {
  for (const path of PAGES) {
    test(`${path} renders cleanly`, async ({ page }) => {
      const errors = watchErrors(page);
      const res = await page.goto(path);
      expect(res?.status(), "HTTP status").toBeLessThan(400);
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForLoadState("networkidle");

      await test.step("no horizontal overflow", async () => {
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, "page is wider than the viewport").toBeLessThanOrEqual(1);
      });

      await test.step("one h1 and images have alt text", async () => {
        expect(await page.locator("h1").count(), "h1 count").toBe(1);
        const noAlt = await page.locator("img:not([alt])").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));
        expect(noAlt, "images without alt").toEqual([]);
      });

      expect(errors, "console / page errors").toEqual([]);
    });
  }
});

test("unknown pages and products return a real 404", async ({ page }) => {
  const route = await page.goto("/this-page-does-not-exist");
  expect(route?.status()).toBe(404);
  const product = await page.goto("/product/no-such-cake");
  expect(product?.status()).toBe(404);
  await expect(page.getByRole("link", { name: /menu/i }).first()).toBeVisible();
});

test("mobile menu opens, navigates and closes", async ({ page, isMobile }) => {
  test.skip(!isMobile, "hamburger is mobile-only");
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const nav = page.getByRole("navigation", { name: "Mobile" });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(nav).toBeHidden();
});

test.describe("menu", () => {
  test("category tabs filter and sync to the URL", async ({ page }) => {
    await page.goto("/menu");
    const count = page.getByText(/^\d+ items?$/);
    await expect(count).toBeVisible({ timeout: 20_000 });
    const all = Number((await count.textContent())!.split(" ")[0]);

    await page.getByRole("navigation", { name: "Categories" }).getByRole("button", { name: "Brownies" }).click();
    await expect(page).toHaveURL(/category=brownies/);
    await expect(page.getByRole("button", { name: "Brownies" })).toHaveAttribute("aria-pressed", "true");
    await expect(async () => {
      const n = Number((await count.textContent())!.split(" ")[0]);
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThan(all);
    }).toPass();
  });

  test("search shows an empty state for no matches", async ({ page }) => {
    await page.goto("/menu");
    await page.getByRole("searchbox", { name: "Search the menu" }).fill("zzzz-no-such-cake");
    await expect(page.getByText("Nothing matches that")).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/q=zzzz-no-such-cake/);
  });

  test("search state survives reload and back navigation", async ({ page }) => {
    await page.goto("/menu");
    const search = page.getByRole("searchbox", { name: "Search the menu" });
    await expect(page.getByText(/^\d+ items?$/)).toBeVisible({ timeout: 20_000 }); // hydrated
    await search.fill("chocolate");
    await expect(page).toHaveURL(/q=chocolate/);
    await page.reload();
    await expect(search).toHaveValue("chocolate");
  });

  test("shows an error state when the API fails", async ({ page }) => {
    await page.route("**/api/products?*", (r) => r.fulfill({ status: 500, json: { error: { code: "X", message: "boom" } } }));
    await page.goto("/menu");
    await expect(page.getByText("We couldn’t load the menu")).toBeVisible({ timeout: 20_000 });
  });
});

test.describe("product and cart", () => {
  test("price updates with weight and cart persists across reload", async ({ page }) => {
    await page.goto("/product/chocolate-cake");
    const addButton = page.getByRole("button", { name: /Add to cart/ });
    const before = await addButton.textContent();
    await page.getByRole("radio", { name: /^1 kg/ }).click();
    await expect(addButton).not.toHaveText(before!);

    await addButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open cart, 1 item" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "Open cart, 1 item" })).toBeVisible();
  });

  test("quantity can be changed and the item removed from the drawer", async ({ page }) => {
    await addCakeToCart(page);
    const drawer = page.getByRole("dialog");
    await drawer.getByRole("button", { name: /^Increase/ }).click();
    await expect(drawer.getByText("2", { exact: true })).toBeVisible();
    await drawer.getByRole("button", { name: /^Decrease/ }).click();
    await drawer.getByRole("button", { name: /^Decrease/ }).click();
    await expect(drawer.getByText("Nothing in the box yet")).toBeVisible();
  });

  test("message on the cake is limited in length", async ({ page }) => {
    await page.goto("/product/chocolate-cake");
    const msg = page.getByLabel("Message on the cake");
    await msg.fill("x".repeat(500));
    const len = (await msg.inputValue()).length;
    expect(len).toBeLessThan(500);
  });
});

test.describe("checkout (no orders placed)", () => {
  test("empty cart shows a way back to the menu", async ({ page }) => {
    await page.goto("/checkout");
    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await page.getByRole("link", { name: "Browse the menu" }).click();
    await expect(page).toHaveURL(/\/menu/, { timeout: 20_000 });
  });

  test("missing time slot is caught before the server is called", async ({ page }) => {
    await addCakeToCart(page);
    await page.goto("/checkout");
    let posted = false;
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().endsWith("/api/orders")) posted = true;
    });
    await page.getByRole("radio", { name: /Cash on delivery/ }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.getByText("Choose a time slot")).toBeVisible();
    expect(posted).toBe(false);
  });

  test("server validation errors are shown next to the fields", async ({ page }) => {
    // Intercept so no order can ever be created, and return the API's validation shape.
    await page.route("**/api/orders", (r) =>
      r.request().method() === "POST"
        ? r.fulfill({
            status: 400,
            json: { error: { code: "VALIDATION", message: "Please check the highlighted fields", details: { customerName: "Enter your name", phone: "Enter a 10-digit mobile number" } } },
          })
        : r.fallback(),
    );
    await addCakeToCart(page);
    await page.goto("/checkout");
    await page.locator("#slot-group").getByRole("radio").first().click();
    await page.getByRole("radio", { name: /Cash on delivery/ }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.getByText("Enter your name")).toBeVisible();
    await expect(page.getByLabel("Name")).toBeFocused();
  });

  test("an invalid coupon is rejected with a message", async ({ page }) => {
    await addCakeToCart(page);
    await page.goto("/checkout");
    await page.getByLabel("Coupon code").fill("NOT-A-REAL-CODE");
    await page.getByRole("button", { name: /^Apply/ }).click();
    await expect(page.getByText(/coupon|code/i).filter({ hasNotText: "Coupon code" }).last()).toBeVisible();
  });

  test("past delivery dates are refused", async ({ page }) => {
    await addCakeToCart(page);
    await page.goto("/checkout");
    await page.getByLabel("Date").fill("2020-01-01");
    await expect(page.getByText(/earliest we can do/)).toBeVisible();
  });
});

test.describe("order tracking", () => {
  test("unknown order shows an error, and retrying re-queries", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel("Order ID").fill("CS-2026-999999");
    await page.getByLabel("Mobile number used for the order").fill("9876543210");

    const first = page.waitForResponse((r) => r.url().includes("/api/orders/track"));
    await page.getByRole("button", { name: "Find my order" }).click();
    expect((await first).status()).toBe(404);
    await expect(page.getByText(/couldn't find an order/)).toBeVisible();

    // Pressing the button again with the same details should ask the server again.
    const second = page.waitForResponse((r) => r.url().includes("/api/orders/track"), { timeout: 5_000 }).catch(() => null);
    await page.getByRole("button", { name: "Find my order" }).click();
    expect(await second, "second click did not send a new request").not.toBeNull();
  });

  test("empty form is validated before calling the server", async ({ page }) => {
    await page.goto("/track");
    let called = false;
    page.on("request", (r) => {
      if (r.url().includes("/api/orders/track")) called = true;
    });
    await page.getByRole("button", { name: "Find my order" }).click();
    await expect(page.getByLabel("Order ID")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Mobile number used for the order")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Order ID")).toBeFocused();
    expect(called, "empty form hit the API").toBe(false);
  });
});

test("custom cake form validates required fields without sending", async ({ page }) => {
  await page.route("**/api/custom-requests", (r) => r.fulfill({ status: 500, json: {} }));
  let posted = false;
  page.on("request", (r) => {
    if (r.url().includes("/api/custom-requests")) posted = true;
  });
  await page.goto("/custom-cake");
  await page.getByRole("button", { name: /send|submit|request/i }).last().click();
  await expect(page.getByLabel("Your name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Describe the cake")).toHaveAttribute("aria-invalid", "true");
  expect(posted, "empty form hit the API").toBe(false);
});

test("API errors use the documented shape and carry a request id", async ({ request }) => {
  const res = await request.get("/api/orders/track?orderNumber=bad&phone=1");
  expect(res.status()).toBe(400);
  expect(res.headers()["x-request-id"]).toBeTruthy();
  expect(await res.json()).toMatchObject({ error: { code: expect.any(String), message: expect.any(String) } });
});

test("custom cake form with optional fields left blank is sent (intercepted)", async ({ page }) => {
  let body = "";
  await page.route("**/api/custom-requests", async (r) => {
    body = r.request().postData() ?? "";
    await r.fulfill({ status: 201, json: { ok: true, id: "e2e" } });
  });
  await page.goto("/custom-cake");
  await page.getByLabel("Your name").fill("Asha Test");
  await page.getByLabel("Mobile number").fill("98765 43210");
  const date = page.getByLabel("Date you need it");
  await date.fill((await date.getAttribute("min"))!);
  await page.getByLabel("Describe the cake").fill("Two tier pink cake with gold drip");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Request received")).toBeVisible();
  expect(body).toContain('name="isEggless"\r\n\r\nfalse');
});

test("order page looks the order up with the phone remembered from checkout", async ({ page }) => {
  const orderNumber = "CS-2026-999998";
  await page.addInitScript((n) => sessionStorage.setItem(`cs-order:${n}`, "9876543210"), orderNumber);
  const lookup = page.waitForRequest((r) => r.url().includes("/api/orders/track"));
  await page.goto(`/order/${orderNumber}`);
  const url = new URL((await lookup).url());
  expect(url.searchParams.get("phone")).toBe("9876543210");
  expect(url.searchParams.get("orderNumber")).toBe(orderNumber);
  await expect(page.getByLabel("Mobile number used for the order")).toHaveValue("9876543210");
});
