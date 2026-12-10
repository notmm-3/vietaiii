import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Copy,
  Hash,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { fmtUsd } from "@/lib/prices";
import type { Transaction } from "@/lib/store";

export type FundingRequestUser = { fullName?: string; email?: string; phone?: string };

/** Splits "Field: value • Field: value" (withdrawal forms) or a bare address into labelled rows. */
export function parseFundingDetails(t: Pick<Transaction, "type" | "details">): { label: string; value: string }[] {
  const raw = (t.details ?? "").trim();
  if (!raw) return [];
  const parts = raw.split(" • ").map((p) => p.trim()).filter(Boolean);
  return parts.map((p) => {
    const i = p.indexOf(":");
    if (i > 0 && i < 40) return { label: p.slice(0, i).trim(), value: p.slice(i + 1).trim() };
    return { label: t.type === "deposit" ? "Deposit address" : "Details", value: p };
  });
}

export const fundingStatusClass = (s: Transaction["status"]) =>
  s === "approved" ? "border-success/40 bg-success/10 text-success"
    : s === "rejected" ? "border-destructive/40 bg-destructive/10 text-destructive"
      : "border-warning/40 bg-warning/10 text-warning";

export const fundingStatusLabel = (s: Transaction["status"]) => s === "rejected" ? "Declined" : s === "approved" ? "Approved" : "Pending";

function Field({ label, value, mono, copy }: { label: string; value: string; mono?: boolean; copy?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/50 bg-background/35 px-3.5 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-1.5 flex items-start gap-2">
        <span className={`min-w-0 flex-1 break-all text-sm leading-relaxed ${mono ? "font-mono text-xs" : "font-medium"}`}>{value || "—"}</span>
        {copy && value && (
          <button
            type="button"
            aria-label={`Copy ${label}`}
            className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={() => { void navigator.clipboard?.writeText(value); toast.success(`${label} copied`); }}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{children}</div>;
}

export function FundingRequestCard({ t, user, actions }: {
  t: Transaction;
  user?: FundingRequestUser | undefined;
  actions?: ReactNode;
}) {
  const isDeposit = t.type === "deposit";
  const Icon = isDeposit ? ArrowDownToLine : ArrowUpFromLine;
  const StatusIcon = t.status === "approved" ? CheckCircle2 : t.status === "rejected" ? XCircle : Clock3;
  const fee = t.fee ?? 0;
  const date = new Date(t.createdAt);
  const details = parseFundingDetails(t);

  return (
    <article className={`overflow-hidden rounded-2xl border bg-card/70 shadow-lg ${t.status === "rejected" ? "border-destructive/30" : "border-border/60"}`}>
      <header className="relative overflow-hidden border-b border-border/50 bg-muted/25 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${isDeposit ? "border-success/25 bg-success/10 text-success" : "border-primary/25 bg-primary/10 text-primary"}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-[Space_Grotesk] text-base font-semibold capitalize">{t.type} request</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{t.method || "Method not specified"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="font-[Space_Grotesk] text-xl font-bold tracking-tight">{fmtUsd(t.amount)}</div>
              {fee > 0 && <div className="text-[11px] text-muted-foreground">Net {fmtUsd(Math.max(0, t.amount - fee))}</div>}
            </div>
            <Badge variant="outline" className={`gap-1.5 px-2.5 py-1 ${fundingStatusClass(t.status)}`}>
              <StatusIcon className="h-3.5 w-3.5" />{fundingStatusLabel(t.status)}
            </Badge>
          </div>
        </div>
      </header>

      <div className="space-y-5 p-4 sm:p-5">
        {t.status === "rejected" && (
          <div className="flex gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-sm">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div>
              <div className="font-medium text-destructive">Request declined</div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">This request remains in the permanent history. All originally submitted information is preserved below.</p>
            </div>
          </div>
        )}

        {user && (
          <section>
            <SectionTitle>Account information</SectionTitle>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Member" value={user.fullName || "Unnamed member"} />
              <Field label="Email address" value={user.email || "Not provided"} copy={!!user.email} />
              {user.phone && <div className="sm:col-span-2"><Field label="Phone number" value={user.phone} copy /></div>}
            </div>
          </section>
        )}

        <section>
          <SectionTitle>Request summary</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Submitted date" value={date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })} />
            <Field label="Submitted time" value={date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })} />
            <Field label={isDeposit ? "Payment method" : "Withdrawal method"} value={t.method ?? "Not specified"} />
            <Field label="Processing fee" value={fee > 0 ? fmtUsd(fee) : "None"} />
          </div>
        </section>

        <section>
          <SectionTitle>{isDeposit ? "Payment information" : "Payout information submitted"}</SectionTitle>
          {details.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {details.map((d, i) => <Field key={`${d.label}-${i}`} label={d.label} value={d.value} mono={d.value.length > 24} copy />)}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border/60 bg-muted/15 px-4 py-5 text-center text-sm text-muted-foreground">No additional {isDeposit ? "payment" : "payout"} details were submitted.</div>
          )}
        </section>

        {(t.note || t.source) && (
          <section>
            <SectionTitle>Notes and source</SectionTitle>
            <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              {t.note && <div className="whitespace-pre-wrap">{t.note}</div>}
              {t.source && <div className={t.note ? "mt-1" : ""}>Source: <span className="text-foreground">{t.source}</span></div>}
            </div>
          </section>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" />Reference {t.id.slice(0, 8).toUpperCase()}</span>
            <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />{date.toLocaleString()}</span>
          </div>
          {actions}
        </footer>
      </div>
    </article>
  );
}
