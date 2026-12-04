import type { Metadata } from "next";
import { Clock, MessageCircle, Leaf } from "lucide-react";
import { CustomCakeForm, type CustomCakeGuide } from "@/components/custom-cake-form";
import { PageBand, TipBadge } from "@/components/piping";
import { listProducts } from "@/lib/catalog";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { formatINR } from "@/lib/money";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Custom cake request",
  description: "Send a reference photo and your ideas. We’ll design the cake and send you a quote on WhatsApp.",
  alternates: { canonical: "/custom-cake" },
};

export const revalidate = 300;

const STEPS = [
  { tip: "#1M", title: "Send your idea", text: "Fill in this form. A reference photo helps a lot." },
  { tip: "#2D", title: "Get a design and price", text: "We reply on WhatsApp, usually the same day." },
  { tip: "#104", title: "Confirm and relax", text: "We bake it fresh for your date. Most designs need 2–3 days’ notice." },
];

// Rough industry guide for round cakes; shown as a guide, not a promise.
const SERVINGS = [
  { kg: "0.5 kg", people: "4–6" },
  { kg: "1 kg", people: "8–10" },
  { kg: "1.5 kg", people: "12–15" },
  { kg: "2 kg", people: "16–20" },
  { kg: "3 kg", people: "25–30" },
];

/** Builds the price and flavour guide from the live birthday-cake menu. */
async function loadGuide(): Promise<CustomCakeGuide | null> {
  try {
    const { items } = await listProducts({ category: "birthday-cakes", pageSize: 100 });
    if (!items.length) return null;
    const sample = items.find((p) => p.options.some((o) => o.type === "Weight")) ?? items[0];
    const byType = (t: string) => sample.options.filter((o) => o.type === t);
    const toppings = byType("Toppings").filter((o) => o.priceDelta > 0);
    return {
      priceFrom: Math.min(...items.map((p) => p.basePrice)),
      sizes: byType("Weight").map((o) => ({ kg: parseFloat(o.label), multiplier: o.multiplier })).filter((s) => !Number.isNaN(s.kg)),
      flavours: items.map((p) => p.name),
      popular: items.filter((p) => p.isBestseller).map((p) => p.name).slice(0, 6),
      addOns: [
        ...byType("Design").filter((o) => o.priceDelta > 0).map((o) => ({ label: o.label.replace(/\s*\(.*\)$/, ""), price: o.priceDelta })),
        ...(toppings.length ? [{ label: "Toppings", price: Math.min(...toppings.map((o) => o.priceDelta)), from: true }] : []),
      ],
      eggless: byType("Egg / Eggless").find((o) => /eggless/i.test(o.label))?.priceDelta ?? null,
    };
  } catch (e) {
    console.error("[custom-cake] menu unavailable", e);
    return null;
  }
}

export default async function CustomCakePage() {
  const [guide, settings] = await Promise.all([loadGuide(), getSettings().catch(() => DEFAULT_SETTINGS)]);

  return (
    <>
      <PageBand
        tone="gold"
        title="Tell us about your dream cake"
        intro="Themed birthdays, tiered anniversaries, a copy of a cake you saw online: send a photo and a few details and we’ll reply with a design and a price."
      >
        <ul className="mt-8 flex flex-wrap gap-2.5 text-sm font-medium text-cocoa">
          <li className="inline-flex items-center gap-2 rounded-full bg-cream/70 px-4 py-2">
            <MessageCircle className="size-4" aria-hidden /> Quote on WhatsApp, usually same day
          </li>
          <li className="inline-flex items-center gap-2 rounded-full bg-cream/70 px-4 py-2">
            <Clock className="size-4" aria-hidden /> 2–3 days’ notice for most designs
          </li>
          <li className="inline-flex items-center gap-2 rounded-full bg-cream/70 px-4 py-2">
            <Leaf className="size-4" aria-hidden /> Eggless on request
          </li>
        </ul>
      </PageBand>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-14 pb-28 sm:px-8 lg:grid-cols-[1fr_380px] lg:gap-14">
        <CustomCakeForm guide={guide} />

        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start" aria-label="Before you order">
          <section className="rounded-3xl bg-card p-7 shadow-[var(--shadow-soft)]">
            <h2 className="font-display text-2xl font-semibold tracking-tight">How it works</h2>
            <ol className="mt-6 space-y-5">
              {STEPS.map((s) => (
                <li key={s.tip} className="flex gap-4">
                  <TipBadge tip={s.tip} className="w-16 shrink-0 pt-0.5" />
                  <div>
                    <p className="font-semibold">{s.title}</p>
                    <p className="mt-0.5 text-sm text-cocoa-soft">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {guide && (
            <section className="rounded-3xl bg-card p-7 shadow-[var(--shadow-soft)]">
              <h2 className="font-display text-2xl font-semibold tracking-tight">What it costs</h2>
              <p className="mt-2 text-sm text-cocoa-soft">
                Cakes on our menu start at <strong className="text-cocoa">{formatINR(guide.priceFrom)}</strong> for 0.5 kg. Custom
                designs are priced on size and detail. These menu add-ons give you an idea:
              </p>
              <dl className="mt-5 divide-y divide-border text-sm">
                {guide.addOns.map((a) => (
                  <div key={a.label} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-cocoa-soft">{a.label}</dt>
                    <dd className="tabular shrink-0 font-semibold">
                      {a.from ? "from " : "+"}
                      {formatINR(a.price)}
                    </dd>
                  </div>
                ))}
                {guide.eggless !== null && (
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-cocoa-soft">Eggless</dt>
                    <dd className="tabular shrink-0 font-semibold">{guide.eggless > 0 ? `+${formatINR(guide.eggless)}` : "Free"}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <section className="rounded-3xl bg-card p-7 shadow-[var(--shadow-soft)]">
            <h2 className="font-display text-2xl font-semibold tracking-tight">How much cake?</h2>
            <p className="mt-2 text-sm text-cocoa-soft">A rough guide for a round cake, with regular slices.</p>
            <table className="mt-4 w-full text-sm">
              <caption className="sr-only">Cake size and number of people it serves</caption>
              <thead>
                <tr className="text-left text-xs tracking-[0.12em] text-muted-foreground uppercase">
                  <th scope="col" className="pb-2 font-semibold">Size</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Serves</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {SERVINGS.map((s) => (
                  <tr key={s.kg}>
                    <th scope="row" className="py-2 text-left font-medium">{s.kg}</th>
                    <td className="tabular py-2 text-right text-cocoa-soft">{s.people} people</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-3xl bg-blush p-7 text-cocoa">
            <h2 className="font-display text-xl font-semibold">Good to know</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>No payment now. We confirm the design and price with you first.</li>
              <li>
                Delivery in {site.address.city} is {formatINR(settings.deliveryFee)}, free over {formatINR(settings.freeDeliveryThreshold)}. Or
                pick up from our kitchen.
              </li>
              <li>Tell us about any allergies in the description.</li>
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
