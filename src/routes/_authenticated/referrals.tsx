import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useStore } from "@/lib/store";
import { toast } from "sonner";
import { Users, Copy, Trophy, Gift, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/referrals")({
  head: () => ({ meta: [
    { title: "Referral Program — VIET AI" },
    { name: "description", content: "Earn up to 10% commission on referred trader activity and unlock tier rewards on VIET AI." },
    { property: "og:title", content: "Referrals — VIET AI" },
    { property: "og:description", content: "Earn up to 10% commission and unlock tier rewards." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function abbrevName(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => (p.length > 3 ? `${p.slice(0, 2).toUpperCase()}...` : p.toUpperCase()))
    .join(" ");
}

function abbrevEmail(email: string) {
  const [local, domain = ""] = email.split("@");
  const head = (local ?? "").slice(0, 2);
  return `${head}${"*".repeat(Math.max(2, (local?.length ?? 4) - 2))}@${domain}`;
}

const TIERS = [
  { name: "Bronze", min: 3, rate: 5, reward: 0 },
  { name: "Silver", min: 5, rate: 7, reward: 50 },
  { name: "Gold", min: 10, rate: 8.5, reward: 250 },
  { name: "Platinum", min: 25, rate: 10, reward: 1000 },
];

function Page() {
  const user = useStore((s) => s.currentUser());
  const wallet = useStore(s => user ? s.wallets[user.id] : undefined);
  const users = useStore((s) => s.users);
  const invited = users.filter((u) => u.referredBy && u.referredBy.toUpperCase() === user?.referralCode.toUpperCase());
  const active = invited.filter((u) => !u.suspended).length;
  const earned = wallet?.referralBalance ?? 0;
  const tier = TIERS.slice().reverse().find((t) => invited.length >= t.min) ?? { name: "Bronze", min: 3, rate: 5, reward: 0 };
  const nextTier = TIERS.find((t) => t.min > invited.length);
  const progress = nextTier ? Math.min(100, (invited.length / nextTier.min) * 100) : 100;
  const link = typeof window !== "undefined" ? `${window.location.origin}/?ref=${user?.referralCode ?? ""}` : `?ref=${user?.referralCode ?? ""}`;

  return (
    <div className="space-y-6">
      <div><h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Referral Program</h1><p className="text-sm text-muted-foreground">Earn commission and climb tiers for bigger rewards.</p></div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass-card p-5"><Users className="h-5 w-5 text-primary" /><div className="mt-2 text-xs text-muted-foreground">Total Referrals</div><div className="font-[Space_Grotesk] text-2xl font-bold">{invited.length}</div></Card>
        <Card className="glass-card p-5"><div className="text-xs text-muted-foreground">Active Referrals</div><div className="mt-1 font-[Space_Grotesk] text-2xl font-bold">{active}</div></Card>
        <Card className="glass-card p-5"><div className="text-xs text-muted-foreground">Total Earned</div><div className="mt-1 font-[Space_Grotesk] text-2xl font-bold gradient-text">${earned.toFixed(2)}</div></Card>
        <Card className="glass-card p-5"><div className="text-xs text-muted-foreground">Current Tier</div><div className="mt-1 font-[Space_Grotesk] text-2xl font-bold text-primary">{tier.name}</div></Card>
      </div>

      <Card className="glass-card p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 font-semibold"><Trophy className="h-5 w-5 text-primary" /> {tier.name} Tier</div>
          <Badge className="gradient-primary text-primary-foreground">{tier.rate}% commission</Badge>
        </div>
        <Progress value={progress} className="h-2" />
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>{invited.length} referrals</span>
          <span>{nextTier ? `Next tier: ${nextTier.name} at ${nextTier.min} referrals` : "Max tier reached"}</span>
        </div>
        {nextTier && (
          <div className="mt-3 text-xs text-muted-foreground">Reach {nextTier.name} to unlock <strong>${nextTier.reward} bonus</strong> and {nextTier.rate}% commission.</div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        {TIERS.map((t) => (
          <Card key={t.name} className={`glass-card p-4 ${t.name === tier.name ? "border-primary/40" : ""}`}>
            <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /><div className="font-semibold">{t.name}</div></div>
            <div className="mt-2 text-xs text-muted-foreground">{t.min}+ referrals</div>
            <div className="font-semibold">{t.rate}% commission</div>
            <div className="text-xs text-muted-foreground">${t.reward} bonus</div>
          </Card>
        ))}
      </div>

      <Card className="glass-card p-6">
        <div className="mb-3 font-semibold flex items-center gap-2"><Gift className="h-4 w-4 text-primary" /> Your Referral Link</div>
        <div className="flex flex-col gap-2 md:flex-row">
          <div className="flex-1 rounded-lg border border-border/60 bg-muted/30 p-3 font-mono text-sm break-all">{link}</div>
          <Button className="gradient-primary text-primary-foreground" onClick={() => { navigator.clipboard.writeText(link); toast.success("Link copied"); }}><Copy className="mr-1.5 h-4 w-4" /> Copy</Button>
        </div>
        <div className="mt-3 text-xs text-muted-foreground">Your code: <span className="font-mono font-semibold text-foreground">{user?.referralCode}</span></div>
      </Card>

      <Card className="glass-card p-6">
        <div className="mb-1 font-semibold">Invited Users</div>
        <p className="mb-4 text-xs text-muted-foreground">Names and emails are partially hidden to protect your referrals&apos; privacy.</p>
        {invited.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">You haven&apos;t invited anyone yet. Share your link to start earning.</div>}
        <div className="space-y-2">
          {invited.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
              <div>
                <div className="font-medium">{abbrevName(u.fullName)}</div>
                <div className="font-mono text-xs text-muted-foreground">{abbrevEmail(u.email)}</div>
              </div>
              <div className="text-xs text-muted-foreground">Joined {new Date(u.createdAt).toLocaleDateString()}</div>
              <Badge variant="outline" className={u.suspended ? "text-destructive" : "text-success"}>{u.suspended ? "suspended" : "active"}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
