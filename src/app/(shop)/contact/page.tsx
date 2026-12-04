import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CakeSlice, CalendarClock, Clock, CreditCard, Mail, MapPin, PackageSearch, Phone, Store, Truck } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/site/icons";
import { Band, PageBand } from "@/components/piping";
import { Reveal } from "@/components/reveal";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { formatINR } from "@/lib/money";
import { site, whatsappLink } from "@/config/site";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contact",
  description: `Call, WhatsApp or visit ${site.name} in ${site.address.city}.`,
  alternates: { canonical: "/contact" },
};

async function loadSettings() {
  try {
    return await getSettings();
  } catch (e) {
    console.error("[contact] settings unavailable", e);
    return DEFAULT_SETTINGS;
  }
}

export default async function ContactPage() {
  const settings = await loadSettings();
  const address = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}`;
  const mapQuery = encodeURIComponent(`${site.address.street}, ${site.address.city} ${site.address.postalCode}`);
  const instagramHandle = "@" + site.instagram.replace(/\/$/, "").split("/").pop();

  const channels = [
    {
      icon: WhatsAppIcon,
      label: "WhatsApp",
      value: site.phoneDisplay,
      note: "Fastest reply, usually within the hour. Send photos for custom cakes here.",
      href: whatsappLink("Hi! I have a question."),
      cta: "Start a chat",
      external: true,
    },
    { icon: Phone, label: "Call us", value: site.phoneDisplay, note: "For same-week orders and delivery questions.", href: `tel:+${site.whatsapp}`, cta: "Call now" },
    { icon: Mail, label: "Email", value: site.email, note: "Bulk, corporate and event orders. We reply within a day.", href: `mailto:${site.email}`, cta: "Write to us" },
    { icon: InstagramIcon, label: "Instagram", value: instagramHandle, note: "See our latest bakes and DM us for ideas.", href: site.instagram, cta: "Follow along", external: true },
  ];

  const details = [
    {
      icon: CalendarClock,
      title: "Order ahead",
      body: `Place orders at least ${settings.leadTimeHours} hours before you need them. Custom designs and cakes over 2 kg need 2–3 days.`,
    },
    {
      icon: Truck,
      title: "Delivery",
      body: `We deliver across ${site.address.city} for ${formatINR(settings.deliveryFee)}. Orders of ${formatINR(settings.freeDeliveryThreshold)} or more ship free.`,
    },
    { icon: Store, title: "Pickup", body: "Pickup from our kitchen is always free. Choose a time at checkout and we’ll have it boxed and ready." },
    { icon: CreditCard, title: "Payments", body: "UPI, cards, net banking and wallets through Razorpay, or Cash on Delivery." },
  ];

  return (
    <>
      <PageBand tone="cocoa" title="Say hello" intro="WhatsApp is the fastest way to reach us. We reply between bakes, usually within the hour.">
        <div className="mt-9 flex flex-wrap gap-3">
          <a
            href={whatsappLink("Hi! I have a question.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-13 items-center gap-2 rounded-full bg-cream px-7 text-base font-semibold text-cocoa transition-colors hover:bg-blush"
          >
            <WhatsAppIcon className="size-5" /> Chat on WhatsApp
          </a>
          <a
            href={`tel:+${site.whatsapp}`}
            className="inline-flex h-13 items-center gap-2 rounded-full border border-cream/40 px-7 text-base font-semibold text-cream transition-colors hover:bg-cream/10"
          >
            <Phone className="size-5" /> {site.phoneDisplay}
          </a>
        </div>
        <p className="mt-8 flex items-center gap-2 text-sm text-cream/70">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
          </span>
          Open {site.hours}
        </p>
      </PageBand>

      {/* Ways to reach us */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24" aria-labelledby="reach-heading">
        <h2 id="reach-heading" className="text-3xl font-semibold tracking-tight sm:text-5xl">
          Pick whatever’s easiest
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {channels.map((c, i) => (
            <Reveal key={c.label} delay={i * 0.08}>
              <a
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex h-full flex-col rounded-3xl border border-cocoa/10 bg-white/60 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-[var(--shadow-lift)]"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-blush text-cocoa transition-colors group-hover:bg-gold-soft">
                  <c.icon className="size-6" aria-hidden />
                </span>
                <span className="mt-5 text-sm font-semibold tracking-wide text-cocoa-soft uppercase">{c.label}</span>
                <span className="mt-1 font-display text-xl font-semibold tracking-tight break-words">{c.value}</span>
                <span className="mt-3 flex-1 text-cocoa-soft">{c.note}</span>
                <span className="mt-5 inline-flex items-center gap-1.5 font-semibold">
                  {c.cta} <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Visit the kitchen */}
      <Band tone="blush" className="py-20 sm:py-24" aria-labelledby="visit-heading">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <h2 id="visit-heading" className="text-3xl font-semibold tracking-tight sm:text-5xl">
              Visit the kitchen
            </h2>
            <p className="mt-4 text-lg text-cocoa-soft">We’re a home bakery, so pickups are by order. Message us before you drop by and we’ll have your bake ready.</p>
            <dl className="mt-8 space-y-6">
              <div className="flex gap-4">
                <MapPin className="mt-1 size-5 shrink-0 text-gold-ink" aria-hidden />
                <div>
                  <dt className="text-sm font-semibold tracking-wide text-cocoa-soft uppercase">Address</dt>
                  <dd className="mt-1 text-lg font-semibold">{address}</dd>
                </div>
              </div>
              <div className="flex gap-4">
                <Clock className="mt-1 size-5 shrink-0 text-gold-ink" aria-hidden />
                <div>
                  <dt className="text-sm font-semibold tracking-wide text-cocoa-soft uppercase">Hours</dt>
                  <dd className="mt-1 text-lg font-semibold">{site.hours}</dd>
                  <dd className="text-cocoa-soft">Messages after hours are answered the next morning.</dd>
                </div>
              </div>
            </dl>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-cocoa px-6 font-semibold text-cream transition-colors hover:bg-cocoa-soft"
            >
              Get directions <ArrowUpRight className="size-4" />
            </a>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="overflow-hidden rounded-[2rem] border-[6px] border-cream shadow-[var(--shadow-lift)]">
              <iframe
                title={`Map showing ${site.name}`}
                src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                className="block h-[360px] w-full sm:h-[440px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </Reveal>
        </div>
      </Band>

      {/* Before you order */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24" aria-labelledby="info-heading">
        <h2 id="info-heading" className="text-3xl font-semibold tracking-tight sm:text-5xl">
          Good to know before you order
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {details.map((d, i) => (
            <Reveal key={d.title} delay={i * 0.08} className="rounded-3xl bg-gold-soft/40 p-6">
              <d.icon className="size-7 text-gold-ink" strokeWidth={1.6} aria-hidden />
              <h3 className="mt-4 font-display text-xl font-semibold tracking-tight">{d.title}</h3>
              <p className="mt-2 text-cocoa-soft">{d.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Next steps */}
      <section className="mx-auto max-w-7xl px-5 pb-28 sm:px-8">
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal>
            <Link
              href="/custom-cake"
              className="group flex h-full items-center gap-5 rounded-3xl bg-cocoa p-7 text-cream transition-transform duration-300 hover:-translate-y-1 sm:p-9"
            >
              <CakeSlice className="size-10 shrink-0 text-gold" strokeWidth={1.5} aria-hidden />
              <span className="flex-1">
                <span className="block font-display text-2xl font-semibold tracking-tight">Planning something special?</span>
                <span className="mt-1 block text-cream/75">Send a photo and a few details for a custom cake quote.</span>
              </span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
          <Reveal delay={0.08}>
            <Link
              href="/track"
              className="group flex h-full items-center gap-5 rounded-3xl border border-cocoa/10 bg-blush p-7 transition-transform duration-300 hover:-translate-y-1 sm:p-9"
            >
              <PackageSearch className="size-10 shrink-0 text-cocoa" strokeWidth={1.5} aria-hidden />
              <span className="flex-1">
                <span className="block font-display text-2xl font-semibold tracking-tight">Already ordered?</span>
                <span className="mt-1 block text-cocoa-soft">Track your order with the order ID from your confirmation.</span>
              </span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
