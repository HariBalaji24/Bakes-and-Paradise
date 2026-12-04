import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, Mail, MapPin, Phone, Timer, Truck, Wallet } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { InstagramIcon, WhatsAppIcon } from "@/components/site/icons";
import { Band } from "@/components/piping";
import { BackToTop } from "@/components/site/back-to-top";
import { getCategories } from "@/lib/catalog";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { razorpayConfigured } from "@/lib/razorpay";
import { formatINR } from "@/lib/money";

/** "10:00 AM – 12:00 PM" + "6:00 PM – 8:00 PM" → "10 AM – 8 PM" */
function deliveryWindow(slots: string[]) {
  if (!slots.length) return null;
  const start = slots[0].split(/[–-]/)[0]?.trim();
  const end = slots[slots.length - 1].split(/[–-]/).pop()?.trim();
  const tidy = (t?: string) => t?.replace(":00", "");
  return start && end ? `${tidy(start)} – ${tidy(end)}` : null;
}

function noticeText(hours: number) {
  if (hours <= 0) return "Same-day orders welcome";
  if (hours % 24 === 0) return hours === 24 ? "Order a day ahead" : `Order ${hours / 24} days ahead`;
  return `Order ${hours} hours ahead`;
}

async function loadFooterData() {
  // The footer must render even if the database is unreachable.
  const [settings, categories] = await Promise.all([
    getSettings().catch(() => DEFAULT_SETTINGS),
    getCategories().catch(() => []),
  ]);
  return { settings, categories };
}

const HELP = [
  { href: "/custom-cake", label: "Custom cake request" },
  { href: "/track", label: "Track an order" },
  { href: "/#faq-heading", label: "FAQs" },
  { href: "/contact", label: "Contact us" },
  { href: "/about", label: "Our story" },
];

