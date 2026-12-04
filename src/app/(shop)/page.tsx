import { CustomBand, Hero, MenuRows, OffersBand, StepsBand } from "@/components/home/sections";
import { BestsellerCarousel } from "@/components/home/bestseller-carousel";
import { Band } from "@/components/piping";
import { FaqBand, type Faq } from "@/components/home/faq";
import { getBestsellers, getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { getLiveAnnouncements } from "@/lib/announcements";
import { formatINR } from "@/lib/money";
import { site, whatsappLink } from "@/config/site";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const revalidate = 300;

// Tip numbers are real piping nozzles, used here because the order of the steps matters.
const STEPS = [
  { tip: "#1M", title: "Choose and customise", body: "Pick a cake, then the weight, filling, design and toppings. The price updates as you go." },
  { tip: "#2D", title: "Pick a day and time", body: "Order at least a day ahead. Choose delivery to your door or pickup from our kitchen." },
  { tip: "#104", title: "We bake it fresh", body: "Your cake is baked and finished the morning it leaves. Track it with your order ID." },
];

async function loadHome() {
  try {
    const [categories, bestsellers, settings, announcements] = await Promise.all([getCategories(), getBestsellers(10), getSettings(), getLiveAnnouncements()]);
    return { categories, bestsellers, settings, announcements };
  } catch (e) {
    console.error("[home] database unavailable", e);
    return { categories: [], bestsellers: [], settings: null, announcements: [] };
  }
}

export default async function HomePage() {
  const { categories, bestsellers, settings, announcements } = await loadHome();
  const leadHours = settings?.leadTimeHours ?? 24;

  const faqs: Faq[] = [
    { q: "How far ahead should I order?", a: `At least ${leadHours} hours before you need it. For custom designs or cakes over 2 kg, give us 2–3 days.` },
    { q: "Do you make eggless cakes?", a: "Yes. Almost every cake can be made eggless: choose “Eggless” when you customise it. Our tea cakes are eggless by default." },
    {
      q: "Where do you deliver, and what does it cost?",
      a: settings
        ? `We deliver across ${site.address.city} for ${formatINR(settings.deliveryFee)}. Orders of ${formatINR(settings.freeDeliveryThreshold)} or more ship free. Pickup is always free.`
        : "We deliver across the city. Delivery is free above a minimum order, and pickup is always free.",
    },
    { q: "Can I send a cake as a gift?", a: "Of course. Enter the recipient’s address at checkout and add your message for the cake. We’ll call the number you give if we can’t find the address." },
    { q: "How do I pay?", a: "Pay online with UPI, cards, net banking or wallets through Razorpay, or choose Cash on Delivery." },
    { q: "Can you recreate a cake from a photo?", a: "Send us a custom cake request with a reference photo. We’ll reply on WhatsApp with a quote, usually within a few hours." },
  ];

  return (
    <>
      <Hero products={bestsellers.filter((p) => p.images.length).slice(0, 4)} leadHours={leadHours} city={site.address.city} announcement={announcements[0] ?? null} />

      <MenuRows categories={categories} />

      {bestsellers.length > 0 && (
        <Band tone="cocoa" className="py-24 sm:py-32" aria-labelledby="best-heading">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 sm:flex-row sm:items-end sm:px-8">
            <div>
              <h2 id="best-heading" className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
                The ones people order again
              </h2>
              <p className="mt-4 text-lg text-cream/75">Our bestsellers. Each card wears the colour of its flavour.</p>
            </div>
            <Link href="/menu?bestseller=true" className="pipe-link inline-flex shrink-0 items-center gap-2 font-semibold">
              All bestsellers <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mx-auto mt-12 max-w-7xl px-5 sm:px-8">
            <BestsellerCarousel products={bestsellers} />
          </div>
        </Band>
      )}

      <StepsBand steps={STEPS} />
      <OffersBand items={announcements} />
      <CustomBand whatsapp={whatsappLink("Hi! I'd like a custom cake.")} />

      <FaqBand faqs={faqs} whatsapp={whatsappLink("Hi! I have a question.")} />
    </>
  );
}
