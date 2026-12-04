// Seeds categories, the full catalogue, default settings, a sample coupon and the admin user.
// Safe to re-run: existing products are left as they are (admin edits are kept),
// and the admin password is reset to ADMIN_PASSWORD.
// Prices are placeholders in RUPEES here and stored as paise.
import "dotenv/config";
import { existsSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL }),
});

const r = (rupees: number) => rupees * 100;

// Example photos from `node scripts/fetch-menu-images.mjs`; falls back to the illustration.
const photo = (slug: string, fallback: string) =>
  existsSync(path.join(import.meta.dirname, "..", "public", "images", "menu", `${slug}.webp`)) ? `/images/menu/${slug}.webp` : fallback;
const isPlaceholder = (url?: string | null) => !url || url.endsWith(".svg");

type Opt = { type: string; label: string; priceDelta?: number; multiplier?: number; isMulti?: boolean; isDefault?: boolean };

// ---------- Option sets ----------
const cakeWeight: Opt[] = [
  { type: "Weight", label: "0.5 kg", multiplier: 1, isDefault: true },
  { type: "Weight", label: "1 kg", multiplier: 1.9 },
  { type: "Weight", label: "1.5 kg", multiplier: 2.8 },
  { type: "Weight", label: "2 kg", multiplier: 3.7 },
];
const eggChoice: Opt[] = [
  { type: "Egg / Eggless", label: "With egg", isDefault: true },
  { type: "Egg / Eggless", label: "Eggless", priceDelta: r(40) },
];
const candles: Opt[] = [
  { type: "Candles", label: "No candles", isDefault: true },
  { type: "Candles", label: "Add candles (free)" },
];
// Birthday-cake customisation. Each choice has its own editable price.
// Deltas are added before the weight multiplier, so a 1 kg cake pays proportionally more.
const filling: Opt[] = [
  { type: "Filling", label: "Chef's choice (matches flavour)", isDefault: true },
  { type: "Filling", label: "Chocolate ganache", priceDelta: r(40) },
  { type: "Filling", label: "Fresh fruit & cream", priceDelta: r(50) },
  { type: "Filling", label: "Salted caramel", priceDelta: r(50) },
  { type: "Filling", label: "Nutella", priceDelta: r(70) },
];
const design: Opt[] = [
  { type: "Design", label: "Classic cream finish", isDefault: true },
  { type: "Design", label: "Chocolate drip", priceDelta: r(60) },
  { type: "Design", label: "Floral piping", priceDelta: r(80) },
  { type: "Design", label: "Photo print (send on WhatsApp)", priceDelta: r(150) },
  { type: "Design", label: "Theme (describe in notes)", priceDelta: r(200) },
];
const toppings: Opt[] = [
  { type: "Toppings", label: "Chocolate shavings", priceDelta: r(30), isMulti: true },
  { type: "Toppings", label: "Fresh fruits", priceDelta: r(60), isMulti: true },
  { type: "Toppings", label: "Ferrero Rocher", priceDelta: r(120), isMulti: true },
  { type: "Toppings", label: "KitKat / Gems", priceDelta: r(60), isMulti: true },
  { type: "Toppings", label: "Macarons", priceDelta: r(120), isMulti: true },
  { type: "Toppings", label: "Edible gold leaf", priceDelta: r(90), isMulti: true },
];
const cakeOptions = [...cakeWeight, ...eggChoice, ...filling, ...design, ...toppings, ...candles];

const brownieBox: Opt[] = [
  { type: "Box", label: "Box of 4", multiplier: 1, isDefault: true },
  { type: "Box", label: "Box of 6", multiplier: 1.45 },
  { type: "Box", label: "Box of 9", multiplier: 2.1 },
];
const teaCakeSize: Opt[] = [
  { type: "Size", label: "Whole loaf", multiplier: 1, isDefault: true },
  { type: "Size", label: "Half loaf", multiplier: 0.55 },
];
const flavours = [
  "Chocolate",
  "Classic Vanilla",
  "Black Forest",
  "Butterscotch",
  "Choco Truffle",
  "Red Velvet",
  "Biscoff",
  "Oreo",
  "Ferrero Rocher",
  "Mango",
  "Strawberry",
  "Rasmalai",
];
const flavourOptions = (extraFor: Record<string, number> = {}): Opt[] =>
  flavours.map((f, i) => ({ type: "Flavour", label: f, priceDelta: r(extraFor[f] ?? 0), isDefault: i === 0 }));

