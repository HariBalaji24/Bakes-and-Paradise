"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/form-field";
import { api, ClientApiError } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { EmptyState, fmtDate, PageHeader, Panel, toPaise, toRupees } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

type Coupon = {
  id: string;
  code: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

const EMPTY = { code: "", type: "PERCENT" as "PERCENT" | "FLAT", value: "", minOrder: "", maxDiscount: "", expiresAt: "", usageLimit: "" };

const toBody = (c: Coupon) => ({
  code: c.code,
  type: c.type,
  value: c.value,
  minOrder: c.minOrder,
  maxDiscount: c.maxDiscount,
  expiresAt: c.expiresAt,
  usageLimit: c.usageLimit,
  isActive: c.isActive,
});

export function Coupons() {
  const qc = useQueryClient();
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { data, isPending, isError } = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => api<{ coupons: Coupon[] }>("/api/admin/coupons") });

  const create = useMutation({
    mutationFn: () =>
      api("/api/admin/coupons", {
        method: "POST",
        json: {
          code: f.code,
          type: f.type,
          value: f.type === "PERCENT" ? Number(f.value) : toPaise(f.value),
          minOrder: toPaise(f.minOrder),
          maxDiscount: f.maxDiscount ? toPaise(f.maxDiscount) : null,
          expiresAt: f.expiresAt ? new Date(`${f.expiresAt}T23:59:59+05:30`).toISOString() : null,
          usageLimit: f.usageLimit ? Number(f.usageLimit) : null,
          isActive: true,
        },
      }),
    onSuccess: () => {
      toast.success(`${f.code.toUpperCase()} created`);
      setF(EMPTY);
      setErrors({});
      qc.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
    onError: (e) => {
      if (e instanceof ClientApiError && e.details) setErrors(e.details);
      toast.error(e.message);
    },
  });

  const patch = useMutation({
    mutationFn: (c: Coupon) => api(`/api/admin/coupons/${c.id}`, { method: "PATCH", json: toBody(c) }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] }),
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/api/admin/coupons/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] }),
    onError: (e) => toast.error(e.message),
  });

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Coupons" />
      <Panel>
        <h2 className="font-display text-xl font-semibold">New coupon</h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <Field label="Code" name="code" error={errors.code}>
            <Input value={f.code} onChange={set("code")} className="uppercase" placeholder="DIWALI15" required />
          </Field>
          <div>
            <p className="mb-2 text-sm font-medium">Type</p>
            <div className="flex rounded-xl border border-input bg-card p-1" role="radiogroup">
              {(["PERCENT", "FLAT"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={f.type === t}
                  onClick={() => setF((v) => ({ ...v, type: t }))}
                  className={cn("h-9 flex-1 rounded-lg text-sm", f.type === t ? "bg-cocoa text-cream" : "")}
                >
                  {t === "PERCENT" ? "% off" : "₹ off"}
                </button>
              ))}
            </div>
          </div>
          <Field label={f.type === "PERCENT" ? "Percent off" : "Rupees off"} name="value" error={errors.value}>
            <Input type="number" min={1} value={f.value} onChange={set("value")} required />
          </Field>
          <Field label="Minimum order (₹)" name="minOrder" error={errors.minOrder}>
            <Input type="number" min={0} value={f.minOrder} onChange={set("minOrder")} placeholder="0" />
          </Field>
          <Field label="Max discount (₹, optional)" name="maxDiscount" error={errors.maxDiscount}>
            <Input type="number" min={0} value={f.maxDiscount} onChange={set("maxDiscount")} />
          </Field>
          <Field label="Expires on (optional)" name="expiresAt" error={errors.expiresAt}>
            <Input type="date" value={f.expiresAt} onChange={set("expiresAt")} />
          </Field>
          <Field label="Usage limit (optional)" name="usageLimit" error={errors.usageLimit}>
            <Input type="number" min={1} value={f.usageLimit} onChange={set("usageLimit")} />
          </Field>
          <div className="flex items-end sm:col-span-2">
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <Loader2 className="size-4 animate-spin" />} Create coupon
            </Button>
          </div>
        </form>
      </Panel>

      <div className="mt-6">
        {isError ? (
          <EmptyState title="Couldn’t load coupons" />
        ) : isPending ? (
          <div className="h-48 animate-pulse rounded-2xl bg-card" />
        ) : data.coupons.length === 0 ? (
          <EmptyState title="No coupons yet" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="tabular w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Discount</th>
                  <th className="px-4 py-3 font-medium">Min order</th>
                  <th className="px-4 py-3 font-medium">Used</th>
                  <th className="px-4 py-3 font-medium">Expires</th>
                  <th className="px-4 py-3 font-medium">Active</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium">{c.code}</td>
                    <td className="px-4 py-3">
                      {c.type === "PERCENT" ? `${c.value}%` : formatINR(c.value)}
                      {c.maxDiscount ? <span className="text-muted-foreground"> (max {formatINR(c.maxDiscount)})</span> : null}
                    </td>
                    <td className="px-4 py-3">{c.minOrder ? `₹${toRupees(c.minOrder)}` : "—"}</td>
                    <td className="px-4 py-3">
                      {c.usedCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                    </td>
                    <td className="px-4 py-3">{c.expiresAt ? fmtDate(c.expiresAt) : "Never"}</td>
                    <td className="px-4 py-3">
                      <Switch checked={c.isActive} onCheckedChange={(v) => patch.mutate({ ...c, isActive: v })} aria-label={`${c.code} active`} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => confirm(`Delete ${c.code}?`) && del.mutate(c.id)}
                        className="rounded-lg p-2 text-destructive hover:bg-destructive/10"
                        aria-label={`Delete ${c.code}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
