import { useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine, CalendarClock, CheckCircle2, Clock3, Copy, Eye, Hash, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CoinIcon } from "@/components/coin-icon";
import { fmtUsd } from "@/lib/prices";
import type { CryptoTx } from "@/lib/store";
import type { FundingRequestUser } from "@/components/funding-request-card";

type CryptoUser = FundingRequestUser & { id: string };
type Props = {
  requests: CryptoTx[];
  users?: CryptoUser[];
  renderActions?: (transaction: CryptoTx) => ReactNode;
  emptyMessage?: string;
};

const statusLabel = (status: CryptoTx["status"]) => status === "completed" ? "Completed" : status === "rejected" ? "Declined" : "Pending";
const statusClass = (status: CryptoTx["status"]) => status === "completed" ? "border-success/40 bg-success/10 text-success" : status === "rejected" ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-warning/40 bg-warning/10 text-warning";
const kindLabel = (kind: CryptoTx["kind"]) => kind === "crypto_deposit" ? "Vault deposit" : "Vault withdrawal";

function DetailField({ label, value, mono = false, copy = false }: { label: string; value: string; mono?: boolean; copy?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/50 bg-muted/20 px-3.5 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-1.5 flex items-start gap-2">
        <span className={`min-w-0 flex-1 break-all text-sm font-medium leading-relaxed ${mono ? "font-mono text-xs" : ""}`}>{value || "—"}</span>
        {copy && value && <button type="button" aria-label={`Copy ${label}`} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => { void navigator.clipboard?.writeText(value); toast.success(`${label} copied`); }}><Copy className="h-3.5 w-3.5" /></button>}
      </div>
    </div>
  );
}