// ---------- Catalogue ----------
type Seed = {
  name: string;
  description: string;
  price: number;
  subcategory?: string;
  eggless?: boolean;
  bestseller?: boolean;
  message?: boolean;
  options: Opt[];
};

const catalogue: { slug: string; name: string; description: string; image: string; products: Seed[] }[] = [
  {
    slug: "birthday-cakes",
    name: "Birthday Cakes",
    description: "Freshly baked celebration cakes, finished by hand and personalised with your message.",
    image: "/images/birthday-cakes.svg",
    products: [
      // Classic
      { subcategory: "Classic", name: "Chocolate Cake", price: 550, bestseller: true, description: "Moist cocoa sponge layered with silky chocolate ganache. The one everyone asks for." },
      { subcategory: "Classic", name: "Classic Vanilla", price: 500, description: "Soft Madagascar-vanilla sponge with whipped vanilla cream. Simple, light and timeless." },
      { subcategory: "Classic", name: "Black Forest", price: 600, bestseller: true, description: "Chocolate sponge, whipped cream and dark cherries, finished with a snowfall of chocolate shavings." },
      { subcategory: "Classic", name: "White Forest", price: 600, description: "Vanilla sponge with fresh cream, cherries and curls of creamy white chocolate." },
      { subcategory: "Classic", name: "Butterscotch", price: 575, description: "Golden sponge with butterscotch cream and crunchy caramel praline in every bite." },
      { subcategory: "Classic", name: "Choco Truffle", price: 650, bestseller: true, description: "Dense chocolate layers soaked and covered in glossy dark truffle. Pure indulgence." },
      // Premium
      { subcategory: "Premium", name: "Ferrero Rocher", price: 850, bestseller: true, description: "Hazelnut-chocolate sponge, Nutella cream and whole Ferrero Rocher on a crunchy wafer base." },
      { subcategory: "Premium", name: "Oreo Cookie Cream", price: 750, description: "Cookies-and-cream mousse between chocolate layers, loaded with crushed Oreos." },
      { subcategory: "Premium", name: "Biscoff", price: 850, bestseller: true, description: "Spiced Lotus Biscoff spread, caramelised cookie crumb and a smooth Biscoff drip." },
      { subcategory: "Premium", name: "KitKat Cake", price: 800, description: "Chocolate cake ringed with KitKat fingers and crowned with chocolate gems. Kids love it." },
      { subcategory: "Premium", name: "Choco Caramel", price: 750, description: "Rich chocolate sponge with salted caramel cream and a buttery caramel drip." },
      { subcategory: "Premium", name: "Rasmalai", price: 850, description: "Saffron-cardamom sponge soaked in rabdi, topped with rasmalai, pistachio and rose." },
      { subcategory: "Premium", name: "Gulab Jamun Cake", price: 850, description: "Cardamom sponge with mawa cream and warm, syrupy gulab jamuns. Festive in every slice." },
      { subcategory: "Premium", name: "Coffee Cake", price: 700, description: "Espresso-soaked sponge with coffee mocha cream for the coffee lovers." },
      { subcategory: "Premium", name: "Chocolate Overload", price: 850, description: "Chocolate sponge, ganache, chips, brownie chunks and a dark drip. Overload, as promised." },
      { subcategory: "Premium", name: "Plum Cake", price: 650, description: "Rich, rum-free plum cake with soaked dried fruit, nuts and warm spices." },
      // Fruity
      { subcategory: "Fruity", name: "Mango", price: 650, description: "Vanilla sponge with fresh Alphonso mango cream and juicy mango pieces." },
      { subcategory: "Fruity", name: "Strawberry", price: 650, description: "Soft sponge, strawberry cream and fresh strawberries. Pretty in pink." },
      { subcategory: "Fruity", name: "Blueberry", price: 700, description: "Vanilla sponge layered with tangy blueberry compote and cream cheese frosting." },
      { subcategory: "Fruity", name: "Pineapple", price: 525, description: "The classic: fluffy sponge, fresh cream and juicy pineapple chunks." },
    ].map((p) => ({ ...p, message: true, options: cakeOptions })),
  },
  {
    slug: "brownies",
    name: "Brownies",
    description: "Fudgy, gooey, baked-today brownies in boxes of 4, 6 or 9.",
    image: "/images/brownies.svg",
    products: [
      { name: "Fudgy Chocolate Brownie", price: 320, bestseller: true, description: "Crackly top, dense fudgy centre and deep dark-chocolate flavour." },
      { name: "Walnut Brownie", price: 360, description: "Our fudgy brownie loaded with toasted California walnuts." },
      { name: "Double Chocolate Brownie", price: 360, description: "Dark chocolate batter with melting chocolate chunks throughout." },
      { name: "Triple Chocolate Brownie", price: 400, description: "Dark, milk and white chocolate in one gooey square." },
      { name: "Nutella Brownie", price: 420, bestseller: true, description: "Fudgy brownie swirled and topped with ribbons of Nutella." },
      { name: "Biscoff Brownie", price: 440, description: "Chocolate brownie with a Biscoff swirl and a crunchy cookie top." },
      { name: "Ferrero Rocher Brownie", price: 480, description: "Hazelnut brownie topped with Nutella and crushed Ferrero Rocher." },
      { name: "Loaded Nuts Brownie", price: 440, description: "Packed with almonds, cashews, walnuts and pistachios." },
      { name: "Blondie", price: 360, description: "Brown-butter vanilla bar with caramel notes and white chocolate chips." },
      { name: "Brookie", price: 400, description: "Half fudgy brownie, half chewy chocolate-chip cookie, baked as one." },
    ]
      .map((p) => ({ ...p, eggless: false, options: brownieBox }))
      .concat([
        {
          name: "Choco Blondie",
          price: 400,
          bestseller: false,
          eggless: false,
          description: "Buttery blondie dipped in your choice of milk, white or dark chocolate.",
          options: [
            ...brownieBox,
            { type: "Chocolate", label: "Milk", isDefault: true },
            { type: "Chocolate", label: "White" },
            { type: "Chocolate", label: "Dark", priceDelta: r(20) },
          ],
        },
      ]),
  },
  {
    slug: "tea-cakes",
    name: "Regular (Tea) Cakes",
    description: "Everyday loaf cakes made for chai time. Eggless, soft and not too sweet.",
    image: "/images/tea-cakes.svg",
    products: [
      { name: "Pineapple Tea Cake", price: 300, description: "Light, fragrant loaf with real pineapple bits." },
      { name: "Banana Cake", price: 320, bestseller: true, description: "Ripe-banana loaf with a hint of cinnamon. Soft, moist and comforting." },
      { name: "Tutti Frutti Cake", price: 280, description: "The bakery classic, studded with colourful tutti frutti." },
      { name: "Chocolate Tea Cake", price: 320, description: "A soft, everyday chocolate loaf for your evening chai." },
      { name: "Marble Cake", price: 320, description: "Vanilla and chocolate swirled together in a buttery loaf." },
    ].map((p) => ({ ...p, eggless: true, options: teaCakeSize })),
  },
  {
    slug: "celebration-mini",
    name: "Celebration & Mini",
    description: "Little treats for big moments: bento cakes, jar cakes, cake pops and tiramisu.",
    image: "/images/celebration-mini.svg",
    products: [
      {
        name: "Bento Cake",
        price: 450,
        bestseller: true,
        message: true,
        description: "A 4-inch lunchbox cake in any flavour, piped with your message. Perfect for one or two.",
        options: [...flavourOptions({ "Ferrero Rocher": 80, Biscoff: 60, Rasmalai: 60, "Red Velvet": 40 }), ...eggChoice],
      },
      {
        name: "Jar Cakes",
        price: 180,
        description: "Layers of sponge, cream and sauce in a reusable glass jar. Eat with a spoon.",
        options: [
          { type: "Pack", label: "1 jar", multiplier: 1, isDefault: true },
          { type: "Pack", label: "Pack of 2", multiplier: 1.9 },
          { type: "Pack", label: "Pack of 4", multiplier: 3.6 },
          ...flavourOptions({ "Ferrero Rocher": 30, Biscoff: 20 }),
        ],
      },
      {
        name: "Cake Pops",
        price: 360,
        description: "Bite-sized cake truffles on a stick, dipped in chocolate and sprinkles. Party favourite.",
        options: [
          { type: "Pack", label: "Pack of 6", multiplier: 1, isDefault: true },
          { type: "Pack", label: "Pack of 12", multiplier: 1.85 },
          { type: "Flavour", label: "Chocolate", isDefault: true },
          { type: "Flavour", label: "Vanilla" },
          { type: "Flavour", label: "Red Velvet", priceDelta: r(30) },
          { type: "Flavour", label: "Oreo" },
        ],
      },
      {
        name: "Tiramisu",
        price: 220,
        bestseller: true,
        description: "Coffee-soaked sponge and mascarpone cream dusted with cocoa. Alcohol-free.",
        options: [
          { type: "Size", label: "Single cup", multiplier: 1, isDefault: true },
          { type: "Size", label: "Box of 4", multiplier: 3.6 },
        ],
      },
    ],
  },
];

