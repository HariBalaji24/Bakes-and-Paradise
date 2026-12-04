"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/icons";
import { api } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { EmptyState, fmtDate, PageHeader, StatusPill, STATUS_LABEL } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

type Req = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  occasion: string | null;
  flavour: string | null;
  weightKg: string | null;
  isEggless: boolean;
  requiredDate: string;
  budget: number | null;
  description: string;
  imageUrls: string[];
  status: string;
  adminNotes: string | null;
  createdAt: string;
};

const STATUSES = ["NEW", "QUOTED", "ACCEPTED", "DECLINED"];

export function CustomRequests() {
  const [filter, setFilter] = useState("");
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "custom-requests", filter],
    queryFn: () => api<{ requests: Req[] }>(`/api/admin/custom-requests${filter ? `?status=${filter}` : ""}`),
  });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Custom requests" />
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto" role="tablist">
        {["", ...STATUSES].map((s) => (
          <button
            key={s || "all"}
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm", filter === s ? "bg-cocoa text-cream" : "hover:bg-cocoa/6")}
          >
            {s ? STATUS_LABEL[s] : "All"}
          </button>
        ))}
      </div>
      {isError ? (
        <EmptyState title="Couldn’t load requests" />
      ) : isPending ? (
        <div className="h-96 animate-pulse rounded-2xl bg-card" />
      ) : data.requests.length === 0 ? (
        <EmptyState title="No requests yet" body="They’ll appear here when customers send the custom cake form." />
      ) : (
        <ul className="space-y-4">
          {data.requests.map((r) => (
            <RequestCard key={r.id} r={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestCard({ r }: { r: Req }) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState(r.adminNotes ?? "");
  const update = useMutation({
    mutationFn: (body: { status?: string; adminNotes?: string }) => api(`/api/admin/custom-requests/${r.id}`, { method: "PATCH", json: body }),
    onSuccess: () => {
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const wa = `https://wa.me/91${r.phone}?text=${encodeURIComponent(`Hi ${r.name.split(" ")[0]}, thanks for your custom cake request with Bakes and Paradise!`)}`;

  return (
    <li className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-medium">
            {r.name} <span className="tabular text-sm font-normal text-muted-foreground">· {r.phone}</span>
          </p>
          <p className="tabular text-sm text-muted-foreground">
            Needed {fmtDate(r.requiredDate.slice(0, 10))} · sent {fmtDate(r.createdAt, true)}
          </p>
        </div>
        <StatusPill status={r.status} />
      </div>
      <dl className="tabular mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        {[
          ["Occasion", r.occasion],
          ["Flavour", r.flavour],
          ["Weight", r.weightKg ? `${Number(r.weightKg)} kg` : null],
          ["Budget", r.budget ? formatINR(r.budget) : null],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd>{v || "—"}</dd>
          </div>
        ))}
      </dl>
      {r.isEggless && <p className="mt-2 text-sm font-medium">Eggless</p>}
      <p className="mt-4 max-w-[70ch] whitespace-pre-line">{r.description}</p>
      {r.imageUrls.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {r.imageUrls.map((u, i) => (
            <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="block size-24 overflow-hidden rounded-xl bg-blush">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`Reference ${i + 1} from ${r.name}`} className="size-full object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      )}
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Private notes: quote sent, price agreed…" aria-label="Private notes" />
        <Button variant="outline" onClick={() => update.mutate({ adminNotes: notes })} disabled={update.isPending || notes === (r.adminNotes ?? "")}>
          Save notes
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-whatsapp px-3 text-sm text-white">
          <WhatsAppIcon className="size-4" /> Reply on WhatsApp
        </a>
        {STATUSES.filter((s) => s !== r.status).map((s) => (
          <Button key={s} variant="outline" size="sm" onClick={() => update.mutate({ status: s })} disabled={update.isPending}>
            Mark {STATUS_LABEL[s].toLowerCase()}
          </Button>
        ))}
      </div>
    </li>
  );
}
