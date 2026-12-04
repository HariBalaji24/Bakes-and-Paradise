"use client";

import { ArrowUp } from "lucide-react";
import { useLenis } from "@/components/smooth-scroll";

export function BackToTop() {
  const lenis = useLenis();
  return (
    <button
      type="button"
      onClick={() => {
        if (lenis) lenis.scrollTo(0);
        else window.scrollTo({ top: 0 });
      }}
      className="group inline-flex items-center gap-1.5 rounded-full py-1 font-medium text-cream/70 transition-colors hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
    >
      Back to top
      <ArrowUp className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden />
    </button>
  );
}
