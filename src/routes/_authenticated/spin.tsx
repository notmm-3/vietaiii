import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { toast } from "sonner";
import { TicketPercent, Gift, Coins, Trophy, Sparkles, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export const Route = createFileRoute("/_authenticated/spin")({
  head: () => ({ meta: [
    { title: "Spin & Win — VIET AI" },
    { name: "description", content: "Spin the wheel daily and win cash, bonuses, gadgets, and gold coins on VIET AI." },
    { property: "og:title", content: "Spin & Win — VIET AI" },
    { property: "og:description", content: "Spin the wheel daily and win cash, bonuses, gadgets, and gold coins." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Page,
});

const SLICE_COLORS = [
  "var(--primary)",
  "var(--accent)",
  "var(--success)",
  "var(--warning)",
  "var(--destructive)",
  "var(--muted-foreground)",
];

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const allPrizes = useStore((s) => s.spinPrizes);
  const allWins = useStore((s) => s.spinWins);
  const spinsLeftToday = useStore((s) => s.spinsLeftToday);
  const freeDailySpins = useStore((s) => s.settings.freeDailySpins);
  const prizes = useMemo(() => allPrizes.filter((p) => p.active), [allPrizes]);
  const wins = useMemo(() => allWins.filter((w) => w.userId === user.id), [allWins, user.id]);
  const featureEnabled = useStore((s) => s.featureEnabled);
  const navigate = useNavigate();
  const enabled = featureEnabled("spin", user.id);
  useEffect(() => { if (!enabled) navigate({ to: "/dashboard" }); }, [enabled, navigate]);
  const spinWheel = useStore((s) => s.spinWheel);
  const claimPrize = useStore((s) => s.claimPrize);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<{ id: string; prizeLabel: string; kind: string; value: number } | null>(null);
  const [open, setOpen] = useState(false);

  const left = spinsLeftToday(user.id);
  const slice = prizes.length ? 360 / prizes.length : 0;

  const gradient = prizes.length
    ? `conic-gradient(${prizes
        .map((_, i) => `${SLICE_COLORS[i % SLICE_COLORS.length]} ${i * slice}deg ${(i + 1) * slice}deg`)
        .join(", ")})`
    : "hsl(var(--muted))";

  const handleSpin = async () => {
    if (spinning) return;
    if (left <= 0) { toast.error("No free spins left today. Come back tomorrow."); return; }
    setSpinning(true);
    setResult(null);
    const res = spinWheel();
    if (!res.ok || !res.win) { toast.error(res.error ?? "Spin failed"); setSpinning(false); return; }
    const idx = Math.max(0, prizes.findIndex((p) => p.label === res.win!.prizeLabel));
    const target = 360 * 6 - (idx * slice + slice / 2);
    setRotation((r) => r + (target - (r % 360)) + 360);
    await new Promise((r) => setTimeout(r, 4200));
    setResult(res.win);
    setOpen(true);
    setSpinning(false);
  };

  const won = result && result.kind !== "nothing";

  if (!enabled) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Spin &amp; Win</h1>
          <p className="text-sm text-muted-foreground">Free daily spins for cash, bonuses, gadgets and gold coins.</p>
        </div>
        <Badge variant="outline" className="border-primary/40 bg-primary/10 px-3 py-1.5 text-primary">
          {left} of {freeDailySpins} free spins left today
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="glass-card relative overflow-hidden p-4 sm:p-6 lg:col-span-2">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-col items-center">
            <div className="relative h-[min(76vw,300px)] w-[min(76vw,300px)] sm:h-[320px] sm:w-[320px] md:h-[360px] md:w-[360px]">
              <div className="absolute left-1/2 top-[-6px] z-20 -translate-x-1/2">
                <div className="h-0 w-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-primary drop-shadow" />
              </div>
              <div
                className="h-full w-full rounded-full border-[6px] border-primary/40 shadow-[0_0_60px_-15px_hsl(var(--primary))] transition-transform duration-[4000ms]"
                style={{ background: gradient, transform: `rotate(${rotation}deg)`, transitionTimingFunction: "cubic-bezier(0.15,0.9,0.2,1)" }}
              >
                {prizes.map((p, i) => (
                  <div
                    key={p.id}
                    className="absolute left-1/2 top-1/2 origin-left"
                    style={{ transform: `rotate(${i * slice + slice / 2}deg)` }}
                  >
                    <span className="ml-8 block w-24 truncate text-[11px] font-semibold text-background md:ml-12 md:w-32 md:text-xs">
                      {p.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="absolute left-1/2 top-1/2 z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-primary/40 bg-background shadow-xl md:h-24 md:w-24">
                <Sparkles className="h-7 w-7 text-primary" />
              </div>
            </div>

            <Button
              className="mt-6 h-10 px-6 gradient-primary text-primary-foreground"
              onClick={handleSpin}
              disabled={spinning || prizes.length === 0 || left <= 0}
            >
              <TicketPercent className="mr-2 h-4 w-4" />
              {spinning ? "Spinning…" : left <= 0 ? "No spins left today" : "SPIN NOW"}
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="glass-card p-5">
            <div className="mb-3 flex items-center gap-2 font-semibold"><Trophy className="h-4 w-4 text-primary" /> Prize pool</div>
            <div className="space-y-2">
              {prizes.map((p, i) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-border/40 p-2 text-sm">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }} />
                    {p.label}
                  </span>
                  <Badge variant="outline" className="text-xs">{p.weight}x</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="glass-card p-5">
            <div className="mb-3 font-semibold">My winnings</div>
            {wins.length === 0 ? (
              <div className="py-4 text-center text-sm text-muted-foreground">No spins yet. Try your luck!</div>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {wins.map((w) => (
                  <div key={w.id} className="flex items-center justify-between rounded-lg border border-border/40 p-2 text-sm">
                    <div className="flex items-center gap-2">
                      {w.kind === "cash" && <Coins className="h-4 w-4 text-success" />}
                      {w.kind === "item" && <Gift className="h-4 w-4 text-primary" />}
                      {w.kind === "bonus" && <TicketPercent className="h-4 w-4 text-warning" />}
                      {w.kind === "nothing" && <RotateCcw className="h-4 w-4 text-muted-foreground" />}
                      <span>{w.prizeLabel}</span>
                    </div>
                    {w.kind !== "nothing" && (
                      w.claimed
                        ? <Badge className="bg-success/20 text-success">Claimed</Badge>
                        : <Button size="sm" variant="outline" onClick={() => { const r = claimPrize(w.id); if (r.ok) toast.success("Prize claimed!"); }}>Claim</Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm text-center">
          {won ? (
            <div className="space-y-3 py-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary">
                <Trophy className="h-8 w-8 text-primary-foreground" />
              </div>
              <div className="font-[Space_Grotesk] text-2xl font-bold gradient-text">Congratulations!</div>
              <p className="text-sm text-muted-foreground">You won</p>
              <div className="text-xl font-semibold">{result?.prizeLabel}</div>
              {result && result.value > 0 && (result.kind === "cash" || result.kind === "bonus") && (
                <div className="text-sm text-muted-foreground">Worth {fmtUsd(result.value)}</div>
              )}
              <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
                if (!result) return;
                const r = claimPrize(result.id);
                if (r.ok) toast.success("Prize claimed!");
                setOpen(false);
              }}>
                <Gift className="mr-1.5 h-4 w-4" /> Claim prize
              </Button>
            </div>
          ) : (
            <div className="space-y-3 py-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                <RotateCcw className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="font-[Space_Grotesk] text-2xl font-bold">Try again!</div>
              <p className="text-sm text-muted-foreground">You didn&apos;t win this time. {left - 1 > 0 ? `You still have ${left - 1} spin(s) today.` : "Come back tomorrow for more free spins."}</p>
              <Button variant="outline" className="w-full" onClick={() => setOpen(false)}>Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
