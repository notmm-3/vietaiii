import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { toast } from "sonner";
import { PurchaseDialog } from "@/components/purchase-dialog";
import { ServiceAccessDialog, ServiceRestrictedBanner } from "@/components/service-access-dialog";
import { Check, Zap, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/signals")({
  head: () => ({ meta: [
    { title: "Premium Signals — VIET AI" },
    { name: "description", content: "Subscribe to expert trading signals delivered in real time." },
    { property: "og:title", content: "Premium Signals — VIET AI" },
    { property: "og:description", content: "Real-time expert trading signals." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function Page() {
  const allSignals = useStore((s) => s.signals);
  const user = useStore((s) => s.currentUser())!;
  const allSubs = useStore((s) => s.signalSubs);
  const subscribe = useStore((s) => s.subscribeSignal);
  const unsub = useStore((s) => s.unsubSignal);
  const canAccessService = useStore((s) => s.canAccessService);
  const access = canAccessService("signals", user.id);
  const [restrictedOpen, setRestrictedOpen] = useState(false);
  useEffect(() => {
    if (!access.allowed) setRestrictedOpen(true);
  }, [access.allowed]);

  const signals = allSignals.filter((x) => x.active);
  const subs = allSubs.filter((x) => x.userId === user.id && x.active);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary"><Zap className="h-3 w-3" /> PREMIUM SIGNALS</div>
        <h1 className="mt-3 font-[Space_Grotesk] text-3xl font-bold md:text-4xl">Trade with <span className="gradient-text">Expert Insights</span></h1>
        <p className="mt-2 text-sm text-muted-foreground">Monthly subscriptions to institutional-grade trading signals.</p>
      </div>
      {!access.allowed && (
        <ServiceRestrictedBanner
          serviceLabel="Premium Signals"
          reason={access.reason}
          onOpenPopup={() => setRestrictedOpen(true)}
        />
      )}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {signals.map((s) => {
          const activeSub = subs.find((x) => x.signalId === s.id);
          return (
            <SignalCard
              key={s.id}
              signal={s}
              subId={activeSub?.id}
              paused={activeSub?.paused}
              allowed={access.allowed}
              onBlocked={() => setRestrictedOpen(true)}
              onSubscribe={subscribe}
              onUnsub={unsub}
            />
          );
        })}
      </div>
      <ServiceAccessDialog
        open={restrictedOpen}
        onOpenChange={setRestrictedOpen}
        serviceLabel="Premium Signals"
        reason={access.reason}
      />
    </div>
  );
}

function SignalCard({
  signal: s,
  subId,
  paused,
  allowed,
  onBlocked,
  onSubscribe,
  onUnsub,
}: {
  signal: any;
  subId?: string;
  paused?: boolean;
  allowed: boolean;
  onBlocked: () => void;
  onSubscribe: (id: string) => { ok: boolean; error?: string };
  onUnsub: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [amt, setAmt] = useState(s.price);
  const isSubbed = Boolean(subId);
  return (
    <Card className="glass-card relative flex flex-col p-6 transition hover:border-primary/40">
      {isSubbed && (
        <Badge className={`absolute right-4 top-4 ${paused ? "bg-warning/20 text-warning border border-warning/30" : "bg-success/20 text-success"}`}>
          {paused ? "Paused" : "Active"}
        </Badge>
      )}
      <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary"><TrendingUp className="h-6 w-6 text-primary-foreground" /></div>
      <div className="mt-4 font-[Space_Grotesk] text-xl font-bold tracking-tight">{s.name}</div>
      <div className="mt-1 text-xs text-muted-foreground">Success rate: <span className="font-semibold text-success">{s.successRate}%</span></div>
      <div className="mt-4">
        <span className="font-[Space_Grotesk] text-3xl font-bold gradient-text">{fmtUsd(s.price, 0)}</span>
        <span className="text-sm text-muted-foreground">/month</span>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {s.features.map((f: string) => <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-success" /> {f}</li>)}
      </ul>
      <div className="mt-auto pt-4">
        {isSubbed ? (
          <Button variant="outline" className="w-full" onClick={() => { if (!allowed) { onBlocked(); return; } onUnsub(subId!); toast.success("Unsubscribed"); }}>Cancel Subscription</Button>
        ) : (
          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => { if (!allowed) { onBlocked(); return; } setAmt(s.price); setOpen(true); }}>Subscribe Now</Button>
        )}
      </div>
      <PurchaseDialog
        open={open}
        onOpenChange={setOpen}
        icon={<Zap className="h-5 w-5" />}
        title="Subscribe to Signal"
        subtitle={s.name}
        amountLabel="Subscription Amount"
        amountSuffix="USD / month"
        amount={amt}
        onAmountChange={setAmt}
        note={`Billed monthly. Standard plan price ${fmtUsd(s.price, 0)}.`}
        rows={[
          { label: "Signal success rate", value: `${s.successRate}%`, tone: "success" },
          { label: "Billing cycle", value: "Monthly, cancel anytime" },
          { label: "Charged today", value: fmtUsd(amt, 0) },
        ]}
        confirmLabel="Continue"
        onConfirm={() => {
          const r = onSubscribe(s.id);
          if (!r.ok) { toast.error(r.error!); return; }
          toast.success(`Subscribed to ${s.name}`);
          setOpen(false);
        }}
      />
    </Card>
  );
}