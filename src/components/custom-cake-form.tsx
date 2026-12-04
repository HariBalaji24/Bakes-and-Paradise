"use client";

import { useId, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/form-field";
import { WhatsAppIcon } from "@/components/site/icons";
import { ClientApiError } from "@/lib/fetcher";
import { whatsappLink } from "@/config/site";
import { earliestDeliveryDate } from "@/lib/pricing";
import { formatINR } from "@/lib/money";
import { customRequestSchema, fieldErrors } from "@/lib/validators";
import { cn } from "@/lib/utils";

const MAX_FILES = 3;
const MAX_BYTES = 4 * 1024 * 1024;
const LEAD_HOURS = 48;

const OCCASIONS = ["Birthday", "Anniversary", "Baby shower", "Wedding", "Engagement", "Graduation", "Office party", "Other"];
const SIZES = [
  { kg: 0.5, serves: "4–6" },
  { kg: 1, serves: "8–10" },
  { kg: 1.5, serves: "12–15" },
  { kg: 2, serves: "16–20" },
  { kg: 3, serves: "25–30" },
  { kg: 4, serves: "35–40" },
];

export type CustomCakeGuide = {
  priceFrom: number; // paise, cheapest 0.5 kg menu cake
  sizes: { kg: number; multiplier: number }[];
  flavours: string[];
  popular: string[];
  addOns: { label: string; price: number; from?: boolean }[];
  eggless: number | null;
};

type Summary = { name: string; date: string; occasion: string; flavour: string; size: string };

export function CustomCakeForm({ guide }: { guide: CustomCakeGuide | null }) {
  const [minDate] = useState(() => earliestDeliveryDate(LEAD_HOURS));
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [occasion, setOccasion] = useState("");
  const [otherOccasion, setOtherOccasion] = useState("");
  const [flavour, setFlavour] = useState("");
  const [size, setSize] = useState<number | null>(null);
  const [eggless, setEggless] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Summary | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const flavourList = useId();

  // "Menu cakes this size start at …", only for sizes the menu actually sells.
  const sizeFrom = (() => {
    if (!guide || size === null) return null;
    const m = guide.sizes.find((s) => s.kg === size)?.multiplier;
    return m ? Math.round((guide.priceFrom * m) / 1000) * 1000 : null; // paise, rounded to ₹10
  })();

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_FILES) {
        toast.error(`You can attach up to ${MAX_FILES} photos`);
        break;
      }
      if (!f.type.startsWith("image/")) {
        toast.error(`${f.name} isn't an image`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        toast.error(`${f.name} is over 4 MB`);
        continue;
      }
      next.push({ file: f, url: URL.createObjectURL(f) });
    }
    setFiles(next);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    form.delete("images");
    form.set("isEggless", String(eggless));
    form.set("occasion", occasion === "Other" ? otherOccasion.trim() : occasion);
    form.set("weightKg", size === null ? "" : String(size));

    // "Text on the cake" travels inside the description, so the stored request keeps one shape.
    const cakeText = String(form.get("cakeText") ?? "").trim();
    form.delete("cakeText");
    const desc = String(form.get("description") ?? "").trim();
    form.set("description", cakeText ? `${desc}\n\nText on the cake: “${cakeText}”` : desc);

    // Same rules as the server, so mistakes are caught without a round trip.
    const check = customRequestSchema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
    const found = check.success ? {} : fieldErrors(check.error);
    if (check.success && check.data.requiredDate < minDate) found.requiredDate = "Custom designs need 2–3 days. Choose a later date.";
    if (Object.keys(found).length) {
      setErrors(found);
      formEl.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }

    files.forEach((f) => form.append("images", f.file));
    setSending(true);
    setErrors({});
    try {
      const res = await fetch("/api/custom-requests", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new ClientApiError(data?.error?.message ?? "Couldn't send your request", res.status, data?.error?.code, data?.error?.details);
      setDone({
        name: String(form.get("name")).split(" ")[0],
        date: new Date(`${form.get("requiredDate")}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
        occasion: String(form.get("occasion") || "Custom cake"),
        flavour: String(form.get("flavour") || ""),
        size: size ? `${size} kg` : "",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(err.details);
      toast.error(err instanceof Error ? err.message : "Couldn't send your request");
    } finally {
      setSending(false);
    }
  };

  if (done) {
    const line = [done.occasion, done.flavour, done.size].filter(Boolean).join(", ");
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="self-start rounded-3xl bg-card p-8 shadow-[var(--shadow-soft)] sm:p-10"
        role="status"
      >
        <span className="grid size-14 place-items-center rounded-full bg-blush text-cocoa">
          <Check className="size-7" strokeWidth={2.2} aria-hidden />
        </span>
        <p className="mt-6 font-display text-4xl font-semibold tracking-tight">Thank you, {done.name}!</p>
        <p className="mt-3 max-w-[52ch] text-lg text-cocoa-soft">
          We’ve got your request and will send a design and price on WhatsApp, usually within a few hours during the day.
        </p>
        <dl className="mt-8 grid gap-4 rounded-2xl bg-cream-deep/60 p-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">For</dt>
            <dd className="mt-1 font-semibold">{done.date}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">Cake</dt>
            <dd className="mt-1 font-semibold">{line}</dd>
          </div>
        </dl>
        <a
          href={whatsappLink(`Hi! I just sent a custom cake request (${line}) for ${done.date}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-cocoa px-6 font-semibold text-cream transition-colors hover:bg-cocoa-soft"
        >
          <WhatsAppIcon className="size-5" /> Send photos or questions on WhatsApp
        </a>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {/* 1. Occasion */}
      <Section n={1} title="The occasion">
        <fieldset>
          <legend className="mb-3 text-sm font-medium">What are we celebrating?</legend>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map((o) => (
              <Chip key={o} name="occasionChoice" value={o} checked={occasion === o} onChange={() => setOccasion(o)}>
                {o}
              </Chip>
            ))}
          </div>
          {occasion === "Other" && (
            <Input
              className="mt-3"
              aria-label="Tell us the occasion"
              placeholder="e.g. housewarming, farewell"
              value={otherOccasion}
              onChange={(e) => setOtherOccasion(e.target.value)}
              maxLength={80}
            />
          )}
        </fieldset>
        <Field label="Date you need it" name="requiredDate" error={errors.requiredDate} hint="Custom designs need 2–3 days’ notice." className="mt-6 sm:max-w-xs">
          <Input name="requiredDate" type="date" min={minDate} required />
        </Field>
      </Section>

      {/* 2. Cake */}
      <Section n={2} title="The cake">
        <Field label="Flavour" name="flavour" error={errors.flavour} hint="Pick one of ours or tell us your own.">
          <Input name="flavour" list={flavourList} value={flavour} onChange={(e) => setFlavour(e.target.value)} placeholder="Chocolate truffle, rasmalai…" maxLength={80} />
        </Field>
        {guide && (
          <>
            <datalist id={flavourList}>
              {guide.flavours.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            {guide.popular.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Popular:</span>
                {guide.popular.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFlavour(f)}
                    aria-pressed={flavour === f}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      flavour === f ? "border-cocoa bg-cocoa text-cream" : "border-border text-cocoa-soft hover:border-cocoa hover:text-cocoa",
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <fieldset className="mt-7">
          <legend className="mb-3 text-sm font-medium">Size</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {SIZES.map((s) => (
              <label
                key={s.kg}
                className={cn(
                  "flex cursor-pointer flex-col items-center rounded-2xl border px-2 py-3 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-ink",
                  size === s.kg ? "border-cocoa bg-cocoa text-cream" : "border-border bg-card hover:border-cocoa",
                )}
              >
                <input type="radio" name="sizeChoice" className="sr-only" checked={size === s.kg} onChange={() => setSize(s.kg)} />
                <span className="tabular font-semibold">{s.kg} kg</span>
                <span className={cn("mt-0.5 text-xs", size === s.kg ? "text-cream/75" : "text-muted-foreground")}>serves {s.serves}</span>
              </label>
            ))}
          </div>
          <p className="mt-3 min-h-5 text-sm text-cocoa-soft" aria-live="polite">
            {size === null
              ? "Not sure? Skip it and tell us how many people."
              : sizeFrom
                ? `Menu cakes this size start at ${formatINR(sizeFrom)}. Custom designs cost more, depending on detail.`
                : "We’ll quote this size for you."}
          </p>
          {errors.weightKg && <p className="mt-1 text-sm text-destructive">{errors.weightKg}</p>}
        </fieldset>

        <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-ink">
          <span>
            <span className="block font-medium">Make it eggless</span>
            <span className="text-sm text-muted-foreground">
              {guide?.eggless ? `About +${formatINR(guide.eggless)} on menu cakes` : "Available for every design"}
            </span>
          </span>
          <input type="checkbox" role="switch" checked={eggless} onChange={(e) => setEggless(e.target.checked)} className="peer sr-only" />
          <span
            aria-hidden
            className="relative h-7 w-12 shrink-0 rounded-full bg-cream-deep transition-colors peer-checked:bg-cocoa after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-card after:shadow after:transition-transform peer-checked:after:translate-x-5"
          />
        </label>

        <Field label="Text on the cake (optional)" name="cakeText" className="mt-6">
          <Input name="cakeText" placeholder="Happy 30th, Priya!" maxLength={60} />
        </Field>

        <Field
          label="Describe the design"
          name="description"
          error={errors.description}
          className="mt-6"
          hint="Theme, colours, tiers, toppers, characters, anything we should know. Mention allergies here too."
        >
          <Textarea name="description" rows={5} required maxLength={1400} />
        </Field>

        <div className="mt-6">
          <p className="mb-2 text-sm font-medium">Reference photos (optional, up to {MAX_FILES})</p>
          <div className="flex flex-wrap gap-3">
            {files.map((f, i) => (
              <div key={f.url} className="relative size-24 overflow-hidden rounded-2xl bg-blush">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={`Reference ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(f.url);
                    setFiles(files.filter((x) => x !== f));
                  }}
                  className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-cream/90"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
            {files.length < MAX_FILES && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(e.dataTransfer.files);
                }}
                className="grid h-24 min-w-24 place-items-center rounded-2xl border-2 border-dashed border-input px-4 text-muted-foreground transition-colors hover:border-cocoa hover:text-cocoa"
              >
                <span className="flex flex-col items-center gap-1 text-xs">
                  <ImagePlus className="size-6" strokeWidth={1.5} />
                  {files.length ? "Add another" : "Add a photo"}
                </span>
              </button>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            name="images"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <p className="mt-2 text-sm text-muted-foreground">JPG, PNG or WebP, up to 4 MB each. A screenshot from Instagram or Pinterest is perfect.</p>
        </div>
      </Section>

      {/* 3. Budget */}
      <Section n={3} title="Your budget" optional>
        <Field label="Budget in ₹" name="budget" error={errors.budget} hint="Helps us suggest a design that fits. Leave blank if you’d rather we quote first." className="sm:max-w-xs">
          <Input name="budget" type="number" inputMode="numeric" min={0} step={100} placeholder={sizeFrom ? String(Math.round((sizeFrom * 1.5) / 10000) * 100) : "2500"} />
        </Field>
      </Section>

      {/* 4. Contact */}
      <Section n={4} title="Where we reply">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Your name" name="name" error={errors.name}>
            <Input name="name" autoComplete="name" required />
          </Field>
          <Field label="WhatsApp number" name="phone" error={errors.phone} hint="We send the design and price here.">
            <Input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required />
          </Field>
          <Field label="Email (optional)" name="email" error={errors.email} className="sm:col-span-2 sm:max-w-md">
            <Input name="email" type="email" autoComplete="email" />
          </Field>
        </div>
      </Section>

      <div className="flex flex-col gap-4 rounded-3xl bg-cocoa p-6 text-cream sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <p className="max-w-[40ch] text-cream/80">
          <span className="block font-display text-xl font-semibold text-cream">No payment now.</span>
          We’ll agree the design and price with you on WhatsApp before we bake.
        </p>
        <Button type="submit" size="lg" disabled={sending} className="h-12 shrink-0 rounded-full bg-gold px-8 text-cocoa hover:bg-gold-soft">
          {sending && <Loader2 className="size-4 animate-spin" />} Send my request
        </Button>
      </div>
    </form>
  );
}

function Section({ n, title, optional, children }: { n: number; title: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8" aria-labelledby={`cc-step-${n}`}>
      <div className="mb-6 flex items-center gap-3">
        <span className="tabular grid size-8 place-items-center rounded-full bg-gold-soft text-sm font-semibold text-cocoa">{n}</span>
        <h2 id={`cc-step-${n}`} className="font-display text-2xl font-semibold tracking-tight">
          {title}
          {optional && <span className="ml-2 align-middle font-sans text-sm font-normal text-muted-foreground">optional</span>}
        </h2>
      </div>
      {children}
    </section>
  );
}

function Chip({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-ink",
        checked ? "border-cocoa bg-cocoa text-cream" : "border-border bg-card text-cocoa-soft hover:border-cocoa hover:text-cocoa",
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}
