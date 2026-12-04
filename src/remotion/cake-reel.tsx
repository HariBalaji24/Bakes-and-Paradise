import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CSSProperties, ReactNode } from "react";
import type { CakeTheme } from "@/lib/cake-theme";

// Shared by the product page (Remotion Player) and the admin promo studio
// (Player preview + in-browser MP4 render). Inline styles only: the web
// renderer draws a subset of CSS to canvas (backgrounds, borders, radius,
// transforms, opacity, clip-path, shadows, text and inline SVG).

export type ReelFormat = "square" | "story";

export type CakeReelProps = {
  name: string;
  tagline: string;
  price: string;
  cta: string;
  brand: string;
  images: string[];
  theme: CakeTheme;
  /** Short facts shown as chips and in the scrolling strip, e.g. "Eggless", "Birthday Cakes". */
  highlights?: string[];
};

export const REEL_FPS = 30;
export const REEL_SIZE: Record<ReelFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

const INTRO = 24;
const PER_IMAGE = 75;
const OUTRO = 96;

export function reelDuration(imageCount: number) {
  return INTRO + Math.max(1, Math.min(imageCount, 5)) * PER_IMAGE + OUTRO;
}

const DISPLAY = "var(--font-fraunces), Georgia, serif";
const SANS = "var(--font-dm-sans), system-ui, sans-serif";
const COCOA = "#3b2418";
const COCOA_SOFT = "#6b4f40";
const CREAM = "#fbf5ec";
const BLUSH = "#f3d9d4";
const GOLD = "#c9a24b";
const GOLD_SOFT = "#e6cf96";

const expo = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, from: number, to: number) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing: expo });

/* ------------------------------------------------------------------ */
/* Layout per format                                                   */
/* ------------------------------------------------------------------ */

function layout(width: number, height: number) {
  const story = height > width;
  const topBand = story ? 170 : 96;
  const shellH = story ? 40 : 28;
  const shellW = story ? 64 : 46;
  const bottomBand = story ? 130 : 84;
  const cardW = width * (story ? 0.8 : 0.6);
  const cardH = story ? 900 : 470;
  const cardTop = story ? 262 : 152;
  const cardLeft = (width - cardW) / 2;
  const textTop = cardTop + cardH + (story ? 36 : 18);
  const textBottom = height - bottomBand - shellH - (story ? 20 : 10);
  return { story, topBand, shellH, shellW, bottomBand, cardW, cardH, cardTop, cardLeft, textTop, textBottom };
}

/* ------------------------------------------------------------------ */
/* Main composition                                                    */
/* ------------------------------------------------------------------ */

