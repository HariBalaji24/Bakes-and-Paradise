"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HERO_BEATS, HERO_FRAMES, HERO_PRELOAD, HERO_SCROLL_VH, frameUrl, type FrameSetName } from "@/config/hero";
import { useLenis } from "@/components/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

const pickSet = (): FrameSetName => (window.matchMedia("(orientation: portrait)").matches ? "mobile" : "desktop");

/** Opacity of a beat at progress p: fades over the first/last 4% of its window. */
function beatOpacity(p: number, from: number, to: number) {
  const fade = 0.04;
  if (p < from || p > to) return 0;
  const isFirst = from === 0;
  const isLast = to === 1;
  const fin = isFirst ? 1 : Math.min(1, (p - from) / fade);
  const fout = isLast ? 1 : Math.min(1, (to - p) / fade);
  return Math.min(fin, fout);
}

export function ScrollHero({ targetId = "categories" }: { targetId?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beatRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const stageRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hintRef = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(0); // 0..1 preload progress
  const lenis = useLenis();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    if (mq.matches) return;

    const canvas = canvasRef.current!;
    const section = sectionRef.current!;
    const ctx = canvas.getContext("2d", { alpha: false })!;
    let set = pickSet();
    let images: (HTMLImageElement | null)[] = [];
    let current = -1;
    let wanted = 0;
    let raf = 0;
    let cancelled = false;

    const draw = () => {
      raf = 0;
      // Nearest loaded frame, searching outward from the wanted index.
      let idx = -1;
      for (let d = 0; d < images.length; d++) {
        if (images[wanted - d]?.complete) { idx = wanted - d; break; }
        if (images[wanted + d]?.complete) { idx = wanted + d; break; }
      }
      if (idx < 0 || idx === current) return;
      current = idx;
      const img = images[idx]!;
      const cw = canvas.width, ch = canvas.height;
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // object-fit: cover
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    };
    const request = () => { if (!raf) raf = requestAnimationFrame(draw); };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.imageSmoothingQuality = "high";
      current = -1;
      request();
    };

    const load = (i: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = img.onerror = () => { if (!cancelled && img.complete && img.naturalWidth) images[i] = img; resolve(); if (Math.abs(i - wanted) < 3) { current = -1; request(); } };
        img.src = frameUrl(set, i);
      });

    const loadSet = async () => {
      const { count } = HERO_FRAMES[set];
      const mine = set;
      images = new Array(count).fill(null);
      current = -1;
      let done = 0;
      // First batch in parallel, with progress.
      await Promise.all(
        Array.from({ length: Math.min(HERO_PRELOAD, count) }, (_, i) =>
          load(i).then(() => { done++; if (!cancelled) setLoaded(done / HERO_PRELOAD); }),
        ),
      );
      if (cancelled || mine !== set) return;
      setReady(true);
      request();
      // Rest in order, a few at a time, without blocking anything.
      for (let i = HERO_PRELOAD; i < count; i += 4) {
        if (cancelled || mine !== set) return;
        await Promise.all([i, i + 1, i + 2, i + 3].filter((n) => n < count).map(load));
      }
    };

    const setProgress = (p: number) => {
      wanted = Math.round(p * (HERO_FRAMES[set].count - 1));
      request();
      HERO_BEATS.forEach((b, i) => {
        const el = beatRefs.current[i];
        if (!el) return;
        const o = beatOpacity(p, b.from, b.to);
        el.style.opacity = String(o);
        el.style.transform = `translate3d(0, ${(1 - o) * 16}px, 0)`;
      });
      const stage = HERO_BEATS.findIndex((b) => p <= b.to);
      stageRefs.current.forEach((el, i) => el?.setAttribute("data-active", String(i <= stage)));
      if (hintRef.current) hintRef.current.style.opacity = String(Math.max(0, 1 - p / 0.06));
    };

    const proxy = { p: 0 };
    const tween = gsap.to(proxy, {
      p: 1,
      ease: "none",
      onUpdate: () => setProgress(proxy.p),
      scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.5 },
    });

    const onOrient = () => {
      const next = pickSet();
      if (next !== set) { set = next; void loadSet(); }
      resize();
      ScrollTrigger.refresh();
    };

    resize();
    setProgress(0);
    void loadSet();
    const ro = new ResizeObserver(onOrient);
    ro.observe(canvas);

    return () => {
      cancelled = true;
      ro.disconnect();
      cancelAnimationFrame(raf);
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  const scrollToMenu = () => {
    const el = document.getElementById(targetId);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };

  // Reduced motion: a single static poster, normal page height.
  if (reduced) {
    return (
      <section className="relative h-[100svh] min-h-[560px] overflow-hidden bg-cocoa" aria-label="Welcome">
        <Poster />
        <Overlay>
          <h1 className="font-display text-5xl font-semibold text-cream sm:text-7xl">{HERO_BEATS[0].text}</h1>
          <p className="mt-3 font-display text-2xl text-cream/85 sm:text-3xl">{HERO_BEATS[3].text}</p>
          <OrderButton onClick={scrollToMenu} />
        </Overlay>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="relative bg-cocoa [--hero-h:400vh] landscape:[--hero-h:500vh]"
      style={{ height: "var(--hero-h)" }}
      aria-label="Welcome"
      data-scroll-vh={`${HERO_SCROLL_VH.desktop}/${HERO_SCROLL_VH.mobile}`}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {!ready && <Poster />}
        <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`} />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(59_36_24/0.35),transparent_35%,transparent_55%,rgb(59_36_24/0.7))]" />

        {!ready && (
          <div className="absolute inset-x-0 top-0 h-[2px] bg-cream/15" role="progressbar" aria-label="Loading" aria-valuenow={Math.round(loaded * 100)}>
            <div className="h-full origin-left bg-gold transition-transform duration-300" style={{ transform: `scaleX(${loaded})` }} />
          </div>
        )}

        <Overlay>
          <h1 className="sr-only">Bakes and Paradise: made from scratch, baked slowly, finished by hand.</h1>
          <div className="relative grid">
            {HERO_BEATS.map((b, i) => (
              <p
                key={b.text}
                ref={(el) => { beatRefs.current[i] = el; }}
                className="col-start-1 row-start-1 font-display text-5xl font-semibold tracking-tight text-cream will-change-[opacity,transform] sm:text-7xl lg:text-8xl"
                style={{ opacity: i === 0 ? 1 : 0 }}
              >
                {i === 3 ? <>Ready to <span className="font-script text-[1.25em] font-normal text-gold">celebrate.</span></> : b.text}
              </p>
            ))}
          </div>
          <OrderButton onClick={scrollToMenu} />
        </Overlay>

        <div className="absolute top-1/2 right-4 flex -translate-y-1/2 flex-col gap-2 sm:right-8" aria-hidden>
          {HERO_BEATS.map((b, i) => (
            <span
              key={b.text}
              ref={(el) => { stageRefs.current[i] = el; }}
              data-active={i === 0}
              className="block h-8 w-[2px] rounded-full bg-cream/25 transition-colors duration-300 data-[active=true]:bg-gold"
            />
          ))}
        </div>

        <div ref={hintRef} className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-2 text-xs tracking-[0.2em] text-cream/80 uppercase" aria-hidden>
          Scroll
          <span className="h-8 w-px animate-pulse bg-cream/60" />
        </div>
      </div>
    </section>
  );
}

function Poster() {
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet={frameUrl("mobile", 0)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={frameUrl("desktop", 0)} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
    </picture>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-x-0 bottom-0 px-5 pb-24 sm:px-12 sm:pb-28 lg:px-20">{children}</div>;
}

function OrderButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pointer-events-auto mt-8 inline-flex h-12 items-center rounded-full bg-cream px-7 font-medium text-cocoa shadow-[var(--shadow-soft)] transition-[background-color,transform] duration-200 hover:bg-blush active:scale-[0.97]"
    >
      Order now
    </button>
  );
}
