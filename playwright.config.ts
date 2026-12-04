import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

// E2E tests run against `next dev` with a mocked Razorpay.
// Tests that write to the database (orders, webhook events) only run when E2E_DATABASE_URL points at a
// separate Neon test branch; the test server then uses it instead of DATABASE_URL. Without it they are skipped.
export const TEST_KEY_SECRET = "e2e_test_key_secret";
export const TEST_WEBHOOK_SECRET = "e2e_test_webhook_secret";

const testDatabaseUrl = process.env.E2E_DATABASE_URL || undefined;
if (testDatabaseUrl && testDatabaseUrl === process.env.DATABASE_URL)
  throw new Error("E2E_DATABASE_URL is the same as DATABASE_URL. Point it at a separate Neon test branch.");
export const HAS_TEST_DATABASE = Boolean(testDatabaseUrl);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      // Own build folder (and dev lock), so this server can run while `npm run dev` is up on :3000.
      NEXT_DIST_DIR: ".next/e2e",
      ...(testDatabaseUrl ? { DATABASE_URL: testDatabaseUrl } : {}),
      RAZORPAY_MOCK: "1",
      RAZORPAY_KEY_ID: "rzp_test_e2e",
      RAZORPAY_KEY_SECRET: TEST_KEY_SECRET,
      RAZORPAY_WEBHOOK_SECRET: TEST_WEBHOOK_SECRET,
      RESEND_API_KEY: "",
    },
  },
});
