"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { usePrefersMotion } from "@/hooks/use-prefers-motion";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/catalog";

const GAP = 16;
const SPRING = { type: "spring", stiffness: 260, damping: 34, mass: 0.9 } as const;

/** Cards fully in view at each width; on phones a sliver of the next card peeks in. */
function perViewFor(width: number) {
  if (width >= 1100) return 4;
  if (width >= 800) return 3;
  if (width >= 520) return 2;
  return 1.15;
}

export function BestsellerCarousel({ products }: { products: ProductDTO[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const x = useMotionValue(0);
  const motionOk = usePrefersMotion();

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const perView = perViewFor(width);
  const whole = Math.floor(perView);
  const cardW = width ? (width - GAP * (Math.ceil(perView) - 1)) / perView : 0;
  const step = cardW + GAP;
  const maxIndex = Math.max(0, products.length - whole);
  // One click moves a full "page" of cards, so 10 bestsellers take 3 clicks on desktop.
  const pageStep = Math.max(1, whole);
  const pages = Math.ceil((maxIndex + 1) / pageStep) || 1;
  const page = Math.min(pages - 1, Math.ceil(index / pageStep));

  const go = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(maxIndex, next));
      setIndex(clamped);
      return clamped;
    },
    [maxIndex],
  );

  // Slide the track whenever the index or the card size changes.
  useEffect(() => {
    if (!step) return;
    const target = -index * step;
    if (!motionOk) {
      x.set(target);
      return;
    }
    const controls = animate(x, target, SPRING);
    return () => controls.stop();
  }, [index, step, motionOk, x]);

  // Keep the index valid after a resize (e.g. rotating a phone).
  useEffect(() => {
    if (index > maxIndex) setIndex(maxIndex);
  }, [index, maxIndex]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const moved = -info.offset.x / step;
    const fling = -info.velocity.x / 1000;
    const delta = Math.round(moved + fling * 0.6);
    const target = go(index + (delta === 0 ? 0 : delta));
    // If the index didn't change, the effect won't run, so spring back explicitly.
    if (target === index) animate(x, -index * step, motionOk ? SPRING : { duration: 0 });
  };

  // Stop a click that ends a drag (or lands mid-slide) from opening the product.
  const blockClickWhileMoving = useCallback(
    (e: React.MouseEvent) => {
      if (Math.abs(x.getVelocity()) > 50) e.preventDefault();
    },
    [x],
  );

  const atStart = index === 0;
  const atEnd = index >= maxIndex;
  const first = index + 1;
  const last = Math.min(products.length, index + whole);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Bestsellers"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(index + pageStep); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(index - pageStep); }
      }}
    >
      {/* Vertical padding keeps the card hover lift and shadow from being clipped. */}
      <div ref={viewport} className="-my-6 overflow-hidden py-6">
        <motion.ul
          // will-change: own GPU layer, so sliding doesn't repaint the cards (≈30fps → 120fps on desktop).
          className="flex cursor-grab touch-pan-y will-change-transform active:cursor-grabbing"
          style={{ x, gap: GAP }}
          drag={maxIndex > 0 ? "x" : false}
          dragConstraints={{ left: -maxIndex * step - 40, right: 40 }}
          dragElastic={0.12}
          dragMomentum={false}
          onDragEnd={onDragEnd}
        >
          {products.map((p, i) => (
            <Slide
              key={p.id}
              product={p}
              i={i}
              total={products.length}
              visible={i >= index && i < index + Math.ceil(perView)}
              width={cardW}
              motionOk={motionOk}
              onClickCapture={blockClickWhileMoving}
            />
          ))}
        </motion.ul>
      </div>

      {maxIndex > 0 && (
        // Phones: ◀ dots ▶ from the left, clear of the floating WhatsApp button. Wider: dots left, arrows right.
        <div className="mt-8 flex items-center gap-3 sm:gap-2">
          <div className="order-2 flex items-center gap-2 sm:order-1 sm:mr-auto" aria-hidden>
            {Array.from({ length: pages }, (_, p) => (
              <button
                key={p}
                type="button"
                tabIndex={-1}
                onClick={() => go(p * pageStep)}
                className="group grid h-6 place-items-center"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-out-expo)]",
                    p === page ? "w-8 bg-gold" : "w-1.5 bg-cream/30 group-hover:bg-cream/60",
                  )}
                />
              </button>
            ))}
          </div>

          <p className="sr-only" aria-live="polite">
            Showing {first} to {last} of {products.length}
          </p>

          <CarouselButton className="order-1 sm:order-2" label="Previous bestsellers" disabled={atStart} onClick={() => go(index - pageStep)}>
            <ChevronLeft className="size-5" />
          </CarouselButton>
          <CarouselButton className="order-3" label="Next bestsellers" disabled={atEnd} onClick={() => go(index + pageStep)}>
            <ChevronRight className="size-5" />
          </CarouselButton>
        </div>
      )}
    </div>
  );
}

// The card's props never change while sliding, so only the <li> visibility attributes update.
const Card = memo(ProductCard);

// Memoised so a click only re-renders the slides whose visibility changed, not all ten cards.
const Slide = memo(function Slide({
  product,
  i,
  total,
  visible,
  width,
  motionOk,
  onClickCapture,
}: {
  product: ProductDTO;
  i: number;
  total: number;
  visible: boolean;
  width: number;
  motionOk: boolean;
  onClickCapture: (e: React.MouseEvent) => void;
}) {
  return (
    <motion.li
      aria-roledescription="slide"
      aria-label={`${i + 1} of ${total}`}
      aria-hidden={!visible || undefined}
      inert={!visible || undefined}
      className={cn(
        "shrink-0",
        // Before the first measurement (server render), approximate the same layout in CSS.
        !width && "w-[87%] sm:w-[calc((100%-16px)/2)] md:w-[calc((100%-32px)/3)] xl:w-[calc((100%-48px)/4)]",
      )}
      style={width ? { width } : undefined}
      initial={motionOk ? { opacity: 0, y: 24 } : false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: Math.min(i, 4) * 0.07, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="h-full" onClickCapture={onClickCapture}>
        <Card product={product} priority={i < 2} />
      </div>
    </motion.li>
  );
});

function CarouselButton({
  label,
  disabled,
  onClick,
  className,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: 0.92 }}
      className={cn(className, "grid size-12 place-items-center rounded-full border border-cream/25 text-cream transition-colors duration-200 hover:border-cream hover:bg-cream hover:text-cocoa focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-30")}
    >
      {children}
    </motion.button>
  );
}
