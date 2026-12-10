import { useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Eye, Mail, User as UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FundingRequestCard, fundingStatusClass, fundingStatusLabel, type FundingRequestUser } from "@/components/funding-request-card";
import { fmtUsd } from "@/lib/prices";
import type { Transaction } from "@/lib/store";
import { memberTransactionTitle, memberTransactionSource } from "@/lib/member-transactions";

type Props = {
  requests: Transaction[];
  users?: (FundingRequestUser & { id: string })[];
  renderActions?: (transaction: Transaction) => ReactNode;
  emptyMessage?: string;
};

/** Compact request tables with one consistent, complete detail view for every status. */
export function FundingRequestTable({ requests, users, renderActions, emptyMessage = "No requests in this view." }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = requests.find((t) => t.id === selectedId) ?? null;
  const userFor = (t: Transaction) => users?.find((u) => u.id === t.userId);
  const showMembers = !!users;

  const viewButton = (t: Transaction) => (
    <Button size="sm" variant="outline" className="h-8 gap-1.5 whitespace-nowrap" onClick={() => setSelectedId(t.id)}>
      <Eye className="h-3.5 w-3.5" />View details
    </Button>
  );

  return (
    <>
      {requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 bg-muted/10 py-10 text-center text-sm text-muted-foreground">{emptyMessage}</div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-border/50 md:block">
            <Table>
              <TableHeader className="bg-muted/35">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-4 text-[10px] uppercase tracking-[0.14em]">Request</TableHead>
                  {showMembers && <TableHead className="text-[10px] uppercase tracking-[0.14em]">Member</TableHead>}
                  <TableHead className="text-[10px] uppercase tracking-[0.14em]">Method</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-[0.14em]">Submitted</TableHead>
                  <TableHead className="text-right text-[10px] uppercase tracking-[0.14em]">Amount</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-[0.14em]">Status</TableHead>
                  <TableHead className="px-4 text-right text-[10px] uppercase tracking-[0.14em]">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((t) => {
                  const isDeposit = t.type === "deposit";
                  const Icon = isDeposit ? ArrowDownToLine : ArrowUpFromLine;
                  const user = userFor(t);
                  return (
                    <TableRow key={t.id} className="bg-card/25 hover:bg-muted/25">
                      <TableCell className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isDeposit ? "bg-success/10 text-success" : "bg-primary/10 text-primary"}`}><Icon className="h-4 w-4" /></span>
                          <div><div className="font-medium capitalize">{t.type}</div><div className="mt-0.5 font-mono text-[10px] text-muted-foreground">#{t.id.slice(0, 8).toUpperCase()}</div></div>
                        </div>
                      </TableCell>
                      {showMembers && <TableCell className="max-w-[220px] py-3.5"><div className="truncate text-xs font-medium">{user?.fullName || "Unknown member"}</div><div className="mt-0.5 truncate text-[11px] text-muted-foreground">{user?.email || "No email available"}</div></TableCell>}
                      <TableCell className="max-w-[150px] py-3.5"><div className="truncate text-xs">{t.method || "Not specified"}</div></TableCell>
                      <TableCell className="py-3.5"><div className="whitespace-nowrap text-xs">{new Date(t.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</div><div className="mt-0.5 text-[10px] text-muted-foreground">{new Date(t.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</div></TableCell>
                      <TableCell className="py-3.5 text-right"><div className="whitespace-nowrap font-[Space_Grotesk] text-sm font-semibold">{fmtUsd(t.amount)}</div>{(t.fee ?? 0) > 0 && <div className="mt-0.5 text-[10px] text-muted-foreground">Fee {fmtUsd(t.fee ?? 0)}</div>}</TableCell>
                      <TableCell className="py-3.5"><Badge variant="outline" className={fundingStatusClass(t.status)}>{fundingStatusLabel(t.status)}</Badge></TableCell>
                      <TableCell className="px-4 py-3.5 text-right">{viewButton(t)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-3 md:hidden">
            {requests.map((t) => {
              const user = userFor(t);
              return (
                <article key={t.id} className="rounded-xl border border-border/50 bg-card/35 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><div className="font-medium capitalize">{t.type} request</div><div className="mt-0.5 text-xs text-muted-foreground">{t.method || "Method not specified"}</div></div>
                    <Badge variant="outline" className={fundingStatusClass(t.status)}>{fundingStatusLabel(t.status)}</Badge>
                  </div>
                  <div className="mt-3 font-[Space_Grotesk] text-lg font-semibold">{fmtUsd(t.amount)}</div>
                  {user && <div className="mt-3 space-y-1 border-t border-border/40 pt-3 text-xs text-muted-foreground"><div className="flex items-center gap-1.5"><UserIcon className="h-3.5 w-3.5" />{user.fullName}</div><div className="flex items-center gap-1.5 break-all"><Mail className="h-3.5 w-3.5 shrink-0" />{user.email}</div></div>}
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/40 pt-3">
                    <span className="text-[11px] text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</span>
                    {viewButton(t)}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelectedId(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto p-3 sm:max-w-4xl sm:p-5">
          {selected && (
            <>
              <DialogHeader className="px-1 pr-8">
                <DialogTitle>Full {selected.type} request</DialogTitle>
                <DialogDescription>Reference {selected.id.slice(0, 8).toUpperCase()} · Submitted {new Date(selected.createdAt).toLocaleString()}</DialogDescription>
              </DialogHeader>
              <FundingRequestCard t={showMembers ? selected : { ...selected, note: memberTransactionTitle(selected), source: memberTransactionSource(selected) }} user={userFor(selected)} actions={renderActions?.(selected)} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
