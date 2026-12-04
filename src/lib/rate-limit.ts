import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { ApiError, clientIp } from "@/lib/api";

type Bucket = "checkout" | "login" | "track" | "public" | "upload";

const LIMITS: Record<Bucket, { tokens: number; window: `${number} ${"s" | "m" | "h"}` }> = {
  checkout: { tokens: 10, window: "10 m" },
  login: { tokens: 5, window: "15 m" },
  track: { tokens: 30, window: "10 m" },
  public: { tokens: 120, window: "1 m" },
  upload: { tokens: 10, window: "10 m" },
};

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null;

const limiters = new Map<Bucket, Ratelimit>();

// In-memory fallback for local development when Upstash is not configured.
const memory = new Map<string, { count: number; reset: number }>();
function windowMs(w: string) {
  const [n, unit] = w.split(" ");
  return Number(n) * (unit === "s" ? 1000 : unit === "m" ? 60_000 : 3_600_000);
}

export async function rateLimit(req: Request, bucket: Bucket, extraKey = "") {
  const key = `${bucket}:${clientIp(req)}${extraKey ? `:${extraKey}` : ""}`;
  const cfg = LIMITS[bucket];

  if (redis) {
    let limiter = limiters.get(bucket);
    if (!limiter) {
      limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(cfg.tokens, cfg.window), prefix: "cs-rl" });
      limiters.set(bucket, limiter);
    }
    let success = true;
    try {
      ({ success } = await limiter.limit(key));
    } catch (e) {
      // Fail open: an Upstash outage or bad credentials must not take the shop down.
      console.warn("[rate-limit] Upstash unavailable, allowing request", e instanceof Error ? e.message : e);
    }
    if (!success) throw new ApiError(429, "Too many requests. Please wait a few minutes and try again.", "RATE_LIMITED");
    return;
  }

  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.reset < now) {
    memory.set(key, { count: 1, reset: now + windowMs(cfg.window) });
    return;
  }
  entry.count++;
  if (entry.count > cfg.tokens) throw new ApiError(429, "Too many requests. Please wait a few minutes and try again.", "RATE_LIMITED");
}
