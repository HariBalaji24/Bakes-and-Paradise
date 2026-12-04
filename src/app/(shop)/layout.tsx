import { CartDrawer } from "@/components/site/cart-drawer";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeaderSlot } from "@/components/site/site-header-slot";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { LocalBusinessJsonLd } from "@/components/site/json-ld";
import { SmoothScroll } from "@/components/smooth-scroll";
import { getLiveAnnouncements } from "@/lib/announcements";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const bar = (await getLiveAnnouncements()).find((a) => a.showInBar) ?? null;
  return (
    <SmoothScroll>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-cocoa px-4 py-2 text-cream focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SiteHeaderSlot bar={bar} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <CartDrawer />
      <WhatsAppButton />
      <LocalBusinessJsonLd />
    </SmoothScroll>
  );
}
