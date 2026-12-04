import { cn } from "@/lib/utils";

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-2xl border border-border bg-card p-5 sm:p-6", className)}>{children}</section>;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-cream-deep text-cocoa",
  CONFIRMED: "bg-blush text-cocoa",
  BAKING: "bg-gold/25 text-cocoa",
  OUT_FOR_DELIVERY: "bg-cocoa/10 text-cocoa",
  DELIVERED: "bg-cocoa text-cream",
  CANCELLED: "bg-destructive/10 text-destructive",
  PAID: "bg-[#e3f1e7] text-[#1e6b3a]",
  COD: "bg-cream-deep text-cocoa",
  FAILED: "bg-destructive/10 text-destructive",
  REFUNDED: "bg-cocoa/10 text-cocoa",
  NEW: "bg-gold/25 text-cocoa",
  QUOTED: "bg-blush text-cocoa",
  ACCEPTED: "bg-[#e3f1e7] text-[#1e6b3a]",
  DECLINED: "bg-cream-deep text-cocoa-soft",
};

export const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  BAKING: "Baking",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  PAID: "Paid",
  COD: "COD",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  NEW: "New",
  QUOTED: "Quoted",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", STATUS_STYLE[status] ?? "bg-muted")}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-input p-10 text-center">
      <p className="font-display text-xl">{title}</p>
      {body && <p className="mt-1 text-muted-foreground">{body}</p>}
    </div>
  );
}

export function fmtDate(d: string | Date, withTime = false) {
  const date = typeof d === "string" && d.length === 10 ? new Date(`${d}T00:00:00`) : new Date(d);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

/** Rupee input helpers: the API speaks paise, people speak rupees. */
export const toRupees = (paise: number | null | undefined) => (paise == null ? "" : String(paise / 100));
export const toPaise = (rupees: string) => Math.round(Number(rupees || 0) * 100);
