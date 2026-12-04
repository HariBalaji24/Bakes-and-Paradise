"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Fade + rise on enter, with a slight scroll parallax afterwards, for every
 * direct child marked [data-reveal]. Children stay visible without JS or
 * when reduced motion is on.
 */
export function ScrollReveal({
  children,
  className,
  as: Tag = "div",
  parallax = 24,
  start = "top 85%",
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "ul" | "section"; parallax?: number; start?: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
      if (!items.length) return;
      gsap.fromTo(
        items,
        { autoAlpha: 0, y: 40 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: "expo.out",
          stagger: 0.07,
          scrollTrigger: { trigger: root, start, once: true },
        },
      );
      // Parallax on an inner wrapper so it doesn't fight the reveal's y. parallax={0} turns it off.
      if (parallax) gsap.utils.toArray<HTMLElement>("[data-parallax]", root).forEach((el, i) => {
        gsap.fromTo(
          el,
          { y: parallax * (1 + (i % 2) * 0.5) },
          { y: -parallax * (1 + (i % 2) * 0.5), ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.5 } },
        );
      });
    }, root);
    return () => ctx.revert();
  }, [parallax, start]);

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={className} {...rest}>
      {children}
    </Tag>
  );
}
