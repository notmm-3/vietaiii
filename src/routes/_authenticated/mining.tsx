import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useStore, type MiningPlan } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { toast } from "sonner";
import { PurchaseDialog } from "@/components/purchase-dialog";
import { ActiveServicesCarousel, type CarouselServiceItem } from "@/components/active-services-carousel";
import { ServiceAccessDialog, ServiceRestrictedBanner } from "@/components/service-access-dialog";
import { Cpu, Zap, Server, Flame, Users, Wrench, Gem } from "lucide-react";
import miningFarm from "@/assets/mining-farm.jpg";

export const Route = createFileRoute("/_authenticated/mining")({
  head: () => ({ meta: [
    { title: "Mining — VIET AI" },
    { name: "description", content: "Rent hashrate from the VIET AI mining farm and earn daily mining rewards on BTC, ETH, LTC and DOGE." },
    { property: "og:title", content: "Mining — VIET AI" },
    { property: "og:description", content: "Rent hashrate and earn daily mining rewards." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: MiningPage,
});

function MiningPage() {
  const user = useStore((s) => s.currentUser())!;
  const plans = useStore((s) => s.miningPlans);
  const allContracts = useStore((s) => s.miningContracts);
  const startMining = useStore((s) => s.startMining);
  const stopMining = useStore((s) => s.stopMining);
  const canAccessService = useStore((s) => s.canAccessService);
  const serviceLockStatus = useStore((s) => s.serviceLockStatus);
  const access = canAccessService("mining", user.id);
  const [restrictedOpen, setRestrictedOpen] = useState(false);
  useEffect(() => {
    if (!access.allowed) setRestrictedOpen(true);
  }, [access.allowed]);

  const cryptoPlans = plans.filter((p) => p.active && p.kind !== "gold");
  const cryptoPlanIds = new Set(plans.filter((p) => p.kind !== "gold").map((p) => p.id));
  const myContracts = allContracts.filter((c) => c.userId === user.id && cryptoPlanIds.has(c.planId));
  const active = myContracts.filter((c) => c.active);
  const closed = myContracts.filter((c) => !c.active);
  const totalMined = myContracts.reduce((s, c) => s + c.mined, 0);
  const totalInvested = active.reduce((s, c) => s + c.invested, 0);

  const carouselItems: CarouselServiceItem[] = active.map((c) => {
    const plan = plans.find((p) => p.id === c.planId);
    const days = (Date.now() - new Date(c.startedAt).getTime()) / 86400000;
    const pct = Math.min(100, (days / (plan?.durationDays ?? 30)) * 100);
    return {
      id: c.id,
      title: `${plan?.name ?? "Mining Rig"} · ${c.units} unit(s)`,
      subtitle: `${plan?.hashrate ?? ""} · ${plan?.coin ?? "BTC"} · Started ${new Date(c.startedAt).toLocaleDateString()}`,
      invested: c.invested,
      profitLabel: "Mined",
      profit: c.mined,
      paused: c.paused,
      progressPct: pct,
      progressCaption: `Term (${plan?.durationDays ?? 30}d)`,
      lockStatus: serviceLockStatus("mining", c.startedAt),
      stopLabel: "Stop & Collect",
    };
  });

  return (
    <div className="space-y-6">
      <Card className="glass-card relative overflow-hidden border-primary/30 p-0">
        <img src={miningFarm} alt="VIET AI crypto mining farm with rows of GPU rigs" width={1600} height={912} loading="lazy" className="h-48 w-full object-cover opacity-50 md:h-64" />
        <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-background via-background/80 to-transparent p-6 md:p-10">
          <Badge variant="outline" className="w-fit border-primary/40 bg-primary/10 text-primary">● Farm online</Badge>
          <h1 className="mt-3 font-[Space_Grotesk] text-2xl font-bold tracking-tight md:text-4xl">Cloud Mining</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground md:text-base">Rent verified hashrate from our green-powered data centres. Rewards are calculated per block and credited to your balance continuously — no hardware, no maintenance, no downtime.</p>
        </div>
      </Card>

      {!access.allowed && (
        <ServiceRestrictedBanner
          serviceLabel="Cloud Mining"
          reason={access.reason}
          onOpenPopup={() => setRestrictedOpen(true)}
        />
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Active Contracts" value={String(active.length)} icon={Server} />
        <Stat label="Hashrate Invested" value={fmtUsd(totalInvested)} icon={Cpu} />
        <Stat label="Total Mined" value={fmtUsd(totalMined)} icon={Flame} tone="success" />
        <Stat label="Avg Daily ROI" value={`${(plans.reduce((s, p) => s + p.dailyRoi, 0) / Math.max(1, plans.length)).toFixed(2)}%`} icon={Zap} tone="warning" />
      </div>

      <ActiveServicesCarousel
        heading="Active Mining Rigs"
        subheading="Swipe across active contracts to inspect mined rewards or stop and collect."
        items={carouselItems}
        onStop={(id) => {
          if (!access.allowed) {
            setRestrictedOpen(true);
            return;
          }
          const res = stopMining(id);
          if (res.forfeited && res.forfeitedProfit > 0) {
            toast.warning(`Mining stopped early — ${fmtUsd(res.forfeitedProfit)} mined reward forfeited, ${fmtUsd(res.returned)} principal returned.`);
          } else {
            toast.success("Contract closed, funds returned");
          }
        }}
      />

      <div>
        <h2 className="mb-1 font-[Space_Grotesk] text-xl font-bold tracking-tight">Mining Plans</h2>
        <p className="mb-3 text-sm text-muted-foreground">Institutional-grade rigs with audited uptime. Choose a plan, pick your unit count, and start earning the same day. Looking for bullion instead? Visit the Gold Mining page.</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cryptoPlans.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              onBuy={startMining}
              allowed={access.allowed}
              onBlocked={() => setRestrictedOpen(true)}
            />
          ))}
        </div>
      </div>

      {closed.length > 0 && (
        <div>
          <h2 className="mb-3 font-[Space_Grotesk] text-lg font-semibold">Closed Mining Contracts</h2>
          <Card className="glass-card p-4">
            <div className="space-y-2.5">
              {closed.map((c) => {
                const plan = plans.find((p) => p.id === c.planId);
                return (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm">
                    <div>
                      <div className="font-medium">{plan?.name ?? "Rig"} · {c.units} unit(s)</div>
                      <div className="text-xs text-muted-foreground">Started {new Date(c.startedAt).toLocaleDateString()}</div>
                    </div>
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      <span>Invested <strong className="text-foreground">{fmtUsd(c.invested)}</strong></span>
                      <span>Credited <strong className="text-success">{fmtUsd(c.mined)}</strong></span>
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
        serviceLabel="Cloud Mining"
        reason={access.reason}
      />
    </div>
  );
}

function Stat({ label, value, icon: Icon, tone = "primary" }: { label: string; value: string; icon: any; tone?: string }) {
  return (
    <Card className="glass-card p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">{label}</div>
        <Icon className={`h-4 w-4 text-${tone}`} />
      </div>
      <div className="mt-1 font-[Space_Grotesk] text-xl font-bold">{value}</div>
    </Card>
  );
}

function PlanCard({
  plan: p,
  onBuy,
  gold,
  allowed,
  onBlocked,
}: {
  plan: MiningPlan;
  onBuy: (planId: string, units: number) => { ok: boolean; error?: string };
  gold?: boolean;
  allowed: boolean;
  onBlocked: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [units, setUnits] = useState(1);
  const total = p.pricePerUnit * Math.max(1, units || 1);
  const daily = (total * p.dailyRoi) / 100;
  return (
    <Card className={`glass-card p-5 transition hover:border-primary/50 ${gold ? "border-warning/30" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-lg font-semibold tracking-tight">{p.name}</div>
          <div className="text-xs text-muted-foreground">{p.hashrate} · {p.coin}</div>
        </div>
        <Badge className={gold ? "bg-warning/20 text-warning" : "gradient-primary text-primary-foreground"}>{p.dailyRoi}% / day</Badge>
      </div>
      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5 text-primary" />{p.equipment ?? "Standard rig"}</div>
        <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-primary" /><span className="font-semibold text-foreground">{(p.users ?? 0).toLocaleString()}</span> miners on this plan</div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <div><div className="text-xs text-muted-foreground">Price / unit</div><div className="font-semibold">{fmtUsd(p.pricePerUnit, 0)}</div></div>
        <div><div className="text-xs text-muted-foreground">Daily</div><div className="font-semibold text-success">{fmtUsd((p.pricePerUnit * p.dailyRoi) / 100)}</div></div>
        <div><div className="text-xs text-muted-foreground">Duration</div><div className="font-semibold">{p.durationDays}d</div></div>
      </div>
      <Button className="mt-4 w-full gradient-primary text-primary-foreground" onClick={() => (allowed ? setOpen(true) : onBlocked())}>Start Mining</Button>
      <PurchaseDialog
        open={open}
        onOpenChange={setOpen}
        icon={gold ? <Gem className="h-5 w-5" /> : <Cpu className="h-5 w-5" />}
        title={gold ? "Start Gold Mining" : "Start Mining"}
        subtitle={`${p.name} · ${p.equipment ?? p.hashrate}`}
        amountLabel="Number of Units"
        amountSuffix="units"
        amount={units}
        onAmountChange={setUnits}
        note={`Each unit costs ${fmtUsd(p.pricePerUnit, 0)} and runs for ${p.durationDays} days.`}
        rows={[
          { label: "Total cost", value: fmtUsd(total) },
          { label: "Daily earnings", value: `+${fmtUsd(daily)}`, tone: "success" },
          { label: "Projected total", value: `+${fmtUsd(daily * p.durationDays)}`, tone: "success" },
          { label: "Equipment", value: p.equipment ?? p.hashrate },
        ]}
        confirmLabel="Continue"
        onConfirm={() => {
          const res = onBuy(p.id, Math.max(1, Math.floor(units || 1)));
          if (!res.ok) { toast.error(res.error!); return; }
          toast.success(`${p.name} started · ${fmtUsd(total)}`);
          setOpen(false);
        }}
      />
    </Card>
  );
}