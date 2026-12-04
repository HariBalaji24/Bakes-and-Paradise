"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Player } from "@remotion/player";
import { motion } from "framer-motion";
import { Check, Clapperboard, Download, ImagePlus, Loader2, RectangleHorizontal, Smartphone, Square, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/form-field";
import { ProductImage } from "@/components/product-image";
import { EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { CakeReel, REEL_FPS, REEL_SIZE, reelDuration, type CakeReelProps, type ReelFormat } from "@/remotion/cake-reel";
import { cakeTheme } from "@/lib/cake-theme";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

const MAX_PHOTOS = 5;
const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 20 * 1024 * 1024;

/** Shrinks a photo to at most 1600px on its long side so the video renders quickly. Stays on this computer. */
async function toLocalPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error(`Couldn't read ${file.name}`);
  return URL.createObjectURL(blob);
}

/** First sentence of a description, if it is short enough for the video. */
function firstSentence(text: string | null) {
  const first = text?.split(/(?<=[.!?])\s/)[0]?.trim();
  return first && first.length <= 70 ? first.replace(/\.$/, "") : null;
}

type P = { id: string; name: string; slug: string; subcategory: string | null; description: string | null; basePrice: number; images: string[]; isEggless: boolean; category: { name: string } };

/** Turns a product into a short promo video for Instagram / WhatsApp, rendered in the browser. */
export function PromoStudio() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => api<{ products: P[] }>("/api/admin/products"),
  });
  const products = useMemo(() => (data?.products ?? []).filter((p) => p.images.length > 0), [data]);

  const [productId, setProductId] = useState("");
  const product = products.find((p) => p.id === productId) ?? products[0];
  const [format, setFormat] = useState<ReelFormat>("story");
  const [tagline, setTagline] = useState("");
  const [price, setPrice] = useState("");
  const [cta, setCta] = useState("Order yours today");
  const [highlights, setHighlights] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploads, setUploads] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Free the in-memory photos when leaving the page
  const uploadsRef = useRef<string[]>([]);
  useEffect(() => {
    uploadsRef.current = uploads;
  }, [uploads]);
  useEffect(() => () => uploadsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const bad = list.filter((f) => !ACCEPT.includes(f.type) || f.size > MAX_BYTES);
    if (bad.length) toast.error(`${bad.length} file${bad.length > 1 ? "s" : ""} skipped: use JPG, PNG, WebP or AVIF up to 20 MB.`);
    const room = MAX_PHOTOS - uploads.length;
    const good = list.filter((f) => !bad.includes(f));
    if (good.length > room) toast(`You can add ${MAX_PHOTOS} of your own photos; ${good.length - room} left out.`);
    const urls = (await Promise.allSettled(good.slice(0, Math.max(0, room)).map(toLocalPhoto)))
      .flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (!urls.length) return;
    setUploads((u) => [...u, ...urls].slice(0, MAX_PHOTOS));
    if (picked.length + urls.length > MAX_PHOTOS) toast(`The video holds ${MAX_PHOTOS} photos. Untick one to use another.`);
    setPicked((p) => [...p, ...urls].slice(0, MAX_PHOTOS));
  };

  const removeUpload = (url: string) => {
    setUploads((u) => u.filter((x) => x !== url));
    setPicked((p) => p.filter((x) => x !== url));
    URL.revokeObjectURL(url);
  };

  const togglePick = (src: string) =>
    setPicked((p) => (p.includes(src) ? p.filter((x) => x !== src) : p.length < MAX_PHOTOS ? [...p, src] : p));

  // Reset copy when switching product (state adjusted during render, no effect needed)
  const [forId, setForId] = useState<string | null>(null);
  if (product && product.id !== forId) {
    setForId(product.id);
    setTagline(firstSentence(product.description) ?? product.subcategory ?? "");
    setHighlights([product.category.name, product.isEggless ? "Eggless" : null].filter(Boolean).join(", "));
    setPrice(`From ${formatINR(product.basePrice)}`);
    setPicked(product.images.slice(0, 4));
  }

  const inputProps: CakeReelProps | null = useMemo(
    () =>
      product
        ? {
            name: product.name,
            tagline,
            price,
            cta,
            brand: site.name,
            images: picked.length ? picked : product.images.slice(0, 1),
            theme: cakeTheme(product.name),
            highlights: highlights.split(",").map((h) => h.trim()).filter(Boolean).slice(0, 3),
          }
        : null,
    [product, tagline, price, cta, picked, highlights],
  );

  const size = REEL_SIZE[format];
  const duration = reelDuration(inputProps?.images.length ?? 1);

  const render = async () => {
    if (!inputProps || !product) return;
    setProgress(0);
    try {
      const { renderMediaOnWeb, canRenderMediaOnWeb } = await import("@remotion/web-renderer");
      const check = await canRenderMediaOnWeb({ width: size.width, height: size.height, container: "mp4" });
      if (!check.canRender) throw new Error("This browser can’t export video. Try the latest Chrome or Edge on a computer.");
      const { getBlob } = await renderMediaOnWeb({
        composition: { id: "cake-reel", component: CakeReel, durationInFrames: duration, fps: REEL_FPS, width: size.width, height: size.height, defaultProps: inputProps },
        inputProps,
        onProgress: ({ progress: p }) => setProgress(p),
      });
      const blob = await getBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${product.slug}-${format}.mp4`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success("Video downloaded");
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Couldn't render the video");
    } finally {
      setProgress(null);
    }
  };

  if (isError) return <EmptyState title="Couldn’t load products" />;
  if (isPending) return <div className="mx-auto h-[70vh] max-w-6xl animate-pulse rounded-2xl bg-card" />;
  if (!product || !inputProps) return <EmptyState title="Add a product with photos first" body="Promo videos are made from product photos." />;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Promo studio" />
      <p className="-mt-4 mb-8 max-w-[62ch] text-muted-foreground">
        Turn any cake into a short, animated video for Instagram Reels, Stories or WhatsApp Status. Edit the words, pick the photos, then export an MP4 straight from your browser.
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product" name="product" className="sm:col-span-2">
                <Select value={product.id} onValueChange={(v) => setProductId(v as string)}>
                  <SelectTrigger className="w-full">
                    <SelectValue>{product.name}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Tagline" name="tagline" className="sm:col-span-2">
                <Input value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={70} />
              </Field>
              <Field label="Price tag" name="price">
                <Input value={price} onChange={(e) => setPrice(e.target.value)} maxLength={24} />
              </Field>
              <Field label="Closing line" name="cta">
                <Input value={cta} onChange={(e) => setCta(e.target.value)} maxLength={40} />
              </Field>
              <Field label="Highlights" name="highlights" hint="Up to 3, separated by commas. Shown as chips and in the scrolling strip." className="sm:col-span-2">
                <Input value={highlights} onChange={(e) => setHighlights(e.target.value)} maxLength={80} placeholder="Birthday Cakes, Eggless, Serves 8" />
              </Field>
            </div>
          </Panel>

          <Panel>
            <p className="font-display text-lg font-semibold">Format</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(
                [
                  ["story", "Story / Reel", "1080 × 1920", Smartphone],
                  ["square", "Square post", "1080 × 1080", Square],
                ] as const
              ).map(([f, label, dims, Icon]) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors",
                    format === f ? "border-cocoa bg-cocoa/5" : "border-border hover:border-cocoa/40",
                  )}
                >
                  <Icon className="size-5" />
                  <span>
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="tabular block text-xs text-muted-foreground">{dims}</span>
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-6 font-display text-lg font-semibold">Photos</p>
            <p className="text-sm text-muted-foreground">
              Up to {MAX_PHOTOS} in the video, shown in the order you tick them. Add up to {MAX_PHOTOS} of your own too: close-ups, slices, the box. They stay on this computer.
            </p>
            <div
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                if (!e.dataTransfer.files.length) return;
                e.preventDefault();
                setOver(false);
                addFiles(e.dataTransfer.files);
              }}
              className={cn("mt-3 flex flex-wrap gap-3 rounded-2xl border-2 border-dashed p-3 transition-colors", over ? "border-gold bg-gold/10" : "border-transparent")}
            >
              {product.images.map((src) => (
                <PhotoTick key={src} src={src} n={picked.indexOf(src)} onToggle={() => togglePick(src)}>
                  <ProductImage src={src} alt="" sizes="80px" />
                </PhotoTick>
              ))}
              {uploads.map((src, i) => (
                <PhotoTick key={src} src={src} n={picked.indexOf(src)} onToggle={() => togglePick(src)} onRemove={() => removeUpload(src)} label={`Your photo ${i + 1}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img src={src} alt="" className="size-full object-cover" />
                </PhotoTick>
              ))}
              {uploads.length < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="grid size-20 place-items-center rounded-2xl border-2 border-dashed border-input bg-cream-deep/60 text-muted-foreground transition-colors hover:border-cocoa/40 hover:text-cocoa"
                >
                  <span className="flex flex-col items-center gap-0.5 text-[11px] leading-tight">
                    <ImagePlus className="size-5" strokeWidth={1.5} />
                    Upload
                    <span className="tabular">{uploads.length}/{MAX_PHOTOS}</span>
                  </span>
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT.join(",")}
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </Panel>
        </div>

        <div className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-[2rem] border border-border bg-card p-4">
            <div className={cn("mx-auto overflow-hidden rounded-3xl bg-cream-deep", format === "story" ? "aspect-[9/16] max-w-[340px]" : "aspect-square max-w-[480px]")}>
              <Player
                key={format}
                component={CakeReel}
                inputProps={inputProps}
                durationInFrames={duration}
                fps={REEL_FPS}
                compositionWidth={size.width}
                compositionHeight={size.height}
                controls
                loop
                autoPlay
                acknowledgeRemotionLicense
                style={{ width: "100%", height: "100%" }}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="tabular flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clapperboard className="size-4" /> {(duration / REEL_FPS).toFixed(1)} s · MP4
              </p>
              <Button onClick={render} disabled={progress !== null} size="lg">
                {progress !== null ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                {progress !== null ? `Rendering ${Math.round(progress * 100)}%` : "Export video"}
              </Button>
            </div>
            {progress !== null && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream-deep">
                <motion.div className="h-full rounded-full bg-cocoa" animate={{ width: `${Math.max(3, progress * 100)}%` }} transition={{ ease: "linear" }} />
              </div>
            )}
            <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">
              <li className="flex gap-1.5"><Check className="size-3.5" /> Renders on this computer. Nothing is uploaded.</li>
              <li className="flex gap-1.5"><RectangleHorizontal className="size-3.5" /> Keep the tab open while it exports.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function PhotoTick({ n, onToggle, onRemove, label, children }: { src: string; n: number; onToggle: () => void; onRemove?: () => void; label?: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={n >= 0}
        aria-label={label}
        className={cn("relative block size-20 overflow-hidden rounded-2xl border-2 transition", n >= 0 ? "border-cocoa" : "border-transparent opacity-60 hover:opacity-100")}
      >
        {children}
        {n >= 0 && <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-cocoa text-xs font-semibold text-cream">{n + 1}</span>}
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label ?? "photo"}`}
          className="absolute -top-2 -left-2 grid size-6 place-items-center rounded-full border border-border bg-card text-cocoa shadow-sm transition-colors hover:bg-destructive hover:text-white"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