const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

async function main() {
  for (const [ci, cat] of catalogue.entries()) {
    const catImage = photo(`cat-${cat.slug}`, cat.image);
    const existingCat = await db.category.findUnique({ where: { slug: cat.slug }, select: { imageUrl: true } });
    const category = await db.category.upsert({
      where: { slug: cat.slug },
      create: { slug: cat.slug, name: cat.name, description: cat.description, imageUrl: catImage, sortOrder: ci },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: ci,
        ...(isPlaceholder(existingCat?.imageUrl) && { imageUrl: catImage }),
      },
    });

    for (const [pi, p] of cat.products.entries()) {
      const slug = slugify(p.name);
      const image = photo(slug, cat.image);
      const exists = await db.product.findUnique({ where: { slug }, select: { id: true, images: true } });
      if (exists) {
        // Keep admin edits; only swap the placeholder illustration for the example photo.
        if (exists.images.every(isPlaceholder) && !isPlaceholder(image)) {
          await db.product.update({ where: { id: exists.id }, data: { images: [image] } });
        }
        continue;
      }
      await db.product.create({
        data: {
          name: p.name,
          slug,
          description: p.description,
          subcategory: p.subcategory ?? null,
          basePrice: r(p.price),
          images: [image],
          isEggless: p.eggless ?? false,
          isBestseller: p.bestseller ?? false,
          allowsMessage: p.message ?? false,
          sortOrder: pi,
          categoryId: category.id,
          options: {
            create: p.options.map((o, oi) => ({
              type: o.type,
              label: o.label,
              priceDelta: o.priceDelta ?? 0,
              multiplier: o.multiplier ?? 1,
              isMulti: o.isMulti ?? false,
              isDefault: o.isDefault ?? false,
              sortOrder: oi,
            })),
          },
        },
      });
    }
    console.log(`✓ ${cat.name}: ${cat.products.length} products`);
  }

  await db.setting.upsert({
    where: { key: "store" },
    create: {
      key: "store",
      value: {
        deliveryFee: r(80),
        freeDeliveryThreshold: r(1500),
        leadTimeHours: 24,
        blockedDates: [],
        timeSlots: ["10:00 AM – 12:00 PM", "12:00 PM – 3:00 PM", "3:00 PM – 6:00 PM", "6:00 PM – 8:00 PM"],
        acceptingOrders: true,
        maxQtyPerItem: 20,
        pickupAddress: "12 Baker Street, Indiranagar, Bengaluru 560038",
      },
    },
    update: {},
  });

  await db.coupon.upsert({
    where: { code: "WELCOME10" },
    create: { code: "WELCOME10", type: "PERCENT", value: 10, minOrder: r(500), maxDiscount: r(200) },
    update: {},
  });

  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    const passwordHash = await bcrypt.hash(password, 12);
    await db.adminUser.upsert({ where: { email }, create: { email, passwordHash }, update: { passwordHash } });
    console.log(`✓ Admin user ${email}`);
  } else {
    console.warn("! ADMIN_EMAIL / ADMIN_PASSWORD not set, so no admin user was created");
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
