"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { QuickOrder } from "@/components/home/quick-order";
import { ProductImage } from "@/components/product-image";
import { Band, PipedRule, Rosette, TONE, TipBadge } from "@/components/piping";
import { ANNOUNCEMENT_TONES } from "@/lib/announcement-tones";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/catalog";
import type { Announcement } from "@/lib/validators";

const ease = [0.16, 1, 0.3, 1] as const;

/* ------------------------------------------------------------------ */
/* Hero: headline + working quick order                               */
/* ------------------------------------------------------------------ */

export function Hero({
  products,
  leadHours,
  city,
  announcement,
}: {
  products: ProductDTO[];
  leadHours: number;
  city: string;
  announcement: Announcement | null;
}) {
  const reduced = useReducedMotion();
  return (
    <section className="relative overflow-hidden bg-blush pt-28 pb-24 text-cocoa sm:pt-36 sm:pb-32">
      {/* Soft cream glow behind the order panel: depth without taking any room */}
      <div aria-hidden className="pointer-events-none absolute top-[-12rem] right-[-14rem] size-[42rem] rounded-full bg-cream/70 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute bottom-[-16rem] left-[-10rem] size-[30rem] rounded-full bg-blush-deep/40 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="lg:col-span-7">
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease }}
            className="max-w-4xl text-balance text-[clamp(3.25rem,7.2vw,6rem)] leading-[0.95] font-semibold tracking-[-0.02em]"
          >
            Cakes baked the morning you need them.
          </motion.h1>
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="mt-7 text-lg text-cocoa-soft sm:text-xl"
          >
            Pick a cake and a size right here, or customise every layer from the menu. Order {leadHours} hours ahead for delivery across {city}, or collect it from our kitchen.
          </motion.p>
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease }}
            className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"
          >
            <Link href="/menu" className="group inline-flex h-13 items-center gap-2 rounded-full bg-cocoa px-7 text-base font-semibold text-cream transition-colors hover:bg-cocoa-soft">
              See the full menu <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/custom-cake"
              className="inline-flex h-13 items-center rounded-full border border-cocoa/25 px-7 text-base font-semibold transition-colors duration-200 hover:border-cream hover:bg-cream"
            >
              Request a custom cake
            </Link>
          </motion.div>
          <motion.ul
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3, ease }}
            className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-cocoa-soft"
          >
            {["Baked fresh to order", "Eggless on request", `Delivery across ${city}`].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full bg-gold" />
                {t}
              </li>
            ))}
          </motion.ul>
          {announcement && (
            <Link
              href={announcement.href ?? "/menu"}
              className="group mt-10 flex max-w-md items-center gap-4 rounded-2xl bg-cream/70 p-3 pr-5 transition-colors hover:bg-cream"
            >
              <span
                className="shrink-0 rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ backgroundImage: ANNOUNCEMENT_TONES[announcement.tone].bg, color: ANNOUNCEMENT_TONES[announcement.tone].ink }}
              >
                {announcement.badge || "Now"}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{announcement.title}</span>
              <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2, ease }}
          className="relative lg:col-span-5"
        >
          <QuickOrder products={products} />
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Menu rows: categories as a typeset list, photo follows the row      */
/* ------------------------------------------------------------------ */

type Cat = { id: string; slug: string; name: string; description: string | null; imageUrl: string | null; _count: { products: number } };

