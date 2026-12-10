import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";
import { Switch } from "@/components/ui/switch";
import { FeePaymentDialog } from "@/components/fee-payment-dialog";
import { toast } from "sonner";
import { Banknote, Calendar, Receipt, CheckCircle2, AlertCircle, Clock, Wallet, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/_authenticated/loans")({
  head: () => ({ meta: [
    { title: "Loans — VIET AI" },
    { name: "description", content: "Apply for a trading loan with transparent fees and repayment schedule on VIET AI." },
    { property: "og:title", content: "Loans — VIET AI" },
    { property: "og:description", content: "Apply for a trading loan with transparent fees and repayment schedule." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const allLoans = useStore((s) => s.loans);
  const loans = useMemo(() => allLoans.filter((l) => l.userId === user.id), [allLoans, user.id]);
  const quote = useStore((s) => s.loanQuote);
  const apply = useStore((s) => s.applyLoan);
  const repay = useStore((s) => s.repayLoan);
  const payLoanFee = useStore((s) => s.payLoanFee);
  const dailyRate = useStore((s) => s.settings.loanDailyRatePct);
  const ratePeriod = useStore((s) => s.settings.loanRatePeriod ?? "day");
  const [payLater, setPayLater] = useState(false);
  const [amount, setAmount] = useState(1000);
  const [days, setDays] = useState(30);
  const [feeLoanId, setFeeLoanId] = useState<string | null>(null);
  const q = quote(amount, days);
  const payback = payLater ? q.repay + q.fee : q.repay;
  const pendingApps = loans.filter((l) => l.status === "pending");
  const activeLoans = loans.filter((l) => l.status === "active");
  const outstanding = activeLoans.reduce((a, l) => a + l.repayAmount, 0);
  const totalInterest = loans.filter((l) => l.status === "pending" || l.status === "active").reduce((a, l) => a + l.interest, 0);

  const feeLoan = loans.find((l) => l.id === feeLoanId) ?? null;

  const handleApply = () => {
    const res = apply(amount, days, payLater);
    if (!res.ok) { toast.error(res.error); return; }
    if (payLater) { toast.success("Application submitted — the fee will be added to your repayment."); return; }
    toast.success("Application created — settle the processing fee to start the review.");
    if (res.id) setFeeLoanId(res.id);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Trading Loans</h1>
        <p className="text-sm text-muted-foreground">Borrow trading capital with clear fees and flexible repayment terms.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: Clock, label: "Pending applications", value: String(pendingApps.length), sub: `$${pendingApps.reduce((a, l) => a + l.amount, 0).toLocaleString()} requested` },
          { icon: Wallet, label: "Active loans", value: String(activeLoans.length), sub: `$${outstanding.toFixed(2)} to repay` },
          { icon: TrendingUp, label: "Total interest", value: `$${totalInterest.toFixed(2)}`, sub: "On pending and active loans" },
        ].map((c) => (
          <Card key={c.label} className="glass-card flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15"><c.icon className="h-5 w-5 text-primary" /></div>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">{c.label}</div>
              <div className="truncate text-xl font-bold">{c.value}</div>
              <div className="truncate text-[11px] text-muted-foreground">{c.sub}</div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass-card p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-primary"><Banknote className="h-5 w-5 text-primary-foreground" /></div>
            <div><div className="font-semibold">Apply for a Loan</div><div className="text-xs text-muted-foreground">Approved loans are credited within minutes</div></div>
          </div>

          <div><Label>Amount (USD)</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} min={100} /></div>
          <div><Label className="flex items-center gap-2"><Calendar className="h-4 w-4" /> Duration (days)</Label><Input type="number" value={days} onChange={(e) => setDays(Number(e.target.value))} min={1} max={365} /></div>

          <div className="rounded-lg bg-muted/30 p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Processing fee ({payLater ? "added to payback" : "payable up front"})</span><span className="font-semibold">${q.fee.toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Interest ({dailyRate.toFixed(2)}% / {ratePeriod})</span><span className="font-semibold">${q.interest.toFixed(2)}</span></div>
            <div className="flex justify-between border-t border-border/40 pt-2"><span className="font-medium">Total payback</span><span className="font-bold text-primary">${payback.toFixed(2)}</span></div>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border/60 p-3 text-sm">
            <div><div className="font-medium">Pay the fee later</div><div className="text-xs text-muted-foreground">Skip the upfront payment — the fee is added to your total payback.</div></div>
            <Switch checked={payLater} onCheckedChange={setPayLater} />
          </label>

          <Button className="w-full gradient-primary text-primary-foreground" onClick={handleApply}>
            <Receipt className="mr-1.5 h-4 w-4" /> Submit Application
          </Button>
        </Card>

        <Card className="glass-card p-6">
          <div className="mb-3 font-semibold">My Loans</div>
          {loans.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No active or past loans.</div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {loans.map((l) => (
                <div key={l.id} className="rounded-lg border border-border/40 p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">${l.amount.toLocaleString()}</span>
                    <Badge className={l.status === "active" ? "bg-warning/20 text-warning" : l.status === "repaid" ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"}>{l.status}</Badge>
                  </div>
                  <div className="text-muted-foreground">{l.days} days • Fee ${l.fee.toFixed(2)}{l.feeDeferred ? " (pay later)" : ""} • Interest ${l.interest.toFixed(2)} • Payback ${l.repayAmount.toFixed(2)}</div>
                  <div className="text-[11px] text-muted-foreground">Applied {new Date(l.createdAt).toLocaleDateString()}</div>
                  {l.status === "pending" && !l.feePaid && !l.feeDeferred && (
                    <Button size="sm" className="w-full gradient-primary text-primary-foreground" onClick={() => setFeeLoanId(l.id)}>
                      Pay ${l.fee.toFixed(2)} processing fee
                    </Button>
                  )}
                  {l.status === "active" && (
                    <Button size="sm" variant="outline" className="w-full" onClick={() => { const r = repay(l.id); if (r.ok) toast.success("Loan repaid"); else toast.error(r.error); }}>
                      <CheckCircle2 className="mr-1.5 h-4 w-4" /> Repay ${l.repayAmount.toFixed(2)}
                    </Button>
                  )}
                  {l.status === "pending" && (l.feePaid || l.feeDeferred) && <div className="flex items-center gap-2 text-warning text-xs"><AlertCircle className="h-3 w-3" /> {l.feeDeferred ? "Application under review" : "Fee received — awaiting approval"}</div>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {feeLoan && (
        <FeePaymentDialog
          open
          onOpenChange={(o) => { if (!o) setFeeLoanId(null); }}
          title="Loan processing fee"
          description="Send the processing fee to the address below. Your application moves to review as soon as it is confirmed."
          amountUsd={feeLoan.fee}
          onPaid={() => {
            const r = payLoanFee(feeLoan.id);
            if (!r.ok) { toast.error(r.error!); return; }
            setFeeLoanId(null);
          }}
        />
      )}
    </div>
  );
}
