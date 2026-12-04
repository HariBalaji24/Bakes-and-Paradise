"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, Reorder, motion } from "framer-motion";
import { ArrowRight, GripVertical, Loader2, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/form-field";
import { ImageDropzone } from "@/components/admin/image-dropzone";
import { EmptyState, PageHeader, Panel, fmtDate } from "@/components/admin/ui";
import { ANNOUNCEMENT_TONES, type AnnouncementTone } from "@/lib/announcement-tones";
import { api, ClientApiError } from "@/lib/fetcher";
import type { Announcement } from "@/lib/validators";
import { cn } from "@/lib/utils";

const blank = (): Announcement => ({
  id: Math.random().toString(36).slice(2, 12),
  title: "",
  body: "",
  badge: "New",
  ctaLabel: "Order now",
  href: "/menu",
  image: undefined,
  tone: "cocoa",
  isActive: true,
  showInBar: false,
  startsAt: null,
  endsAt: null,
});

const status = (a: Announcement) => {
  const today = new Date().toISOString().slice(0, 10);
  if (!a.isActive) return { label: "Off", cls: "bg-cream-deep text-cocoa-soft" };
  if (a.startsAt && a.startsAt > today) return { label: `Starts ${fmtDate(a.startsAt)}`, cls: "bg-gold/25 text-cocoa" };
  if (a.endsAt && a.endsAt < today) return { label: "Ended", cls: "bg-cream-deep text-cocoa-soft" };
  return { label: "Live", cls: "bg-[#e3f1e7] text-[#1e6b3a]" };
};

export function AnnouncementsBoard() {
  const qc = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "announcements"],
    queryFn: () => api<{ announcements: Announcement[] }>("/api/admin/announcements"),
  });
  // Local copy while dragging/editing; falls back to server data.
  const [draft, setDraft] = useState<Announcement[] | null>(null);
  const list = draft ?? data?.announcements ?? [];
  const setList = setDraft;
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: (next: Announcement[]) => api<{ announcements: Announcement[] }>("/api/admin/announcements", { method: "PUT", json: { announcements: next } }),
    onSuccess: (r) => {
      qc.setQueryData(["admin", "announcements"], r);
      setList(r.announcements);
    },
    onError: (e) => {
      if (e instanceof ClientApiError && e.details) setErrors(e.details);
      toast.error(e.message);
      setDraft(null);
    },
  });

  const commit = (next: Announcement[], msg?: string) => {
    setList(next);
    save.mutate(next, { onSuccess: () => msg && toast.success(msg) });
  };

  const submitEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrors({});
    const exists = list.some((a) => a.id === editing.id);
    const next = exists ? list.map((a) => (a.id === editing.id ? editing : a)) : [editing, ...list];
    save.mutate(next, {
      onSuccess: () => {
        toast.success(exists ? "Announcement updated" : "Announcement posted");
        setEditing(null);
      },
    });
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Announcements">
        <Button onClick={() => { setErrors({}); setEditing(blank()); }}>
          <Plus className="size-4" /> New announcement
        </Button>
      </PageHeader>
      <p className="-mt-4 mb-8 max-w-[62ch] text-muted-foreground">
        Post offers, new flavours or holiday notices. Live ones appear in the homepage hero and offers section. Switch on “Top bar” to also show one across the top of every shop page.
      </p>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mb-8">
            <Panel>
              <form onSubmit={submitEditor} className="grid gap-6 lg:grid-cols-[1fr_340px]">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Title" name="title" error={errors[`announcements.0.title`]} className="sm:col-span-2">
                    <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Diwali special: 15% off mithai cakes" required autoFocus />
                  </Field>
                  <Field label="Details (optional)" name="body" className="sm:col-span-2">
                    <Textarea value={editing.body ?? ""} onChange={(e) => setEditing({ ...editing, body: e.target.value })} rows={2} placeholder="Use code DIWALI15 at checkout. Until 3 November." />
                  </Field>
                  <Field label="Badge" name="badge" hint="A word or two, e.g. New, Offer">
                    <Input value={editing.badge ?? ""} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} />
                  </Field>
                  <Field label="Button text" name="ctaLabel">
                    <Input value={editing.ctaLabel ?? ""} onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })} />
                  </Field>
                  <Field label="Button link" name="href" hint="/menu, /product/biscoff or https://…" className="sm:col-span-2">
                    <Input value={editing.href ?? ""} onChange={(e) => setEditing({ ...editing, href: e.target.value })} />
                  </Field>
                  <Field label="Starts (optional)" name="startsAt">
                    <Input type="date" value={editing.startsAt ?? ""} onChange={(e) => setEditing({ ...editing, startsAt: e.target.value || null })} />
                  </Field>
                  <Field label="Ends (optional)" name="endsAt">
                    <Input type="date" value={editing.endsAt ?? ""} onChange={(e) => setEditing({ ...editing, endsAt: e.target.value || null })} />
                  </Field>
                  <div className="sm:col-span-2">
                    <p className="mb-2 text-sm font-medium">Colour</p>
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(ANNOUNCEMENT_TONES) as AnnouncementTone[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setEditing({ ...editing, tone: t })}
                          className={cn("h-9 rounded-full px-4 text-sm font-medium ring-offset-2 transition", editing.tone === t && "ring-2 ring-cocoa")}
                          style={{ backgroundImage: ANNOUNCEMENT_TONES[t].bg, color: ANNOUNCEMENT_TONES[t].ink }}
                        >
                          {ANNOUNCEMENT_TONES[t].label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="mb-2 text-sm font-medium">Image (optional)</p>
                    <ImageDropzone
                      value={editing.image ? [editing.image] : []}
                      onChange={(next) => {
                        const v = typeof next === "function" ? next(editing.image ? [editing.image] : []) : next;
                        setEditing((cur) => (cur ? { ...cur, image: v[0] } : cur));
                      }}
                      max={1}
                      compact
                    />
                  </div>
                  <label className="flex items-center gap-3 text-sm">
                    <Switch checked={editing.isActive} onCheckedChange={(v) => setEditing({ ...editing, isActive: v })} /> Live
                  </label>
                  <label className="flex items-center gap-3 text-sm">
                    <Switch checked={editing.showInBar} onCheckedChange={(v) => setEditing({ ...editing, showInBar: v })} /> Top bar on every page
                  </label>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-medium">Preview</p>
                  <AnnouncementPreview a={editing} />
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={save.isPending}>
                      {save.isPending && <Loader2 className="size-4 animate-spin" />} {list.some((a) => a.id === editing.id) ? "Save" : "Post"}
                    </Button>
                  </div>
                </div>
              </form>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      {isError ? (
        <EmptyState title="Couldn’t load announcements" />
      ) : isPending ? (
        <div className="h-64 animate-pulse rounded-2xl bg-card" />
      ) : list.length === 0 ? (
        <EmptyState title="Nothing posted yet" body="Post your first offer or new-flavour launch." />
      ) : (
        <Reorder.Group axis="y" values={list} onReorder={setList} className="space-y-3">
          {list.map((a) => {
            const s = status(a);
            return (
              <Reorder.Item
                key={a.id}
                value={a}
                onDragEnd={() => commit(list, "Order saved")}
                className="flex items-center gap-4 rounded-2xl border border-border bg-card p-3 pr-4"
                whileDrag={{ scale: 1.02, boxShadow: "0 20px 40px -16px rgb(59 36 24 / 0.3)" }}
              >
                <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" />
                <span className="grid size-12 shrink-0 place-items-center rounded-xl" style={{ backgroundImage: ANNOUNCEMENT_TONES[a.tone].bg, color: ANNOUNCEMENT_TONES[a.tone].ink }}>
                  <Megaphone className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{a.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {a.body || "No details"}
                    {a.endsAt ? ` · until ${fmtDate(a.endsAt)}` : ""}
                  </p>
                </div>
                <span className={cn("hidden rounded-full px-2.5 py-0.5 text-xs font-medium sm:inline", s.cls)}>{s.label}</span>
                {a.showInBar && <span className="hidden rounded-full border border-border px-2.5 py-0.5 text-xs md:inline">Top bar</span>}
                <Switch checked={a.isActive} onCheckedChange={(v) => commit(list.map((x) => (x.id === a.id ? { ...x, isActive: v } : x)))} aria-label={`Live: ${a.title}`} />
                <button type="button" onClick={() => { setErrors({}); setEditing(a); }} className="rounded-full p-2 hover:bg-cocoa/6" aria-label={`Edit ${a.title}`}>
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => confirm(`Delete “${a.title}”?`) && commit(list.filter((x) => x.id !== a.id), "Deleted")}
                  className="rounded-full p-2 text-destructive hover:bg-destructive/10"
                  aria-label={`Delete ${a.title}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      )}
    </div>
  );
}

function AnnouncementPreview({ a }: { a: Announcement }) {
  const t = ANNOUNCEMENT_TONES[a.tone];
  return (
    <div className="overflow-hidden rounded-3xl" style={{ backgroundImage: t.bg, color: t.ink }}>
      {a.image && (
        <div className="aspect-[16/9] bg-cover bg-center" style={{ backgroundImage: `url(${a.image})` }} />
      )}
      <div className="p-5">
        {a.badge && (
          <span className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: t.chip }}>
            {a.badge}
          </span>
        )}
        <p className="mt-3 font-display text-2xl leading-tight font-semibold">{a.title || "Your headline"}</p>
        {a.body && <p className="mt-2 text-sm opacity-85">{a.body}</p>}
        {a.ctaLabel && (
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
            {a.ctaLabel} <ArrowRight className="size-4" />
          </span>
        )}
      </div>
    </div>
  );
}