export function MenuRows({ categories }: { categories: Cat[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!categories.length) return null;
  const shown = hover ?? 0;
  return (
    <Band tone="cream" className="py-24 sm:py-32" aria-labelledby="menu-heading">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="menu-heading" className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
            What are we celebrating?
          </h2>
          <p className="mt-5 text-lg text-cocoa-soft">Every kind of bake on the menu, each made to order. Choose one to see everything in it.</p>
          <div className="relative mt-10 hidden aspect-[4/5] overflow-hidden rounded-[2rem] bg-blush lg:block">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={shown}
                className="absolute inset-0"
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease }}
              >
                <ProductImage src={categories[shown].imageUrl} alt="" sizes="30vw" />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <ul className="lg:col-span-8" onMouseLeave={() => setHover(null)}>
          {categories.map((c, i) => (
            <li key={c.id} onMouseEnter={() => setHover(i)}>
              <Link href={`/menu?category=${c.slug}`} className="group flex items-center gap-5 py-6 sm:gap-8 sm:py-8">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-blush sm:size-20 lg:hidden">
                  <ProductImage src={c.imageUrl} alt="" sizes="80px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-3xl leading-none font-semibold tracking-tight transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2 sm:text-5xl lg:text-6xl">
                    {c.name}
                  </span>
                  {c.description && <span className="mt-2 line-clamp-1 block text-cocoa-soft">{c.description}</span>}
                </span>
                <span className="tabular hidden shrink-0 text-sm text-cocoa-soft sm:block">{c._count.products} on the menu</span>
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-cocoa/20 transition-colors group-hover:border-cocoa group-hover:bg-cocoa group-hover:text-cream">
                  <ArrowUpRight className="size-5" />
                </span>
              </Link>
              <PipedRule color={i === hover ? "#c9a24b" : "#e0cdb4"} />
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ */
/* Steps: three piping tips, joined by a piped line                    */
/* ------------------------------------------------------------------ */

export function StepsBand({ steps }: { steps: { tip: string; title: string; body: string }[] }) {
  const reduced = useReducedMotion();
  return (
    <Band tone="gold" className="py-24 sm:py-32" aria-labelledby="how-heading">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="how-heading" className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
          Three steps, about two minutes
        </h2>
        <ol className="relative mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
          <svg aria-hidden className="absolute top-3 left-0 hidden h-6 w-full md:block" viewBox="0 0 1000 24" preserveAspectRatio="none">
            <motion.path
              d="M20 12 Q45 0 70 12 T120 12 T170 12 T220 12 T270 12 T320 12 T370 12 T420 12 T470 12 T520 12 T570 12 T620 12 T670 12 T720 12 T770 12 T820 12 T870 12 T920 12 T970 12"
              fill="none"
              stroke="#3b2418"
              strokeOpacity="0.35"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={reduced ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.6, ease }}
            />
          </svg>
          {steps.map((s, i) => (
            <motion.li
              key={s.title}
              initial={reduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.3 + i * 0.35, ease }}
              className="relative"
            >
              <span className="relative inline-flex bg-gold-soft pr-3">
                <TipBadge tip={s.tip} className="text-base" />
              </span>
              <h3 className="mt-6 text-3xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-3 text-lg" style={{ color: TONE.gold.soft }}>
                {s.body}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ */
/* Offers posted from the admin                                        */
/* ------------------------------------------------------------------ */

export function OffersBand({ items }: { items: Announcement[] }) {
  if (!items.length) return null;
  const [lead, ...rest] = items;
  return (
    <Band tone="blush" className="py-24 sm:py-28" aria-labelledby="offers-heading">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="offers-heading" className="text-4xl font-semibold tracking-tight sm:text-5xl">
          On now
        </h2>
        <div className={cn("mt-10 grid gap-5", rest.length > 0 && "lg:grid-cols-[1.4fr_1fr]")}>
          <Offer a={lead} large />
          {rest.length > 0 && (
            <div className="grid gap-5">
              {rest.slice(0, 3).map((a) => (
                <Offer key={a.id} a={a} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Band>
  );
}

function Offer({ a, large }: { a: Announcement; large?: boolean }) {
  const t = ANNOUNCEMENT_TONES[a.tone];
  const body = (
    <div className={cn("grid h-full overflow-hidden rounded-[2rem]", large && a.image && "md:grid-cols-2")} style={{ backgroundImage: t.bg, color: t.ink }}>
      {a.image && (
        <div className={cn("relative overflow-hidden", large ? "aspect-[4/3] md:aspect-auto" : "aspect-[16/7]")}>
          <Image src={a.image} alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        </div>
      )}
      <div className={cn("flex flex-col justify-end", large ? "p-8 sm:p-10" : "p-6")}>
        {a.badge && <span className="text-sm font-semibold opacity-80">{a.badge}</span>}
        <p className={cn("mt-2 font-display leading-[1.05] font-semibold tracking-tight", large ? "text-4xl sm:text-5xl" : "text-2xl")}>{a.title}</p>
        {a.body && <p className="mt-3 opacity-85">{a.body}</p>}
        {a.href && (
          <span className="mt-6 inline-flex items-center gap-1.5 font-semibold">
            {a.ctaLabel || "See more"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        )}
      </div>
    </div>
  );
  return a.href ? (
    <Link href={a.href} className="group block">
      {body}
    </Link>
  ) : (
    body
  );
}

/* ------------------------------------------------------------------ */
/* Custom cakes                                                        */
/* ------------------------------------------------------------------ */

export function CustomBand({ whatsapp }: { whatsapp: string }) {
  const reduced = useReducedMotion();
  const photos = [
    { src: "/images/custom/pink-drip.webp", name: "Pink drip cake with an ice-cream cone topper" },
    { src: "/images/custom/berry-tiered.webp", name: "Two-tier white cake with fresh berries" },
    { src: "/images/custom/rainbow-layer.webp", name: "Rainbow layer cake with sprinkles" },
  ];
  return (
    <Band tone="cream" className="overflow-hidden py-24 sm:py-32" aria-labelledby="custom-heading">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
        <div className="relative order-2 h-[420px] sm:h-[520px] lg:order-1">
          {photos.map((p, i) => (
            <motion.div
              key={p.src}
              initial={reduced ? false : { opacity: 0, y: 40, rotate: 0 }}
              whileInView={{ opacity: 1, y: 0, rotate: [-6, 4, -2][i] }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: i * 0.15, ease }}
              className={cn(
                "absolute w-[58%] overflow-hidden rounded-[1.5rem] border-[6px] border-cream shadow-[var(--shadow-lift)]",
                ["top-0 left-0 aspect-[4/5]", "top-16 right-0 aspect-square", "bottom-0 left-[18%] aspect-[5/4]"][i],
              )}
            >
              <Image src={p.src} alt={p.name} fill sizes="(min-width: 1024px) 28vw, 58vw" className="object-cover" />
            </motion.div>
          ))}
          <Rosette className="absolute right-[12%] bottom-6 size-16" />
        </div>
        <div className="order-1 lg:order-2">
          <h2 id="custom-heading" className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
            Bring a photo, we’ll bake the cake
          </h2>
          <p className="mt-6 text-lg text-cocoa-soft">
            Themed birthdays, tiered anniversaries, a copy of something you saw online. Send a reference and a few details and we’ll reply on WhatsApp with a design and a price.
          </p>
          <ul className="mt-8 space-y-3">
            {["Quotes on WhatsApp, usually the same day", "Eggless on request", "2–3 days’ notice for most designs"].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="size-2 rounded-full bg-gold" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/custom-cake" className="group inline-flex h-13 items-center gap-2 rounded-full bg-cocoa px-7 font-semibold text-cream transition-colors hover:bg-cocoa-soft">
              Start a custom request <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="pipe-link font-semibold">
              Or message us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </Band>
  );
}