/** Separate Crypto Vault deposit/withdrawal tables with a complete detail popup. */
export function CryptoFundingTable({ requests, users, renderActions, emptyMessage = "No Crypto Vault requests in this view." }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = requests.find((t) => t.id === selectedId) ?? null;
  const userFor = (t: CryptoTx) => users?.find((u) => u.id === t.userId);
  const viewButton = (t: CryptoTx) => <Button size="sm" variant="outline" className="h-8 gap-1.5 whitespace-nowrap" onClick={() => setSelectedId(t.id)}><Eye className="h-3.5 w-3.5" />View details</Button>;

  return (
    <>
      {requests.length === 0 ? <div className="rounded-xl border border-dashed border-border/60 bg-muted/10 py-10 text-center text-sm text-muted-foreground">{emptyMessage}</div> : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-border/50 md:block">
            <Table>
              <TableHeader className="bg-muted/35"><TableRow className="hover:bg-transparent">
                <TableHead className="px-4 text-[10px] uppercase tracking-[0.14em]">Request</TableHead>
                {users && <TableHead className="text-[10px] uppercase tracking-[0.14em]">Member</TableHead>}
                <TableHead className="text-[10px] uppercase tracking-[0.14em]">Asset</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.14em]">Submitted</TableHead>
                <TableHead className="text-right text-[10px] uppercase tracking-[0.14em]">Value</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.14em]">Status</TableHead>
                <TableHead className="px-4 text-right text-[10px] uppercase tracking-[0.14em]">Details</TableHead>
              </TableRow></TableHeader>
              <TableBody>{requests.map((t) => {
                const deposit = t.kind === "crypto_deposit";
                const Icon = deposit ? ArrowDownToLine : ArrowUpFromLine;
                const user = userFor(t);
                return <TableRow key={t.id} className="bg-card/25 hover:bg-muted/25">
                  <TableCell className="px-4 py-3.5"><div className="flex items-center gap-2.5"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${deposit ? "bg-success/10 text-success" : "bg-primary/10 text-primary"}`}><Icon className="h-4 w-4" /></span><div><div className="text-xs font-medium">{kindLabel(t.kind)}</div><div className="mt-0.5 font-mono text-[10px] text-muted-foreground">#{t.id.slice(0, 8).toUpperCase()}</div></div></div></TableCell>
                  {users && <TableCell className="max-w-[210px] py-3.5"><div className="truncate text-xs font-medium">{user?.fullName || "Unknown member"}</div><div className="mt-0.5 truncate text-[11px] text-muted-foreground">{user?.email || "No email available"}</div></TableCell>}
                  <TableCell className="py-3.5"><div className="flex items-center gap-2"><CoinIcon coin={t.coin} size={24} /><div><div className="text-xs font-semibold">{t.coin}</div><div className="text-[10px] text-muted-foreground">{t.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })}</div></div></div></TableCell>
                  <TableCell className="py-3.5"><div className="whitespace-nowrap text-xs">{new Date(t.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</div><div className="mt-0.5 text-[10px] text-muted-foreground">{new Date(t.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</div></TableCell>
                  <TableCell className="py-3.5 text-right font-[Space_Grotesk] text-sm font-semibold">{fmtUsd(t.usd)}</TableCell>
                  <TableCell className="py-3.5"><Badge variant="outline" className={statusClass(t.status)}>{statusLabel(t.status)}</Badge></TableCell>
                  <TableCell className="px-4 py-3.5 text-right">{viewButton(t)}</TableCell>
                </TableRow>;
              })}</TableBody>
            </Table>
          </div>
          <div className="space-y-3 md:hidden">{requests.map((t) => {
            const user = userFor(t);
            return <article key={t.id} className="rounded-xl border border-border/50 bg-card/35 p-4">
              <div className="flex items-start justify-between gap-3"><div><div className="text-sm font-medium">{kindLabel(t.kind)}</div><div className="mt-0.5 text-xs text-muted-foreground">{t.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} {t.coin}</div></div><Badge variant="outline" className={statusClass(t.status)}>{statusLabel(t.status)}</Badge></div>
              <div className="mt-3 font-[Space_Grotesk] text-lg font-semibold">{fmtUsd(t.usd)}</div>
              {user && <div className="mt-2 text-xs text-muted-foreground">{user.fullName} · {user.email}</div>}
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/40 pt-3"><span className="text-[11px] text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</span>{viewButton(t)}</div>
            </article>;
          })}</div>
        </>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelectedId(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto p-3 sm:max-w-3xl sm:p-5">
          {selected && (() => {
            const deposit = selected.kind === "crypto_deposit";
            const Icon = deposit ? ArrowDownToLine : ArrowUpFromLine;
            const StatusIcon = selected.status === "completed" ? CheckCircle2 : selected.status === "rejected" ? XCircle : Clock3;
            const user = userFor(selected);
            return <>
              <DialogHeader className="px-1 pr-8"><DialogTitle>Full {deposit ? "vault deposit" : "vault withdrawal"}</DialogTitle><DialogDescription>Reference {selected.id.slice(0, 8).toUpperCase()} · Submitted {new Date(selected.createdAt).toLocaleString()}</DialogDescription></DialogHeader>
              <article className={`overflow-hidden rounded-2xl border bg-card/70 shadow-lg ${selected.status === "rejected" ? "border-destructive/30" : "border-border/60"}`}>
                <header className="border-b border-border/50 bg-muted/25 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${deposit ? "bg-success/10 text-success" : "bg-primary/10 text-primary"}`}><Icon className="h-5 w-5" /></span><div><div className="font-[Space_Grotesk] font-semibold">{kindLabel(selected.kind)}</div><div className="mt-0.5 text-xs text-muted-foreground">Crypto Vault transaction</div></div></div><div className="text-right"><div className="font-[Space_Grotesk] text-xl font-bold">{fmtUsd(selected.usd)}</div><Badge variant="outline" className={`mt-1 gap-1.5 ${statusClass(selected.status)}`}><StatusIcon className="h-3.5 w-3.5" />{statusLabel(selected.status)}</Badge></div></div></header>
                <div className="space-y-5 p-4 sm:p-5">
                  {selected.status === "rejected" && <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-sm"><div className="font-medium text-destructive">Request declined</div><p className="mt-1 text-xs text-muted-foreground">The complete transaction information remains available in this permanent history.</p></div>}
                  {user && <section><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Account information</div><div className="grid gap-2 sm:grid-cols-2"><DetailField label="Member" value={user.fullName || "Unnamed member"} /><DetailField label="Email address" value={user.email || "Not provided"} copy={!!user.email} />{user.phone && <div className="sm:col-span-2"><DetailField label="Phone number" value={user.phone} copy /></div>}</div></section>}
                  <section><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Transaction information</div><div className="grid gap-2 sm:grid-cols-2"><DetailField label="Coin" value={selected.coin} /><DetailField label="Coin amount" value={`${selected.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${selected.coin}`} /><DetailField label="USD value at submission" value={fmtUsd(selected.usd)} /><DetailField label="Submitted date and time" value={new Date(selected.createdAt).toLocaleString()} /><div className="sm:col-span-2"><DetailField label={deposit ? "Receiving address" : "Destination address"} value={selected.address || "Not provided"} mono copy={!!selected.address} /></div></div></section>
                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4"><div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground"><span className="flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" />{selected.id.slice(0, 8).toUpperCase()}</span><span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />{new Date(selected.createdAt).toLocaleString()}</span></div>{renderActions?.(selected)}</footer>
                </div>
              </article>
            </>;
          })()}
        </DialogContent>
      </Dialog>
    </>
  );
}
