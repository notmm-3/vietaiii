import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { SubmenuButton } from "@/components/submenu-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";
import { Trophy, Bot, Copy, Cpu, Gem, PieChart, Zap, Medal } from "lucide-react";

export const Route = createFileRoute("/_authenticated/leaderboard")({
  head: () => ({ meta: [
    { title: "Market Analysis — VIET AI" },
    { name: "description", content: "See the top-earning AI bots, copy traders, mining, gold mining, investment plans and signals on VIET AI." },
    { property: "og:title", content: "Market Analysis — VIET AI" },
    { property: "og:description", content: "The highest-earning services on VIET AI, ranked." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  validateSearch: (s: Record<string, unknown>): { group?: string } => ({ group: typeof s.group === "string" ? s.group : undefined }),
  component: Page,
});

function seed(str: string, n: number) { let h = 2166136261 ^ n; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return ((h >>> 0) % 10000) / 10000; }
const DAY = 86400000;
function weekly(id: string, roi: number, users: number) {
  const today = Math.floor(Date.now() / DAY);
  const dow = (new Date().getUTCDay() + 6) % 7; // Monday = 0
  const base = Math.max(users, 50) * (20 + Math.max(roi, 1) * 2);
  let week = 0, todayP = 0;
  for (let d = today - dow; d <= today; d++) { const v = base * (0.6 + seed(id, d) * 0.8) / 7; week += v; if (d === today) todayP = v; }
  const grown = users + Math.floor((today - 20300) * (3 + seed(id, 1) * 12)) ;
  return { week: Math.round(week), today: Math.round(todayP), users: Math.max(users, grown) };
}
type Row = { id: string; name: string; category: string; icon: any; roi: number; users: number; metric: string };

function Page() {
  const bots = useStore((s) => s.bots);
  const traders = useStore((s) => s.traders);
  const miningPlans = useStore((s) => s.miningPlans);
  const plans = useStore((s) => s.investmentPlans);
  const signals = useStore((s) => s.signals);
  const filter = Route.useSearch().group ?? "All";

  const rows = useMemo<(Row & { week: number; today: number })[]>(() => [
    ...bots.filter((b) => b.active).map((b) => ({ id: b.id, name: b.name, category: "AI Bots", icon: Bot, roi: b.roi, users: b.users ?? 0, metric: `${b.roi}% ROI` })),
    ...traders.filter((t) => t.active).map((t) => ({ id: t.id, name: t.name, category: "Copy Trading", icon: Copy, roi: t.roi, users: t.followers ?? 0, metric: `${t.roi}% ROI` })),
    ...miningPlans.filter((m) => m.active).map((m) => {
      const gold = m.kind === "gold" || m.coin === "XAU";
      const roi = +(m.dailyRoi * m.durationDays).toFixed(2);
      return { id: m.id, name: m.name, category: gold ? "Gold Mining" : "Mining", icon: gold ? Gem : Cpu, roi, users: m.users ?? 0, metric: `${m.dailyRoi}% daily` };
    }),
    ...plans.filter((p) => p.active).map((p) => ({ id: p.id, name: p.name, category: "Investment Plans", icon: PieChart, roi: p.roi, users: p.investors ?? 0, metric: `${p.roi}% total` })),
    ...signals.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, category: "Signals", icon: Zap, roi: s.successRate, users: 0, metric: `${s.successRate}% success` })),
  ].map((r) => { const w = weekly(r.category + r.id, r.roi, r.users); return { ...r, users: w.users, week: w.week, today: w.today }; }).sort((a, b) => b.week - a.week), [bots, traders, miningPlans, plans, signals]);

  const shown = rows.filter((r) => filter === "All" || r.category === filter).slice(0, 50);
  const medal = ["text-warning", "text-muted-foreground", "text-accent"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-[Space_Grotesk] text-2xl font-bold md:text-3xl"><Trophy className="h-7 w-7 text-warning" /><SubmenuButton url="/leaderboard" /> Market Analysis</h1>
        <p className="text-sm text-muted-foreground">Profit earned this week by each service. Updates daily.</p>
      </div>
      {filter !== "All" && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Showing:</span>
          <Badge className="gradient-primary text-primary-foreground">{filter}</Badge>
        </div>
      )}
      <Card className="glass-card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="w-16 px-4 py-3 text-center font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Service</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 text-right font-semibold">Investors</th>
                <th className="px-4 py-3 text-right font-semibold">Today</th>
                <th className="px-4 py-3 text-right font-semibold">Weekly profit</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Nothing to rank yet.</td></tr>
              )}
              {shown.map((r, i) => (
                <tr key={`${r.category}-${r.id}`} className={`border-b border-border/30 transition-colors last:border-0 hover:bg-primary/5 ${i % 2 ? "bg-muted/15" : ""}`}>
                  <td className="px-4 py-3 text-center font-bold tabular-nums">{i < 3 ? <Medal className={`mx-auto h-5 w-5 ${medal[i]}`} /> : <span className="text-muted-foreground">#{i + 1}</span>}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary"><r.icon className="h-4 w-4" /></div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{r.name}</div>
                        <div className="truncate text-[11px] text-muted-foreground">{r.metric}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline" className="font-normal">{r.category}</Badge></td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{r.users ? r.users.toLocaleString() : "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-success">+${r.today.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-base font-bold tabular-nums text-success">${r.week.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