export function CakeReel({ name, tagline, price, cta, brand, images, theme, highlights }: CakeReelProps) {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const L = layout(width, height);
  const { story } = L;
  const list = (images.length ? images : ["/images/birthday-cakes.svg"]).slice(0, 5);
  const slidesEnd = INTRO + list.length * PER_IMAGE;
  const facts = (highlights?.filter(Boolean).length ? highlights.filter(Boolean) : ["Baked to order"]).slice(0, 3);

  // Card
  const cardIn = spring({ frame: frame - 4, fps, config: { damping: 15, mass: 0.9 } });
  const cardOut = interpolate(frame, [slidesEnd - 8, slidesEnd + 8], [1, 0], clamp);
  const sway = Math.sin(frame / 38) * 0.8;

  // Text block
  const titleSize = story ? (name.length > 22 ? 84 : 104) : name.length > 22 ? 50 : 62;
  const priceIn = spring({ frame: frame - 58, fps, config: { damping: 9, stiffness: 120 } });
  const pricePulse = 1 + Math.max(0, Math.sin((frame - 90) / 9)) * 0.035 * (frame > 90 ? 1 : 0);
  const tagIn = spring({ frame: frame - 34, fps, config: { damping: 18 } });

  return (
    <AbsoluteFill style={{ backgroundImage: `linear-gradient(165deg, ${theme.surface} 0%, ${theme.chip} 52%, ${theme.from} 100%)`, fontFamily: SANS, overflow: "hidden" }}>
      <PipedTexture color={theme.to} />
      <Sprinkles theme={theme} />

      {/* Top band: brand, with shells hanging below */}
      <TopBand brand={brand} L={L} />

      {/* Photo card */}
      <div
        style={{
          position: "absolute",
          left: L.cardLeft,
          top: L.cardTop + (1 - cardIn) * 160,
          width: L.cardW,
          height: L.cardH,
          borderRadius: story ? 64 : 44,
          border: `${story ? 14 : 10}px solid ${CREAM}`,
          overflow: "hidden",
          backgroundImage: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
          boxShadow: `0 ${story ? 40 : 26}px ${story ? 70 : 50}px -24px rgba(59,36,24,0.45)`,
          opacity: Math.min(1, cardIn * 1.5) * cardOut,
          transform: `scale(${(0.86 + cardIn * 0.14) * (0.92 + cardOut * 0.08)}) rotate(${(1 - cardIn) * -7 + sway}deg)`,
        }}
      >
        {list.map((src, i) => {
          const start = i === 0 ? 0 : INTRO + i * PER_IMAGE - 10;
          const local = frame - start;
          if (local < 0 || frame > INTRO + (i + 1) * PER_IMAGE + 12) return null;
          const wipe = i === 0 ? 1 : ramp(local, 0, 22);
          const zoom = interpolate(local, [0, PER_IMAGE + 30], [1.16, 1.02], clamp);
          const drift = interpolate(local, [0, PER_IMAGE + 30], [i % 2 ? -36 : 36, 0], clamp);
          return (
            <div key={src + i} style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>
              <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom}) translateX(${drift}px)` }} />
            </div>
          );
        })}

        {/* Story-style progress bars */}
        <div style={{ position: "absolute", top: story ? 26 : 18, left: story ? 30 : 22, right: story ? 30 : 22, display: "flex", gap: story ? 10 : 8 }}>
          {list.map((_, i) => {
            const p = interpolate(frame, [INTRO + i * PER_IMAGE - (i === 0 ? INTRO : 0), INTRO + (i + 1) * PER_IMAGE], [0, 1], clamp);
            return (
              <div key={i} style={{ flex: 1, height: story ? 7 : 5, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.45)", overflow: "hidden" }}>
                <div style={{ width: `${p * 100}%`, height: "100%", borderRadius: 99, backgroundColor: "#ffffff" }} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Rotating scalloped badge on the card's corner */}
      <Badge L={L} theme={theme} show={Math.min(cardIn, cardOut)} delay={26} />

      {/* Title, tagline, chips, price: always centred */}
      <div
        style={{
          position: "absolute",
          left: 0,
          width,
          top: L.textTop,
          height: L.textBottom - L.textTop,
          padding: `0 ${story ? 70 : 60}px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          opacity: cardOut,
        }}
      >
        <Words
          text={name}
          start={20}
          step={4}
          style={{ fontFamily: DISPLAY, fontSize: titleSize, lineHeight: 1.02, fontWeight: 700, letterSpacing: "-0.02em", color: COCOA }}
        />
        {tagline && (
          <div
            style={{
              marginTop: story ? 18 : 8,
              fontSize: story ? 38 : 24,
              lineHeight: 1.3,
              color: COCOA_SOFT,
              opacity: tagIn,
              transform: `translateY(${(1 - tagIn) * 26}px)`,
            }}
          >
            {tagline}
          </div>
        )}
        <div style={{ marginTop: story ? 30 : 14, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: story ? 14 : 10 }}>
          {facts.map((f, i) => {
            const s = spring({ frame: frame - 42 - i * 6, fps, config: { damping: 12, stiffness: 160 } });
            return (
              <div
                key={f + i}
                style={{
                  padding: story ? "12px 26px" : "7px 16px",
                  borderRadius: 999,
                  backgroundColor: "rgba(251,245,236,0.9)",
                  border: `2px solid ${theme.accent}`,
                  color: COCOA,
                  fontSize: story ? 30 : 19,
                  fontWeight: 600,
                  transform: `scale(${s})`,
                  opacity: Math.min(1, s * 1.4),
                }}
              >
                {f}
              </div>
            );
          })}
          {!story && <PricePill price={price} theme={theme} story={false} s={priceIn} pulse={pricePulse} />}
        </div>
        {story && (
          <div style={{ marginTop: 34 }}>
            <PricePill price={price} theme={theme} story s={priceIn} pulse={pricePulse} />
          </div>
        )}
      </div>

      {/* Bottom band: cocoa, shells above, scrolling strip */}
      <BottomBand L={L} items={[...facts, name]} />

      {/* Outro */}
      <Sequence from={slidesEnd} layout="none">
        <Outro {...{ cta, brand, theme, name, story, image: list[0], L, durationInFrames: durationInFrames - slidesEnd }} />
      </Sequence>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** Words rise in one after another; wraps and stays centred. */
function Words({ text, start, step, style }: { text: string; start: number; step: number; style: CSSProperties }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ ...style, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.24em" }}>
      {text.split(/\s+/).map((w, i) => {
        const s = spring({ frame: frame - start - i * step, fps, config: { damping: 15, stiffness: 140 } });
        return (
          <span key={w + i} style={{ display: "inline-block", opacity: Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * 60}px) rotate(${(1 - s) * 4}deg)` }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}

function PricePill({ price, theme, story, s, pulse }: { price: string; theme: CakeTheme; story: boolean; s: number; pulse: number }) {
  if (!price) return null;
  return (
    <div
      style={{
        display: "inline-block",
        padding: story ? "20px 46px" : "9px 24px",
        borderRadius: 999,
        backgroundImage: `linear-gradient(90deg, ${theme.accent}, ${theme.accentTo})`,
        color: theme.accentInk,
        fontSize: story ? 50 : 26,
        fontWeight: 700,
        boxShadow: `0 ${story ? 18 : 10}px ${story ? 34 : 20}px -12px ${theme.accentTo}`,
        transform: `scale(${s * pulse}) rotate(${(1 - s) * -10}deg)`,
      }}
    >
      {price}
    </div>
  );
}

/** Faint rows of piped waves drifting sideways: the "piping sheet". */
function PipedTexture({ color }: { color: string }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const gap = height > width ? 120 : 96;
  const period = 60;
  const reps = Math.ceil((width + period * 3) / (period / 2));
  const wave = `q ${period / 4} -12 ${period / 2} 0 ` + `t ${period / 2} 0 `.repeat(reps);
  const rows = Math.ceil(height / gap) + 1;
  const shift = (frame * 1.1) % period;
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: 0.28 }}>
      {Array.from({ length: rows }, (_, r) => (
        <path
          key={r}
          d={`M ${-period * 2 + (r % 2 ? shift : -shift)} ${r * gap + 40} ${wave}`}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** Sprinkles falling and tumbling, in the flavour's colours. Deterministic per frame. */
function Sprinkles({ theme }: { theme: CakeTheme }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const story = height > width;
  const colors = [theme.accent, theme.accentTo, GOLD, BLUSH, CREAM, COCOA_SOFT, theme.text, GOLD_SOFT];
  const n = story ? 38 : 28;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = random(`sx${i}`) * width;
        const speed = (0.9 + random(`sv${i}`) * 2.2) * (height / 1080);
        const y = ((random(`sy${i}`) * (height + 80) + frame * speed) % (height + 80)) - 40;
        const rot = random(`sr${i}`) * 360 + frame * (random(`sw${i}`) * 4 - 2);
        const central = x > width * 0.15 && x < width * 0.85;
        const w = story ? 11 : 8;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: w,
              height: w * 3,
              borderRadius: w,
              backgroundColor: colors[i % colors.length],
              opacity: central ? 0.4 : 0.9,
              transform: `rotate(${rot}deg)`,
            }}
          />
        );
      })}
    </>
  );
}

/** A row of piped shells. Filled area sits on the baseline; ridges add the piped texture. */
function shellPaths(w: number, h: number, count: number) {
  let fill = `M 0 ${h}`;
  let ridges = "";
  for (let i = 0; i < count; i++) {
    const x = i * w;
    fill += ` C ${x + w * 0.04} ${h * 0.2}, ${x + w * 0.46} ${-h * 0.12}, ${x + w * 0.74} ${h * 0.3} C ${x + w * 0.88} ${h * 0.5}, ${x + w * 0.92} ${h * 0.82}, ${x + w} ${h}`;
    ridges += ` M ${x + w * 0.2} ${h * 0.92} C ${x + w * 0.28} ${h * 0.4}, ${x + w * 0.52} ${h * 0.22}, ${x + w * 0.68} ${h * 0.5}`;
  }
  fill += ` L ${count * w} ${h + 2} L 0 ${h + 2} Z`;
  return { fill, ridges };
}

function ShellEdge({ top, color, ridge, flip, progress, L }: { top: number; color: string; ridge: string; flip?: boolean; progress: number; L: ReturnType<typeof layout> }) {
  const { width } = useVideoConfig();
  const count = Math.ceil(width / L.shellW) + 1;
  const { fill, ridges } = shellPaths(L.shellW, L.shellH, count);
  return (
    <div style={{ position: "absolute", left: 0, top, width, height: L.shellH + 2, clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`, transform: flip ? "scaleY(-1)" : undefined }}>
      <svg width={width} height={L.shellH + 2} style={{ display: "block" }}>
        <path d={fill} fill={color} />
        <path d={ridges} fill="none" stroke={ridge} strokeWidth={L.story ? 3 : 2} strokeLinecap="round" />
      </svg>
    </div>
  );
}

function TopBand({ brand, L }: { brand: string; L: ReturnType<typeof layout> }) {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const drop = spring({ frame, fps, config: { damping: 18 } });
  const brandIn = spring({ frame: frame - 8, fps, config: { damping: 16 } });
  const line = ramp(frame, 14, 44);
  const lineW = L.story ? 260 : 170;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width, transform: `translateY(${(1 - drop) * -L.topBand}px)` }}>
      <div style={{ height: L.topBand, backgroundColor: CREAM, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingTop: L.story ? 20 : 6 }}>
        <div
          style={{
            fontFamily: DISPLAY,
            fontSize: L.story ? 52 : 34,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: COCOA,
            textAlign: "center",
            opacity: brandIn,
            transform: `translateY(${(1 - brandIn) * 20}px)`,
          }}
        >
          {brand}
        </div>
        <svg width={lineW} height={L.story ? 18 : 12} viewBox="0 0 260 18" style={{ marginTop: L.story ? 8 : 4 }}>
          <path
            d="M 4 9 q 8 -8 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0"
            fill="none"
            stroke={GOLD}
            strokeWidth={3.5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - line}
          />
        </svg>
      </div>
      <ShellEdge top={L.topBand - 1} color={CREAM} ridge={GOLD_SOFT} flip progress={ramp(frame, 4, 40)} L={L} />
    </div>
  );
}

