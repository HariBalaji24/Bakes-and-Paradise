import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Leaf, MapPin, Palette, Phone, Sunrise, Truck } from "lucide-react";
import { Band, PageBand } from "@/components/piping";
import { WhatsAppIcon } from "@/components/site/icons";
import { pick } from "@/config/showcase";
import { site, whatsappLink } from "@/config/site";
import { getCategories, listProducts } from "@/lib/catalog";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = {
  title: "About",
  description: `${site.name} is a home bakery in ${site.address.city} baking every cake to order.`,
  alternates: { canonical: "/about" },
};

export const revalidate = 300;

/** Facts about the bakery, counted from the live menu so they never go stale. */
async function loadFacts() {
  try {
    const [{ items }, categories] = await Promise.all([listProducts({ pageSize: 100 }), getCategories()]);
    const egglessReady = items.filter((p) => p.isEggless).length;
    const egglessOption = items.filter((p) => !p.isEggless && p.options.some((o) => /eggless/i.test(o.label))).length;
    const cake = items.find((p) => p.options.some((o) => o.type === "Filling"));
    const count = (t: string) => cake?.options.filter((o) => o.type === t).length ?? 0;
    return {
      total: items.length,
      eggless: egglessReady + egglessOption,
      egglessReady,
      withMessage: items.filter((p) => p.allowsMessage).length,
      fillings: count("Filling"),
      designs: count("Design"),
      toppings: count("Toppings"),
      categories,
    };
  } catch (e) {
    console.error("[about] menu unavailable", e);
    return null;
  }
}

function noticeText(hours: number) {
  if (hours <= 24) return "a day";
  return hours % 24 === 0 ? `${hours / 24} days` : `${hours} hours`;
}

