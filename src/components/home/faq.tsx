"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Band } from "@/components/piping";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const ease = [0.16, 1, 0.3, 1] as const;

export type Faq = { q: string; a: string };

export function FaqBand({ faqs, whatsapp }: { faqs: Faq[]; whatsapp: string }) {
  const reduced = useReducedMotion();

  return (
    <Band tone="blush" className="relative overflow-hidden py-24 sm:py-32" aria-labelledby="faq-heading">
      <div aria-hidden className="pointer-events-none absolute top-1/3 left-1/2 size-[44rem] -translate-x-1/2 rounded-full bg-cream/60 blur-3xl" />


      <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
        <motion.p
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease }}
          className="text-sm font-semibold tracking-[0.2em] text-cocoa-soft uppercase"
        >
          Questions, answered
        </motion.p>
        <motion.h2
          id="faq-heading"
          initial={reduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.05, ease }}
          className="mt-3 text-balance text-4xl font-semibold tracking-tight sm:text-6xl"
        >
          Good to know
        </motion.h2>
        <motion.p
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.1, ease }}
          className="mt-5 text-lg text-cocoa-soft"
        >
          Anything else?{" "}
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="pipe-link font-semibold text-cocoa">
            Ask us on WhatsApp
          </a>
          .
        </motion.p>

        <Accordion className="mt-12 gap-4 text-left">
          {faqs.map((f, i) => (
            <motion.div
              key={f.q}
              initial={reduced ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.7, delay: i * 0.07, ease }}
            >
              <AccordionItem
                value={f.q}
                className="group/faq rounded-3xl border border-cocoa/10 bg-cream/80 px-4 shadow-sm backdrop-blur transition-[box-shadow,transform,background-color] duration-300 hover:-translate-y-0.5 hover:shadow-md data-open:bg-cream data-open:shadow-[var(--shadow-lift)] sm:px-6"
              >
                <AccordionTrigger className="items-center gap-4 py-5 font-display text-lg font-semibold tracking-tight hover:no-underline sm:text-xl">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-base leading-relaxed text-cocoa-soft sm:text-lg">{f.a}</AccordionContent>
              </AccordionItem>
            </motion.div>
          ))}
        </Accordion>
      </div>
    </Band>
  );
}
