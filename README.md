# Cake Studio

Online ordering for a home bakery: menu with per-item customisation and live prices, cart, checkout with Razorpay or Cash on Delivery, order tracking, custom-cake requests and an admin panel.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Framer Motion · TanStack Query · Zustand · Prisma 7 · Neon Postgres · Auth.js · Zod · Razorpay · Resend · Cloudinary · Upstash · Sentry · Vitest · Playwright. One app, one deploy (Vercel).

---

## 1. Run it locally

Requirements: Node 20.9+ and a Neon account (free).

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then fill in the values (see below)
npx auth secret             # writes AUTH_SECRET into .env.local; copy it into .env if you prefer one file
npm run db:deploy           # creates the tables in Neon
npm run db:seed             # menu, settings, sample coupon WELCOME10, admin user
npm run dev                 # http://localhost:3000
```

- Shop: http://localhost:3000
- Admin: http://localhost:3000/admin (log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`)

Without Razorpay keys the checkout offers Cash on Delivery only. Without Resend, emails are skipped. Without Cloudinary, uploaded images go to `public/uploads` (local development only). Without Upstash, rate limits are kept in memory.

### Useful scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (generates the Prisma client first) |
| `npm test` | Unit tests: pricing and payment signature checks |
| `npm run test:e2e` | Playwright checkout tests (needs a test database, see §6) |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Create a new migration after editing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations (run this against production when you deploy) |
| `npm run db:seed` | Seed or re-seed. Existing products are left alone; the admin password is reset to `ADMIN_PASSWORD` |
| `npm run db:studio` | Browse the database |

---

## 2. Neon database

1. Create a project at https://console.neon.tech (choose the region nearest your customers, e.g. *AWS Asia Pacific (Singapore)* for India).
2. Open **Connect**, and copy two strings:
   - **Pooled** connection (host contains `-pooler`): put it in `DATABASE_URL`. The app uses this.
   - **Direct** connection (toggle *Connection pooling* off): put it in `DIRECT_URL`. Migrations and seeding use this.
3. Run `npm run db:deploy` then `npm run db:seed`.

Tip: create a second Neon **branch** called `test` for end-to-end tests and previews, so test orders never touch real data.

---

## 3. Razorpay (test mode first)