// PLACEHOLDER copy in "Our story": replace with the owner's real story before launch.
export default async function AboutPage() {
  const [facts, settings] = await Promise.all([loadFacts(), getSettings().catch(() => DEFAULT_SETTINGS)]);
  const photos = pick("classic-vanilla", "fudgy-chocolate-brownie");
  const notice = noticeText(settings.leadTimeHours);

  const stats = facts
    ? [
        { value: facts.total, label: "things on the menu", sub: `across ${facts.categories.length} categories` },
        { value: facts.eggless, label: "can be made eggless", sub: `${facts.egglessReady} are eggless already` },
        { value: facts.withMessage, label: "can carry your message", sub: "written by hand on the cake" },
        { value: notice === "a day" ? "1 day" : notice, label: "is all the notice we need", sub: "custom designs: 2–3 days" },
      ]
    : [];

  const principles = [
    {
      icon: Sunrise,
      title: "Baked to order",
      body: `Nothing waits on a shelf. Order ${notice} ahead and your cake is baked and finished the morning it leaves.`,
    },
    {
      icon: Palette,
      title: "Made your way",
      body: facts?.fillings
        ? `Choose the size, then ${facts.fillings} fillings, ${facts.designs} finishes and ${facts.toppings} toppings, plus a message on top.`
        : "Choose the size, filling, finish and toppings, plus a message on top.",
    },
    {
      icon: Leaf,
      title: "Eggless, if you like",
      body: facts
        ? `${facts.eggless} of our ${facts.total} bakes can be made without eggs. Just pick “Eggless” when you order.`
        : "Most of the menu can be made without eggs. Just pick “Eggless” when you order.",
    },
    {
      icon: Truck,
      title: "To your door, or collect",
      body: `We deliver across ${site.address.city} for ${formatINR(settings.deliveryFee)}, free over ${formatINR(settings.freeDeliveryThreshold)}. Or pick up from our kitchen in a time slot.`,
    },
  ];

  return (
    <>
      <PageBand
        title="A small kitchen that bakes to order"
        intro={`${site.name} is a home bakery in ${site.address.city}. We bake birthday cakes, brownies, tea cakes and desserts, one order at a time.`}
      />

      {/* Our story */}
      <section className="mx-auto grid max-w-7xl gap-14 px-5 pt-16 pb-20 sm:px-8 lg:grid-cols-12" aria-labelledby="story-heading">
        <div className="space-y-6 text-xl leading-relaxed text-cocoa-soft lg:col-span-7">
          <p className="text-sm font-semibold tracking-[0.2em] text-cocoa-soft uppercase">Our story</p>
          <h2 id="story-heading" className="font-display text-3xl leading-snug font-semibold tracking-tight text-cocoa sm:text-4xl">
            {site.name} started at home, baking birthday cakes for friends and family.
          </h2>
          <p>
            It still runs from a home kitchen, and nothing is baked ahead and left on a shelf: your cake is made for your order and
            finished the morning it leaves.
          </p>
          <p>
            Every cake can be customised: the weight, the filling, the design, the toppings and the message. Most of the menu can be
            made eggless, and our tea cakes are eggless already.
          </p>
          <p className="rounded-2xl border-2 border-dashed border-cocoa/25 p-5 text-base">
            Placeholder: replace this section with the baker’s own story, photos of the kitchen and any certifications (for example an
            FSSAI registration number).
          </p>
        </div>
        <div className="relative h-[420px] sm:h-[460px] lg:col-span-5">
          {photos.map((p, i) => (
            <div
              key={p.src}
              className={`absolute w-[70%] overflow-hidden rounded-[1.5rem] border-[6px] border-cream shadow-[var(--shadow-lift)] ${i ? "right-0 bottom-0 aspect-square rotate-3" : "top-0 left-0 aspect-[4/5] -rotate-3"}`}
            >
              <Image src={p.src} alt={p.name} fill sizes="(min-width: 1024px) 28vw, 70vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* By the numbers */}
      {stats.length > 0 && (
        <Band tone="cocoa" className="py-16 sm:py-20">
          <h2 className="sr-only">{site.name} in numbers</h2>
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-5 sm:px-8 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="border-l border-cream/15 pl-5">
                <dt className="sr-only">{s.label}</dt>
                <dd className="tabular font-display text-5xl font-semibold tracking-tight text-gold sm:text-6xl">{s.value}</dd>
                <dd className="mt-2 font-semibold text-cream">{s.label}</dd>
                <dd className="mt-0.5 text-sm text-cream/60">{s.sub}</dd>
              </div>
            ))}
          </dl>
        </Band>
      )}

      {/* How we bake */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24" aria-labelledby="how-heading">
        <p className="text-sm font-semibold tracking-[0.2em] text-cocoa-soft uppercase">How we bake</p>
        <h2 id="how-heading" className="mt-3 max-w-[20ch] text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
          Small batches, made for one celebration at a time
        </h2>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-3xl bg-card p-7 shadow-[var(--shadow-soft)]">
              <span className="grid size-12 place-items-center rounded-full bg-blush text-cocoa">
                <Icon className="size-5" aria-hidden strokeWidth={1.8} />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-cocoa-soft">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* What we bake */}
      {facts && facts.categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8" aria-labelledby="bake-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 id="bake-heading" className="text-4xl font-semibold tracking-tight sm:text-5xl">
              What comes out of our oven
            </h2>
            <Link href="/menu" className="pipe-link inline-flex shrink-0 items-center gap-2 font-semibold">
              See the full menu <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {facts.categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/menu?category=${c.slug}`}
                  className="group block overflow-hidden rounded-3xl bg-card shadow-[var(--shadow-soft)] transition-[box-shadow,translate] duration-500 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-blush">
                    {c.imageUrl && (
                      <Image
                        src={c.imageUrl}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 22vw, 45vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <p className="font-display text-lg leading-tight font-semibold sm:text-xl">{c.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {c._count.products} {c._count.products === 1 ? "item" : "items"}
                    </p>
                    {c.description && <p className="mt-2 hidden text-sm text-cocoa-soft sm:line-clamp-2">{c.description}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Find us */}
      <Band tone="blush" className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h2 className="text-balance text-4xl font-semibold tracking-tight">Come say hello</h2>
            <dl className="mt-8 grid gap-6 text-cocoa sm:grid-cols-3">
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-5 shrink-0 text-cocoa-soft" aria-hidden />
                <div>
                  <dt className="text-xs font-semibold tracking-[0.14em] text-cocoa-soft uppercase">Kitchen</dt>
                  <dd className="mt-1">
                    {site.address.street}, {site.address.city} {site.address.postalCode}
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Clock className="mt-0.5 size-5 shrink-0 text-cocoa-soft" aria-hidden />
                <div>
                  <dt className="text-xs font-semibold tracking-[0.14em] text-cocoa-soft uppercase">Hours</dt>
                  <dd className="mt-1">{site.hours}</dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Phone className="mt-0.5 size-5 shrink-0 text-cocoa-soft" aria-hidden />
                <div>
                  <dt className="text-xs font-semibold tracking-[0.14em] text-cocoa-soft uppercase">Call</dt>
                  <dd className="mt-1">
                    <a href={`tel:+${site.whatsapp}`} className="hover:underline">
                      {site.phoneDisplay}
                    </a>
                  </dd>
                </div>
              </div>
            </dl>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/custom-cake"
              className="group inline-flex h-13 items-center gap-2 rounded-full bg-cocoa px-7 font-semibold text-cream transition-colors hover:bg-cocoa-soft"
            >
              Request a custom cake <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <a
              href={whatsappLink("Hi! I'd like to know more about your cakes.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-13 items-center gap-2 rounded-full border border-cocoa/25 px-6 font-semibold text-cocoa transition-colors hover:border-cocoa hover:bg-cocoa hover:text-cream"
            >
              <WhatsAppIcon className="size-5" /> WhatsApp us
            </a>
          </div>
        </div>
      </Band>
    </>
  );
}
