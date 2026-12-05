"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/form-field";
import { api, ClientApiError } from "@/lib/fetcher";
import { fmtDate, PageHeader, Panel, toPaise, toRupees } from "@/components/admin/ui";
import type { StoreSettings } from "@/lib/pricing";

export function SettingsForm() {
  const qc = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => api<{ settings: StoreSettings }>("/api/admin/settings"),
  });
  const [s, setS] = useState<StoreSettings | null>(null);
  const [money, setMoney] = useState({ deliveryFee: "", freeDeliveryThreshold: "" });
  const [newDate, setNewDate] = useState("");
  const [newSlot, setNewSlot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Fill the form when settings load (or reload). Done during render, not in an effect.
  const [loaded, setLoaded] = useState<typeof data>(undefined);
  if (data && data !== loaded) {
    setLoaded(data);
    setS(data.settings);
    setMoney({ deliveryFee: toRupees(data.settings.deliveryFee), freeDeliveryThreshold: toRupees(data.settings.freeDeliveryThreshold) });
  }

  if (isError) return <p>Couldn’t load settings.</p>;
  if (isPending || !s) return <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-2xl bg-card" />;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        json: { ...s, deliveryFee: toPaise(money.deliveryFee), freeDeliveryThreshold: toPaise(money.freeDeliveryThreshold) },
      });
      toast.success("Settings saved");
      qc.invalidateQueries({ queryKey: ["admin", "settings"] });
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(err.details);
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-6 pb-24">
      <PageHeader title="Settings" />

      <Panel>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-medium">Taking orders</span>
            <span className="text-sm text-muted-foreground">Turn off to pause online ordering (holidays, fully booked).</span>
          </span>
          <Switch checked={s.acceptingOrders} onCheckedChange={(v) => setS({ ...s, acceptingOrders: v })} />
        </label>
      </Panel>

      <Panel>
        <h2 className="font-display text-xl font-semibold">Delivery</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field label="Delivery fee (₹)" name="deliveryFee" error={errors.deliveryFee}>
            <Input type="number" min={0} value={money.deliveryFee} onChange={(e) => setMoney({ ...money, deliveryFee: e.target.value })} />
          </Field>
          <Field label="Free delivery from (₹)" name="freeDeliveryThreshold" error={errors.freeDeliveryThreshold} hint="0 = never free">
            <Input type="number" min={0} value={money.freeDeliveryThreshold} onChange={(e) => setMoney({ ...money, freeDeliveryThreshold: e.target.value })} />
          </Field>
          <Field label="Lead time (hours)" name="leadTimeHours" error={errors.leadTimeHours} hint="Minimum notice before the delivery date.">
            <Input type="number" min={0} value={s.leadTimeHours} onChange={(e) => setS({ ...s, leadTimeHours: Number(e.target.value) })} />
          </Field>
          <Field label="Max quantity per item" name="maxQtyPerItem" error={errors.maxQtyPerItem}>
            <Input type="number" min={1} value={s.maxQtyPerItem} onChange={(e) => setS({ ...s, maxQtyPerItem: Number(e.target.value) })} />
          </Field>
          <Field label="Pickup address" name="pickupAddress" error={errors.pickupAddress} className="sm:col-span-2">
            <Textarea rows={2} value={s.pickupAddress} onChange={(e) => setS({ ...s, pickupAddress: e.target.value })} />
          </Field>
        </div>
      </Panel>

      <Panel>
        <h2 className="font-display text-xl font-semibold">Time slots</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {s.timeSlots.map((t) => (
            <li key={t} className="inline-flex items-center gap-1 rounded-full bg-cream-deep py-1 pr-1 pl-3 text-sm">
              {t}
              <button type="button" onClick={() => setS({ ...s, timeSlots: s.timeSlots.filter((x) => x !== t) })} className="grid size-7 place-items-center rounded-full hover:bg-cream" aria-label={`Remove ${t}`}>
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <Input value={newSlot} onChange={(e) => setNewSlot(e.target.value)} placeholder="8:00 PM – 9:00 PM" aria-label="New time slot" />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const v = newSlot.trim();
              if (v && !s.timeSlots.includes(v)) setS({ ...s, timeSlots: [...s.timeSlots, v] });
              setNewSlot("");
            }}
          >
            <Plus className="size-4" /> Add
          </Button>
        </div>
        {errors.timeSlots && <p className="mt-2 text-sm text-destructive">{errors.timeSlots}</p>}
      </Panel>

      <Panel>
        <h2 className="font-display text-xl font-semibold">Blocked dates</h2>
        <p className="mt-1 text-sm text-muted-foreground">Customers can’t choose these dates at checkout.</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {s.blockedDates.filter((d) => d >= today).length === 0 && <li className="text-sm text-muted-foreground">No upcoming blocked dates.</li>}
          {s.blockedDates
            .filter((d) => d >= today)
            .map((d) => (
              <li key={d} className="tabular inline-flex items-center gap-1 rounded-full bg-blush py-1 pr-1 pl-3 text-sm">
                {fmtDate(d)}
                <button type="button" onClick={() => setS({ ...s, blockedDates: s.blockedDates.filter((x) => x !== d) })} className="grid size-7 place-items-center rounded-full hover:bg-cream" aria-label={`Unblock ${d}`}>
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <Input type="date" min={today} value={newDate} onChange={(e) => setNewDate(e.target.value)} className="w-48" aria-label="Date to block" />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (newDate && !s.blockedDates.includes(newDate)) setS({ ...s, blockedDates: [...s.blockedDates, newDate].sort() });
              setNewDate("");
            }}
          >
            Block date
          </Button>
        </div>
      </Panel>

      <div className="sticky bottom-4 z-10 flex justify-end rounded-2xl border border-border bg-card/95 p-3 shadow-[var(--shadow-lift)] backdrop-blur">
        <Button type="submit" size="lg" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />} Save settings
        </Button>
      </div>
    </form>
  );
}