1. Sign up at https://dashboard.razorpay.com and stay in **Test Mode** (toggle at the top).
2. **Account & Settings → API Keys → Generate Test Key.** Put the Key ID in `RAZORPAY_KEY_ID` and the Key Secret in `RAZORPAY_KEY_SECRET`.
3. **Account & Settings → Webhooks → Add New Webhook**
   - URL: `https://YOUR-DOMAIN/api/payments/webhook`
     (Razorpay can't reach `localhost`. For local testing, use a tunnel such as `ngrok http 3000` and use the tunnel URL.)
   - Secret: any long random string. Put the same value in `RAZORPAY_WEBHOOK_SECRET`.
   - Active events: `payment.captured`, `payment.failed`, `refund.processed`.
4. Make sure **payments are auto-captured** (Account & Settings → Payment Capture → Automatic). The shop confirms an order when the payment is captured.

**Test payments** (test mode only):

- UPI: `success@razorpay` (succeeds) or `failure@razorpay` (fails)
- Card: `4111 1111 1111 1111`, any future expiry, any CVV, OTP of your choice on the test page
- Net banking: pick any bank, then choose *Success* or *Failure*

Razorpay updates its list of test cards and UPI IDs from time to time. If one stops working, see https://razorpay.com/docs/payments/payments/test-card-details/.

### How payments are kept safe

- The browser sends only product IDs, chosen options, quantities, coupon code and address. **The server recalculates every price**, discount, delivery fee and total (`src/lib/pricing.ts`).
- For online orders the server creates the order (PENDING) and a Razorpay order for the server-calculated amount, using the order number as the receipt.
- After paying, the browser sends Razorpay's signature to `/api/payments/verify`; the server checks the HMAC-SHA256 with the key secret.
- The **webhook is the source of truth**: it confirms the order even if the customer closes the browser, checks the amount, and ignores duplicate deliveries.
- Unpaid online orders are cancelled after 30 minutes. If a payment for a cancelled order still arrives, the order is re-confirmed automatically.
- Secrets never reach the browser; only `RAZORPAY_KEY_ID` does.

---

## 4. Email, images, rate limiting, monitoring

| Service | Env vars | Notes |
|---|---|---|
| **Resend** (email) | `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_EMAIL` | Verify your domain in Resend first. The owner gets each new order with a one-tap WhatsApp link; customers who gave an email get a confirmation. |
| **Cloudinary** (images) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Uploads are resized to max 1600 px and served as WebP/AVIF. |
| **Upstash Redis** (rate limits) | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Needed in production: the in-memory fallback doesn't work across Vercel instances. |
| **Sentry** (errors) | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, and for source maps `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Optional. Off until the DSN is set. |
| **Vercel Analytics** | none | Enable in the Vercel project's *Analytics* tab. |

**WhatsApp Cloud API later:** notifications are pluggable. Add a channel next to `src/lib/notify/email.ts` with the same shape (`enabled()`, `orderPlaced()`) and add it to `CHANNELS` in `src/lib/notify/index.ts`.

---

## 5. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, **Add New → Project**, import the repository. The framework is detected automatically.
3. Add every variable from `.env.example` under **Settings → Environment Variables** (Production, and Preview with test values). Set `NEXT_PUBLIC_SITE_URL` to your real domain. Add a random `CRON_SECRET`.
4. Deploy. Then apply migrations to the production database from your machine:
   ```bash
   DIRECT_URL="<production direct url>" npm run db:deploy
   DIRECT_URL="<production direct url>" ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
   ```
5. Add the Razorpay webhook with your production URL (§3).
6. **Domain:** Settings → Domains → add the client's domain and follow the DNS instructions.

Every branch gets a preview URL. Point previews at a Neon test branch and Razorpay test keys.

**Cron:** `vercel.json` runs `/api/cron/cancel-unpaid` once a day (the Hobby plan's limit). Unpaid orders are also cancelled whenever orders are tracked or listed in admin, so a daily run is enough. On Vercel Pro you can change the schedule to `*/10 * * * *`.

---

## 6. Tests

```bash
npm test             # unit: price calculation, coupons, delivery dates, Razorpay signatures
npx playwright install chromium
npm run test:e2e     # e2e: COD checkout, online payment, retry after abandon, server-side pricing, webhook
```

E2E tests start `next dev` on port 3100 with Razorpay **mocked** (no real payments; `RAZORPAY_MOCK` is ignored in production builds). Tests that create orders run only when `E2E_DATABASE_URL` is set in `.env` to the **pooled** URL of a separate Neon test branch (migrated and seeded; a branch made from your main database already is). The test server uses it instead of `DATABASE_URL`, and refuses to start if the two are the same. Without it, those tests are skipped and the rest still run. The test server runs on port 3100 with its own build folder (`.next/e2e`), so it can run while `npm run dev` is up.

---

## 7. Go-live checklist

- [ ] Replace everything in “What to replace” below
- [ ] Production Neon database migrated and seeded; admin password is long and unique
- [ ] `AUTH_SECRET` set (different from development)
- [ ] Razorpay account **activated** (KYC done), switched to **Live Mode**, live keys in Vercel
- [ ] Live-mode webhook created with the production URL and the three events, secret in `RAZORPAY_WEBHOOK_SECRET`
- [ ] One real ₹1 test order paid and refunded from the admin panel
- [ ] Resend domain verified; place a COD order and check both emails arrive
- [ ] Cloudinary and Upstash configured
- [ ] `NEXT_PUBLIC_SITE_URL` is the real domain; domain connected with HTTPS
- [ ] Delivery fee, free-delivery threshold, lead time, time slots and blocked dates set in **Admin → Settings**
- [ ] Every price checked in **Admin → Products**
- [ ] Sentry DSN set; Vercel Analytics enabled
- [ ] Submit `https://YOUR-DOMAIN/sitemap.xml` in Google Search Console; create a Google Business Profile

## What to replace

| What | Where |
|---|---|
| Brand name, tagline, address, phone, email, hours, Instagram | `src/config/site.ts` |
| WhatsApp number | `NEXT_PUBLIC_WHATSAPP_NUMBER` env var (digits with country code, e.g. `919876543210`) |
| Prices | Admin → Products (base price and every option's “+ ₹” and “×”) |
| Product photos | Admin → Products → Photos (the illustrations in `public/images/` are placeholders) |
| Hero video and posters | `public/cake-hero-9x16-720x1280.mp4` and `public/cake-hero-poster-9x16.jpg` (vertical 9:16; used on phones full-screen and on desktop in a tall frame) |
| Social share image | add `public/og.jpg` (1200×630) |
| Testimonials | `src/app/(shop)/page.tsx`, `TESTIMONIALS` (currently marked placeholders: use real reviews only) |
| About page story | `src/app/(shop)/about/page.tsx` |
| Razorpay live keys | Vercel env vars `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Sample coupon `WELCOME10` | Admin → Coupons (edit or delete) |

---

## Project map

```
prisma/                 schema, migrations, seed (full catalogue)
src/app/(shop)/         storefront pages: home, menu, product, checkout, order, track, custom-cake, about, contact
src/app/admin/          admin login and panel
src/app/api/            route handlers (public, admin, payments, cron, health)
src/lib/pricing.ts      the price engine (shared by server and the live price on product pages)
src/lib/orders.ts       order creation, payment confirmation, auto-cancel
src/lib/notify/         pluggable notifications (email now, WhatsApp Cloud API later)
src/components/         UI
e2e/                    Playwright tests
```

API errors always look like `{ "error": { "code", "message", "details?", "requestId" } }`; every response carries an `x-request-id` header that also appears in the logs. `GET /api/health` checks the database.
