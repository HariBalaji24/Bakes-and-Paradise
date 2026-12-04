"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

// The piping vocabulary. One motion law: anything that animates is piped,
// drawing on as a continuous stroke from left to right.

const ease = [0.16, 1, 0.3, 1] as const;

export type Tone = "blush" | "cream" | "cocoa" | "gold";

export const TONE: Record<Tone, { bg: string; ink: string; soft: string; ridge: string; className: string }> = {
  blush: { bg: "#f3d9d4", ink: "#3b2418", soft: "#6b4f40", ridge: "#e2b9b1", className: "bg-blush text-cocoa" },
  cream: { bg: "#fbf5ec", ink: "#3b2418", soft: "#6b4f40", ridge: "#eadcc6", className: "bg-cream text-cocoa" },
  cocoa: { bg: "#3b2418", ink: "#fbf5ec", soft: "#e4d3c2", ridge: "#55372a", className: "bg-cocoa text-cream" },
  gold: { bg: "#e6cf96", ink: "#3b2418", soft: "#5b4330", ridge: "#d3b876", className: "bg-gold-soft text-cocoa" },
};

/** A full-bleed buttercream band. */
export function Band({
  tone,
  className,
  children,
  as: Tag = "section",
  ...rest
}: {
  tone: Tone;
  className?: string;
  children: React.ReactNode;
  as?: "section" | "div" | "footer";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("relative", TONE[tone].className, className)} {...rest}>
      {children}
    </Tag>
  );
}

/** A thin piped rule (a wavy stroke) used between list rows. Pipes in on view. */
export function PipedRule({ color = "currentColor", className }: { color?: string; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <svg aria-hidden className={cn("h-3 w-full", className)} viewBox="0 0 400 12" preserveAspectRatio="none">
      <motion.path
        d="M0 6 Q5 1 10 6 T20 6 T30 6 T40 6 T50 6 T60 6 T70 6 T80 6 T90 6 T100 6 T110 6 T120 6 T130 6 T140 6 T150 6 T160 6 T170 6 T180 6 T190 6 T200 6 T210 6 T220 6 T230 6 T240 6 T250 6 T260 6 T270 6 T280 6 T290 6 T300 6 T310 6 T320 6 T330 6 T340 6 T350 6 T360 6 T370 6 T380 6 T390 6 T400 6"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={reduced ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease }}
      />
    </svg>
  );
}

/** A piped rosette: a tight spiral swirl. */
export function Rosette({ className, color = "#c9a24b", delay = 0 }: { className?: string; color?: string; delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={className}>
      <motion.path
        d="M32 32 m0 -2 c3 0 4 3 2 5 c-3 3 -8 1 -8 -3 c0 -6 7 -9 12 -6 c6 3 6 12 0 16 c-7 5 -17 1 -18 -7 c-1 -10 8 -17 17 -15 c10 2 15 13 10 22 c-5 9 -18 11 -26 5"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, delay, ease }}
      />
    </svg>
  );
}

/** A piping-tip marker: a small drawn nozzle with its number. Used where sequence matters. */
export function TipBadge({ tip, className, inverted = false }: { tip: string; className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold tabular", className)}>
      <svg aria-hidden viewBox="0 0 24 28" className="h-6 w-5">
        <path d="M3 2 H21 L15 22 H9 Z" fill={inverted ? "#fbf5ec" : "#3b2418"} />
        <path d="M9 22 L10 26 L11.5 23 L12 27 L12.5 23 L14 26 L15 22" fill={inverted ? "#fbf5ec" : "#3b2418"} />
        <path d="M6 6 H18" stroke={inverted ? "#3b2418" : "#c9a24b"} strokeWidth="1.5" />
      </svg>
      <span>{tip}</span>
    </span>
  );
}

/** Page-opening band shared by every shop page except home. */
export function PageBand({
  tone = "blush",
  title,
  intro,
  children,
  className,
}: {
  tone?: Tone;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <section className={cn("relative pt-28 pb-14 sm:pt-36 sm:pb-20", TONE[tone].className, className)}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.h1
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          className="text-balance text-5xl font-semibold tracking-tight sm:text-7xl"
        >
          {title}
        </motion.h1>
        {intro && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.08, ease }}
            className="mt-5 text-lg sm:text-xl"
            style={{ color: TONE[tone].soft }}
          >
            {intro}
          </motion.div>
        )}
        {children}
      </div>
    </section>
  );
}
