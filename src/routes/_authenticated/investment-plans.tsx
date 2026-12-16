import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Check, PieChart, Users } from "lucide-react";
import { useStore, type InvestmentPlan } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { PurchaseDialog } from "@/components/purchase-dialog";
import { ActiveServicesCarousel, type CarouselServiceItem } from "@/components/active-services-carousel";
import { ServiceAccessDialog, ServiceRestrictedBanner } from "@/components/service-access-dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/investment-plans")({
  head: () => ({ meta: [
    { title: "Investment Plans — VIET AI" },
    { name: "description", content: "Fund a managed investment portfolio and watch profits accrue daily across every risk profile." },
    { property: "og:title", content: "Investment Plans — VIET AI" },
    { property: "og:description", content: "Managed portfolios with transparent daily returns." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const plans = useStore((s) => s.investmentPlans);
  const allInvestments = useStore((s) => s.investments);
  const stopInvestment = useStore((s) => s.stopInvestment);
  const canAccessService = useStore((s) => s.canAccessService);
  const serviceLockStatus = useStore((s) => s.serviceLockStatus);
  const access = canAccessService("investmentPlans", user.id);
  const [restrictedOpen, setRestrictedOpen] = useState(false);
  useEffect(() => {
    if (!access.allowed) setRestrictedOpen(true);
  }, [access.allowed]);

  const mine = allInvestments.filter((i) => i.userId === user.id);
  const active = mine.filter((i) => i.active);
  const closed = mine.filter((i) => !i.active);
  const activeCapital = active.reduce((s, i) => s + i.amount, 0);
  const totalEarnings = mine.reduce((s, i) => s + i.earnings, 0);

  const carouselItems: CarouselServiceItem[] = active.map((iv) => {
    const plan = plans.find((p) => p.id === iv.planId);
    const days = (Date.now() - new Date(iv.startedAt).getTime()) / 86400000;
    const pct = Math.min(100, (days / (plan?.durationDays ?? 30)) * 100);
    return {
      id: iv.id,
      title: plan?.name ?? "Managed Portfolio",
      subtitle: `Started ${new Date(iv.startedAt).toLocaleDateString()} · ${plan?.durationDays ?? 30}-day term`,
      invested: iv.amount,
      profitLabel: "Profit",
      profit: iv.earnings,
      paused: iv.paused,
      progressPct: pct,
      progressCaption: `Term (${plan?.durationDays ?? 30}d)`,
      lockStatus: serviceLockStatus("investmentPlans", iv.startedAt),
      stopLabel: "Withdraw",
    };
  });

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-[Space_Grotesk] text-3xl font-bold tracking-tight md:text-4xl">Investment <span className="gradient-text">Plans</span></h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">Fund a professionally managed portfolio. Capital is allocated across crypto, equities and commodities, and profit accrues to your balance every day of the term.</p>
      </div>

      {!access.allowed && (
        <ServiceRestrictedBanner
          serviceLabel="Investment Plans"
          reason={access.reason}
          onOpenPopup={() => setRestrictedOpen(true)}
        />
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Active Investments</div><div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums">{active.length}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Capital Invested</div><div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums">{fmtUsd(activeCapital)}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Profit Accrued</div><div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums text-success">{fmtUsd(totalEarnings)}</div></Card>
      </div>

      <ActiveServicesCarousel
        heading="Active Portfolios"
        subheading="Swipe through your funded investment plans to inspect accrued yield or withdraw."
        items={carouselItems}
        onStop={(id) => {
          if (!access.allowed) {
            setRestrictedOpen(true);
            return;
          }
          const res = stopInvestment(id);
          if (res.forfeited && res.forfeitedProfit > 0) {
            toast.warning(`Withdrawn early — ${fmtUsd(res.forfeitedProfit)} profit forfeited, ${fmtUsd(res.returned)} principal returned.`);
          } else {
            toast.success("Investment closed, capital and profit returned");
          }
        }}
      />

      <div className="grid gap-6 md:grid-cols-3">
        {plans.filter((p) => p.active).map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            allowed={access.allowed}
            onBlocked={() => setRestrictedOpen(true)}
          />
        ))}
      </div>

      {closed.length > 0 && (
        <div>
          <h2 className="mb-3 font-[Space_Grotesk] text-lg font-semibold tracking-tight">Closed Portfolios</h2>
          <Card className="glass-card p-4">
            <div className="space-y-2.5">
              {closed.map((iv) => {
                const plan = plans.find((p) => p.id === iv.planId);
                return (
                  <div key={iv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm">
                    <div>
                      <div className="font-medium">{plan?.name ?? "Portfolio"}</div>
                      <div className="text-xs text-muted-foreground">Started {new Date(iv.startedAt).toLocaleDateString()}</div>
                    </div>
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      <span>Invested <strong className="text-foreground">{fmtUsd(iv.amount)}</strong></span>
                      <span>Credited <strong className="text-success">{fmtUsd(iv.earnings)}</strong></span>
                      <Badge variant="outline">Closed</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
      <ServiceAccessDialog
        open={restrictedOpen}
        onOpenChange={setRestrictedOpen}
        serviceLabel="Investment Plans"
        reason={access.reason}
      />
    </div>
  );
}

function PlanCard({
  plan: p,
  allowed,
  onBlocked,
}: {
  plan: InvestmentPlan;
  allowed: boolean;
  onBlocked: () => void;
}) {
  const investFn = useStore((s) => s.invest);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(p.minAmount);
  const profit = (amount * p.roi) / 100;
  return (
    <Card className={`glass-card relative p-6 ${p.popular ? "border-primary shadow-glow" : ""}`}>
      {p.popular && <Badge className="absolute right-4 top-4 gradient-primary text-primary-foreground">POPULAR</Badge>}
      <div className="font-[Space_Grotesk] text-xl font-bold tracking-tight">{p.name}</div>
      <div className="mt-4"><span className="font-[Space_Grotesk] text-4xl font-bold gradient-text">${p.minAmount.toLocaleString()}</span><span className="text-sm text-muted-foreground"> minimum</span></div>
      <div className="mt-1 text-sm text-success">Projected {p.roi}% over {p.durationDays} days</div>
      <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="h-3.5 w-3.5 text-primary" /><span className="font-semibold text-foreground">{(p.investors ?? 0).toLocaleString()}</span> investors funded</div>
      <ul className="mt-5 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-success" /> {f}</li>)}</ul>
      <Button className="mt-6 w-full gradient-primary text-primary-foreground" onClick={() => (allowed ? setOpen(true) : onBlocked())}>Fund &amp; Activate</Button>
      <PurchaseDialog
        open={open}
        onOpenChange={setOpen}
        icon={<PieChart className="h-5 w-5" />}
        title="Fund Investment"
        subtitle={`${p.name} · ${p.durationDays}-day term`}
        amountLabel="Investment Amount"
        amountSuffix="USD"
        amount={amount}
        onAmountChange={setAmount}
        note={`Between ${fmtUsd(p.minAmount, 0)} and ${fmtUsd(p.maxAmount, 0)}.`}
        rows={[
          { label: "Term", value: `${p.durationDays} days` },
          { label: "Projected profit", value: `+${fmtUsd(profit)}`, tone: "success" },
          { label: "Daily accrual", value: `+${fmtUsd(profit / p.durationDays)}`, tone: "success" },
          { label: "Total at maturity", value: fmtUsd(amount + profit) },
        ]}
        confirmLabel="Continue"
        onConfirm={() => {
          const res = investFn(p.id, Math.max(0, amount));
          if (!res.ok) { toast.error(res.error!); return; }
          toast.success(`${p.name} funded with ${fmtUsd(amount)}`);
          setOpen(false);
        }}
      />
    </Card>
  );
}