function BottomBand({ L, items }: { L: ReturnType<typeof layout>; items: string[] }) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const rise = spring({ frame: frame - 2, fps, config: { damping: 18 } });
  const row = Array.from({ length: 8 }, () => items).flat();
  const fontSize = L.story ? 34 : 22;
  return (
    <div style={{ position: "absolute", left: 0, top: height - L.bottomBand - L.shellH, width, transform: `translateY(${(1 - rise) * (L.bottomBand + L.shellH)}px)` }}>
      <ShellEdge top={0} color={COCOA} ridge={COCOA_SOFT} progress={ramp(frame, 8, 44)} L={L} />
      <div style={{ position: "absolute", top: L.shellH, left: 0, width, height: L.bottomBand, backgroundColor: COCOA, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            top: 0,
            height: L.bottomBand,
            left: 0,
            display: "flex",
            alignItems: "center",
            whiteSpace: "nowrap",
            transform: `translateX(${-frame * (L.story ? 2.6 : 1.8)}px)`,
          }}
        >
          {row.map((t, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center" }}>
              <span style={{ fontFamily: DISPLAY, fontSize, fontWeight: 600, color: CREAM, padding: `0 ${L.story ? 28 : 18}px` }}>{t}</span>
              <span style={{ width: L.story ? 14 : 10, height: L.story ? 14 : 10, borderRadius: 99, backgroundColor: GOLD }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Scalloped circle outline, used for the badge and the outro frame. */
function scallopPath(r: number, bumps: number, depth: number) {
  const pts: string[] = [];
  const steps = bumps * 12;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r * (1 - depth + depth * Math.abs(Math.cos((a * bumps) / 2)));
    pts.push(`${(r + rr * Math.cos(a)).toFixed(1)} ${(r + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

function Badge({ L, theme, show, delay }: { L: ReturnType<typeof layout>; theme: CakeTheme; show: number; delay: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - delay, fps, config: { damping: 10, stiffness: 140 } });
  const d = L.story ? 230 : 140;
  const r = d / 2;
  const id = "badge-grad";
  return (
    <div
      style={{
        position: "absolute",
        left: L.cardLeft + L.cardW - d * 0.62,
        top: L.cardTop - d * 0.38,
        width: d,
        height: d,
        transform: `scale(${pop * show}) rotate(${(1 - pop) * -40}deg)`,
      }}
    >
      <svg width={d} height={d} style={{ position: "absolute", inset: 0, transform: `rotate(${frame * 0.7}deg)` }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={theme.accent} />
            <stop offset="1" stopColor={theme.accentTo} />
          </linearGradient>
        </defs>
        <path d={scallopPath(r, 18, 0.08)} fill={`url(#${id})`} />
        <circle cx={r} cy={r} r={r * 0.74} fill="none" stroke={theme.accentInk} strokeOpacity={0.55} strokeWidth={L.story ? 3 : 2} strokeDasharray={L.story ? "2 10" : "2 7"} strokeLinecap="round" />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          color: theme.accentInk,
          fontFamily: DISPLAY,
          fontWeight: 700,
          lineHeight: 1,
          fontSize: L.story ? 40 : 25,
        }}
      >
        <span>Baked</span>
        <span style={{ fontFamily: SANS, fontSize: L.story ? 24 : 15, fontWeight: 600, marginTop: L.story ? 8 : 5 }}>to order</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Outro                                                               */
/* ------------------------------------------------------------------ */

function Outro({ cta, brand, theme, name, story, image, L }: { cta: string; brand: string; theme: CakeTheme; name: string; story: boolean; image: string; L: ReturnType<typeof layout>; durationInFrames: number }) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const rise = ramp(frame, 0, 22);
  const pop = spring({ frame: frame - 12, fps, config: { damping: 11 } });
  const tagIn = spring({ frame: frame - 40, fps, config: { damping: 12 } });
  const line = ramp(frame, 34, 64);
  const size = (story ? 0.56 : 0.38) * width;
  const frameD = size * 1.22;
  const cx = width / 2;
  const cy = story ? height * 0.41 : height * 0.37;

  return (
    <AbsoluteFill>
      {/* Cocoa sheet rising, shells leading */}
      <div style={{ position: "absolute", left: 0, top: (1 - rise) * (height + L.shellH), width, height: height + L.shellH }}>
        <ShellEdge top={0} color={COCOA} ridge={COCOA_SOFT} progress={1} L={L} />
        <div style={{ position: "absolute", top: L.shellH, left: 0, width, height, backgroundColor: COCOA }} />
      </div>

      {/* Sprinkle burst behind the photo */}
      {Array.from({ length: 26 }, (_, i) => {
        const s = spring({ frame: frame - 14, fps, config: { damping: 20, mass: 1.2 } });
        const a = (i / 26) * Math.PI * 2 + random(`ba${i}`) * 0.3;
        const dist = (frameD * 0.55 + random(`bd${i}`) * (story ? 300 : 200)) * s;
        const colors = [theme.accent, GOLD, BLUSH, CREAM, theme.accentTo, GOLD_SOFT];
        const w = story ? 12 : 9;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx + Math.cos(a) * dist - w / 2,
              top: cy + Math.sin(a) * dist - w * 1.5,
              width: w,
              height: w * 3,
              borderRadius: w,
              backgroundColor: colors[i % colors.length],
              opacity: s * interpolate(frame, [60, OUTRO], [1, 0.5], clamp),
              transform: `rotate(${(a * 180) / Math.PI + 90 + frame * 2}deg)`,
            }}
          />
        );
      })}

      {/* Rotating scalloped frame + photo */}
      <div style={{ position: "absolute", left: cx - frameD / 2, top: cy - frameD / 2, width: frameD, height: frameD, transform: `scale(${pop})` }}>
        <svg width={frameD} height={frameD} style={{ position: "absolute", inset: 0, transform: `rotate(${frame * -0.8}deg)` }}>
          <defs>
            <linearGradient id="outro-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={theme.accent} />
              <stop offset="1" stopColor={theme.accentTo} />
            </linearGradient>
          </defs>
          <path d={scallopPath(frameD / 2, 22, 0.06)} fill="url(#outro-grad)" />
        </svg>
        <div
          style={{
            position: "absolute",
            left: (frameD - size) / 2,
            top: (frameD - size) / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            overflow: "hidden",
            border: `${story ? 12 : 8}px solid ${CREAM}`,
          }}
        >
          <Img src={image} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.15 - pop * 0.1})` }} />
        </div>
      </div>

      {/* CTA, centred */}
      <div
        style={{
          position: "absolute",
          left: 0,
          width,
          top: cy + frameD / 2 + (story ? 70 : 34),
          padding: `0 ${story ? 70 : 60}px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <Words text={cta} start={30} step={4} style={{ fontFamily: DISPLAY, fontSize: story ? 92 : 56, lineHeight: 1.05, fontWeight: 700, letterSpacing: "-0.02em", color: CREAM }} />
        <svg width={story ? 300 : 200} height={story ? 18 : 12} viewBox="0 0 260 18" style={{ marginTop: story ? 22 : 12 }}>
          <path
            d="M 4 9 q 8 -8 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0"
            fill="none"
            stroke={GOLD}
            strokeWidth={3.5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - line}
          />
        </svg>
        <Pill story={story} s={tagIn} theme={theme}>
          {name} · {brand}
        </Pill>
      </div>
    </AbsoluteFill>
  );
}

function Pill({ story, s, theme, children }: { story: boolean; s: number; theme: CakeTheme; children: ReactNode }) {
  return (
    <div
      style={{
        marginTop: story ? 30 : 16,
        padding: story ? "20px 48px" : "12px 30px",
        borderRadius: 999,
        backgroundImage: `linear-gradient(90deg, ${theme.accent}, ${theme.accentTo})`,
        color: theme.accentInk,
        fontSize: story ? 38 : 26,
        fontWeight: 700,
        opacity: Math.min(1, s * 1.4),
        transform: `translateY(${(1 - s) * 30}px) scale(${0.9 + s * 0.1})`,
      }}
    >
      {children}
    </div>
  );
}
