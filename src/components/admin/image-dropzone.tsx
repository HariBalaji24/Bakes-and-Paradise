"use client";

import { useRef, useState } from "react";
import { AnimatePresence, Reorder, motion } from "framer-motion";
import { GripVertical, ImagePlus, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { cn } from "@/lib/utils";

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 4 * 1024 * 1024;

async function uploadOne(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `Couldn't upload ${file.name}`);
  return data.url as string;
}

/**
 * Drop or pick several photos at once; they upload in parallel.
 * Drag thumbnails to reorder; the star makes a photo the cover (first).
 */
export function ImageDropzone({
  value,
  onChange,
  max = 8,
  compact = false,
}: {
  value: string[];
  onChange: (next: string[] | ((prev: string[]) => string[])) => void;
  max?: number;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [pending, setPending] = useState<{ key: string; preview: string }[]>([]);
  const room = max - value.length - pending.length;

  const addFiles = async (files: FileList | File[] | null) => {
    if (!files) return;
    const list = Array.from(files);
    const bad = list.filter((f) => !ACCEPT.includes(f.type) || f.size > MAX_BYTES);
    if (bad.length) toast.error(`${bad.length} file${bad.length > 1 ? "s" : ""} skipped: use JPG, PNG, WebP or AVIF up to 4 MB.`);
    const good = list.filter((f) => !bad.includes(f)).slice(0, Math.max(0, room));
    if (!good.length) return;
    const jobs = good.map((f) => ({ key: Math.random().toString(36).slice(2), preview: URL.createObjectURL(f), file: f }));
    setPending((p) => [...p, ...jobs.map(({ key, preview }) => ({ key, preview }))]);
    await Promise.all(
      jobs.map(async (j) => {
        try {
          const url = await uploadOne(j.file);
          onChange((v) => (v.length < max ? [...v, url] : v));
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Upload failed");
        } finally {
          URL.revokeObjectURL(j.preview);
          setPending((p) => p.filter((x) => x.key !== j.key));
        }
      }),
    );
  };

  const thumb = compact ? "size-20" : "size-28";

  return (
    <div>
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
        className={cn(
          "rounded-2xl border-2 border-dashed p-3 transition-colors",
          over ? "border-gold bg-gold/10" : "border-input",
        )}
      >
        <Reorder.Group as="div" axis="x" values={value} onReorder={onChange} className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {value.map((src, i) => (
            <Reorder.Item
              as="div"
              key={src}
              value={src}
              className={cn("group relative shrink-0 cursor-grab overflow-hidden rounded-2xl bg-blush active:cursor-grabbing", thumb)}
              whileDrag={{ scale: 1.06, zIndex: 10, boxShadow: "0 18px 40px -12px rgb(59 36 24 / 0.45)" }}
            >
              <ProductImage src={src} alt="" sizes="112px" className="pointer-events-none" />
              <GripVertical className="absolute top-1.5 left-1 size-4 text-cream drop-shadow" />
              <button
                type="button"
                onClick={() => onChange((v) => v.filter((x) => x !== src))}
                className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-cream/90 opacity-90 transition-opacity hover:opacity-100"
                aria-label={`Remove photo ${i + 1}`}
              >
                <X className="size-4" />
              </button>
              {i === 0 ? (
                <span className="absolute bottom-1 left-1 rounded-full bg-cocoa px-2 text-[11px] text-cream">Cover</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onChange((v) => [src, ...v.filter((x) => x !== src)])}
                  className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-full bg-cream/90 px-2 text-[11px] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Star className="size-3" /> Make cover
                </button>
              )}
            </Reorder.Item>
          ))}
          <AnimatePresence>
            {pending.map((p) => (
              <motion.div
                key={p.key}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={cn("relative shrink-0 overflow-hidden rounded-2xl bg-cream-deep", thumb)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className="size-full object-cover opacity-50" />
                <Loader2 className="absolute inset-0 m-auto size-6 animate-spin text-cocoa" />
              </motion.div>
            ))}
          </AnimatePresence>
          {room > 0 && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={cn(
                "grid shrink-0 place-items-center rounded-2xl bg-cream-deep/60 text-muted-foreground transition-colors hover:bg-cream-deep hover:text-cocoa",
                value.length + pending.length === 0 ? "h-28 w-full" : thumb,
              )}
            >
              <span className="flex flex-col items-center gap-1 px-2 text-center text-xs">
                <ImagePlus className="size-6" strokeWidth={1.5} />
                {value.length + pending.length === 0 ? "Drop photos here or click to choose" : "Add"}
              </span>
            </button>
          )}
        </Reorder.Group>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(",")}
        multiple={max > 1}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {!compact && (
        <p className="mt-2 text-sm text-muted-foreground">
          Drag to reorder. The first photo is the cover. Up to {max}, 4 MB each; they’re resized automatically.
        </p>
      )}
    </div>
  );
}
