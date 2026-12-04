// Builds the scroll-hero frame sequences from the hero videos.
//   node scripts/extract-frames.mjs            (defaults below)
//   node scripts/extract-frames.mjs --quality 55
// Output: public/frames/{desktop,mobile}/frame_0001.webp ...
// Keep frame counts in sync with src/config/hero.ts.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import ffmpeg from "ffmpeg-static";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

const QUALITY = Number(flag("quality", 62));
const root = path.resolve(import.meta.dirname, "..");

const SETS = [
  // The first ~0.6 s of the 16:9 file is pillarboxed, so start after it.
  { name: "desktop", src: "public/cake-hero-16x9-720p.mp4", start: 0.65, end: 9.62, frames: 130, size: "1280:720" },
  { name: "mobile", src: "public/cake-hero-9x16-720x1280.mp4", start: 0, end: 9.62, frames: 90, size: "720:1280" },
];

for (const s of SETS) {
  const out = path.join(root, "public", "frames", s.name);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const fps = s.frames / (s.end - s.start);
  execFileSync(
    ffmpeg,
    [
      "-hide_banner", "-loglevel", "error", "-y",
      "-ss", String(s.start), "-to", String(s.end),
      "-i", path.join(root, s.src),
      "-vf", `fps=${fps.toFixed(5)},scale=${s.size}:flags=lanczos`,
      "-frames:v", String(s.frames),
      "-c:v", "libwebp", "-quality", String(QUALITY), "-compression_level", "6", "-preset", "photo",
      path.join(out, "frame_%04d.webp"),
    ],
    { stdio: "inherit" },
  );
  const files = readdirSync(out);
  const bytes = files.reduce((n, f) => n + statSync(path.join(out, f)).size, 0);
  console.log(`${s.name}: ${files.length} frames, ${(bytes / 1024 / 1024).toFixed(2)} MB`);
}
