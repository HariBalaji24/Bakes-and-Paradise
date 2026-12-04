// Single place for brand details. Replace these before going live.
export const site = {
  name: "Bakes and Paradise",
  tagline: "Handcrafted cakes, baked fresh at home",
  description:
    "Bakes and Paradise is a home bakery crafting birthday cakes, fudgy brownies, tea cakes, bento cakes and desserts to order. Eggless options available.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // WhatsApp number in international format, digits only (91 = India).
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "919999999999",
  phoneDisplay: "+91 99999 99999",
  email: "hello@bakesandparadise.example",
  address: {
    street: "12 Baker Street, Indiranagar",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560038",
    country: "IN",
  },
  hours: "Mon–Sun, 10:00 AM – 8:00 PM",
  instagram: "https://instagram.com/cakestudio",
  ogImage: "/og.jpg",
} as const;

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${site.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
