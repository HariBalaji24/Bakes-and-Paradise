"use client";

import { whatsappLink } from "@/config/site";
import { WhatsAppIcon } from "@/components/site/icons";

export function WhatsAppButton() {
  return (
    <a
      href={whatsappLink("Hi! I'd like to order a cake.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-full bg-whatsapp text-white shadow-[var(--shadow-lift)] transition-transform duration-300 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 active:scale-95 sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