export async function SiteFooter() {
  const { settings, categories } = await loadFooterData();
  const year = new Date().getFullYear();
  const slotHours = deliveryWindow(settings.timeSlots);
  const fullAddress = `${site.address.street}, ${site.address.city} ${site.address.postalCode}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;

  const facts = [
    { icon: Timer, label: "Order notice", value: noticeText(settings.leadTimeHours), sub: "Every cake is baked fresh for you" },
    {
      icon: Truck,
      label: "Delivery",
      value: `${formatINR(settings.deliveryFee)} across ${site.address.city}`,
      sub: `Free on orders over ${formatINR(settings.freeDeliveryThreshold)}`,
    },
    { icon: Clock, label: "Delivery hours", value: slotHours ?? site.hours, sub: `${settings.timeSlots.length} time slots, or pick up` },
    {
      icon: Wallet,
      label: "Payment",
      value: razorpayConfigured() ? "UPI, cards & net banking" : "Cash on delivery",
      sub: razorpayConfigured() ? "or cash on delivery" : "Pay when it arrives",
    },
  ];

  return (
    <Band as="footer" tone="cocoa" className="mt-auto">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Call to action */}
        <div className="flex flex-col gap-8 pt-20 pb-14 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p
              className={
                settings.acceptingOrders
                  ? "inline-flex items-center gap-2 rounded-full bg-cream/8 px-3 py-1 text-sm text-cream/85"
                  : "inline-flex items-center gap-2 rounded-full bg-blush/15 px-3 py-1 text-sm text-blush"
              }
            >
              <span className="relative flex size-2">
                {settings.acceptingOrders && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70 motion-reduce:hidden" />}
                <span className={settings.acceptingOrders ? "relative size-2 rounded-full bg-emerald-400" : "relative size-2 rounded-full bg-blush"} />
              </span>
              {settings.acceptingOrders ? "Taking orders now" : "Not taking orders right now"}
            </p>
            <h2 className="mt-5 max-w-[16ch] text-balance font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              Something to celebrate?
            </h2>
            <p className="mt-4 max-w-[46ch] text-lg text-cream/70">
              Tell us the day and the flavour. We bake it the morning it leaves our kitchen.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/menu"
              className="group inline-flex h-13 items-center gap-2 rounded-full bg-gold px-7 font-semibold text-cocoa transition-colors hover:bg-gold-soft"
            >
              Order a cake <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <a
              href={whatsappLink("Hi! I'd like to order a cake.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-13 items-center gap-2 rounded-full border border-cream/25 px-6 font-semibold text-cream transition-colors hover:border-cream hover:bg-cream hover:text-cocoa"
            >
              <WhatsAppIcon className="size-5" /> Chat on WhatsApp
            </a>
          </div>
        </div>

        {/* Quick facts customers ask before ordering */}
        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl bg-cream/10 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(({ icon: Icon, label, value, sub }) => (
            <div key={label} className="flex gap-4 bg-cocoa p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-cream/8 text-gold">
                <Icon className="size-5" aria-hidden strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-semibold tracking-[0.14em] text-gold uppercase">{label}</dt>
                <dd className="mt-1.5 font-semibold text-cream">{value}</dd>
                <dd className="mt-0.5 text-sm text-cream/60">{sub}</dd>
              </div>
            </div>
          ))}
        </dl>

        {/* Brand + links */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 pt-16 pb-14 lg:grid-cols-[1.2fr_0.95fr_0.85fr_1.3fr] lg:gap-x-10">
          <div className="col-span-2 lg:col-span-1">
            <Image src="/brand/logo-light.png" alt={site.name} width={960} height={411} className="-ml-2 h-auto w-60" />
            <p className="mt-4 max-w-[38ch] text-cream/70">
              A home bakery in {site.address.city}. Birthday cakes, brownies, tea cakes and desserts, made to order, with
              eggless options available.
            </p>
            <div className="mt-6 flex gap-2">
              <SocialLink href={site.instagram} label={`${site.name} on Instagram`}>
                <InstagramIcon className="size-5" />
              </SocialLink>
              <SocialLink href={whatsappLink()} label={`${site.name} on WhatsApp`}>
                <WhatsAppIcon className="size-5" />
              </SocialLink>
              <SocialLink href={`mailto:${site.email}`} label={`Email ${site.name}`} external={false}>
                <Mail className="size-5" strokeWidth={1.7} />
              </SocialLink>
            </div>
          </div>

          <FooterNav title="The menu">
            <FooterLink href="/menu">Everything we bake</FooterLink>
            {categories.map((c) => (
              <FooterLink key={c.slug} href={`/menu?category=${c.slug}`} count={c._count.products}>
                {c.name}
              </FooterLink>
            ))}
            <FooterLink href="/menu?bestseller=true">Bestsellers</FooterLink>
          </FooterNav>

          <FooterNav title="Help">
            {HELP.map((l) => (
              <FooterLink key={l.href} href={l.href}>
                {l.label}
              </FooterLink>
            ))}
          </FooterNav>

          <div className="col-span-2 lg:col-span-1">
            <p className="font-display text-xl font-semibold text-gold">Visit the kitchen</p>
            <address className="mt-4 space-y-4 text-cream/80 not-italic">
              <p className="flex gap-3">
                <MapPin className="mt-0.5 size-[18px] shrink-0 text-cream/50" aria-hidden />
                <span>
                  {site.address.street}
                  <br />
                  {site.address.city} {site.address.postalCode}
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 flex w-fit items-center gap-1 text-sm font-semibold text-cream hover:text-gold"
                  >
                    Get directions <ArrowUpRight className="size-3.5" aria-hidden />
                  </a>
                </span>
              </p>
              <p className="flex gap-3">
                <Clock className="mt-0.5 size-[18px] shrink-0 text-cream/50" aria-hidden />
                <span>
                  {site.hours}
                  <span className="block text-sm text-cream/55">Pickup from our kitchen, by slot</span>
                </span>
              </p>
              <p className="flex gap-3">
                <Phone className="mt-0.5 size-[18px] shrink-0 text-cream/50" aria-hidden />
                <a className="hover:text-cream" href={`tel:+${site.whatsapp}`}>
                  {site.phoneDisplay}
                </a>
              </p>
              <p className="flex gap-3">
                <Mail className="mt-0.5 size-[18px] shrink-0 text-cream/50" aria-hidden />
                <a className="wrap-anywhere hover:text-cream" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
              </p>
            </address>
          </div>
        </div>
      </div>

      {/* Legal bar */}
      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-sm text-cream/55 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            © {year} {site.name}. Baked at home in {site.address.city}.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/credits" className="hover:text-cream">
              Photo credits
            </Link>
            <BackToTop />
          </div>
        </div>
      </div>
    </Band>
  );
}

function FooterNav({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <nav aria-label={title}>
      <p className="font-display text-xl font-semibold text-gold">{title}</p>
      <ul className="mt-4 space-y-3 text-cream/80">{children}</ul>
    </nav>
  );
}

function FooterLink({ href, count, children }: { href: string; count?: number; children: React.ReactNode }) {
  return (
    <li>
      <Link className="group inline-flex items-baseline gap-2 hover:text-cream" href={href}>
        <span className="pipe-link">{children}</span>
        {count !== undefined && count > 0 && (
          <span className="tabular text-xs text-cream/40 transition-colors group-hover:text-cream/70">{count}</span>
        )}
      </Link>
    </li>
  );
}

function SocialLink({ href, label, external = true, children }: { href: string; label: string; external?: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      aria-label={label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="grid size-11 place-items-center rounded-full border border-cream/20 text-cream/85 transition-colors hover:border-cream hover:bg-cream hover:text-cocoa"
    >
      {children}
    </a>
  );
}
