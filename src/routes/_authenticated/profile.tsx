import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useStore } from "@/lib/store";
import { toast } from "sonner";
import { Camera, Crown, Lock } from "lucide-react";
import { CurrencyPreference } from "@/components/currency-preference";
import { accountTier } from "@/lib/account-tier";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [
    { title: "Profile Settings — VIET AI" },
    { name: "description", content: "Manage your VIET AI account, security and preferences." },
    { property: "og:title", content: "Profile — VIET AI" },
    { property: "og:description", content: "Manage your VIET AI profile." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function useTier(userId: string, createdAt: string) {
  const s = useStore();
  return useMemo(() => {
    const mine = <T extends { userId: string }>(a: T[]) => a.filter((x) => x.userId === userId);
    const deposits = mine(s.transactions).filter((t) => t.type === "deposit" && t.status === "approved").reduce((a, t) => a + t.amount, 0);
    const bots = mine(s.botActivations), copy = mine(s.copyPositions), mining = mine(s.miningContracts), inv = mine(s.investments), sig = mine(s.signalSubs), trades = mine(s.trades);
    const capital = bots.reduce((a, x) => a + x.invested, 0) + copy.reduce((a, x) => a + x.invested, 0) + mining.reduce((a, x) => a + x.invested, 0) + inv.reduce((a, x) => a + x.amount, 0);
    const services = [bots, copy, mining, inv, sig, trades].filter((a) => a.length > 0).length;
    const activeDays = Math.max(0, (Date.now() - new Date(createdAt).getTime()) / 86_400_000);
    return accountTier({ deposits, capital, services, activeDays });
  }, [s.transactions, s.botActivations, s.copyPositions, s.miningContracts, s.investments, s.signalSubs, s.trades, userId, createdAt]);
}

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const kycStatus = useStore((s) => s.kyc[user.id]?.status);
  const updateProfile = useStore((s) => s.updateProfile);
  const setAvatar = useStore((s) => s.setAvatar);
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [twoFA, setTwoFA] = useState(user.twoFA);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameLocked = user.verified && kycStatus === "verified";
  const { tier, next, score, progress } = useTier(user.id, (user as { createdAt?: string }).createdAt ?? new Date().toISOString());

  const onPick = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Choose an image file"); return; }
    if (file.size > 2_000_000) { toast.error("Image must be under 2MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { setAvatar(String(reader.result)); toast.success("Profile photo updated"); };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div><h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Profile Settings</h1><p className="text-sm text-muted-foreground">Update your personal details and security.</p></div>

      <Card className="glass-card flex flex-wrap items-center gap-5 p-6">
        <div className="relative">
          <Avatar className="h-20 w-20 border-2 border-primary/30">
            {user.avatar ? <AvatarImage src={user.avatar} alt={`${user.fullName} profile photo`} /> : null}
            <AvatarFallback className="text-lg font-bold">{user.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <button type="button" aria-label="Change profile photo" onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full gradient-primary text-primary-foreground shadow-lg">
            <Camera className="h-4 w-4" />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{user.fullName}</div>
          <div className="text-xs text-muted-foreground">{user.email}</div>
          <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${tier.gradient} px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-md`}>
            <Crown className="h-3.5 w-3.5" />{tier.name} Account
          </div>
          <div className="mt-3 max-w-xs">
            <div className="mb-1 flex justify-between text-[10px] uppercase tracking-widest text-muted-foreground">
              <span>Score {score}/100</span><span>{next ? `Next: ${next.name}` : "Top class"}</span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
      </Card>

      <Card className="glass-card p-6 space-y-4">
        <div>
          <Label className="flex items-center gap-1.5">Full Name {nameLocked && <Lock className="h-3 w-3 text-muted-foreground" />}</Label>
          <Input value={fullName} disabled={nameLocked} onChange={(e) => setFullName(e.target.value)} />
          {nameLocked && <p className="mt-1 text-xs text-muted-foreground">Your name is locked because your identity is verified.</p>}
        </div>
        <div><Label>Email</Label><Input value={user.email} disabled /></div>
        <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <label className="flex items-center justify-between rounded-lg border border-border/60 p-3"><div><div className="font-medium">Two-Factor Authentication</div><div className="text-xs text-muted-foreground">Adds an extra layer of security</div></div><Switch checked={twoFA} onCheckedChange={setTwoFA} /></label>
        <Button className="gradient-primary text-primary-foreground" onClick={() => { updateProfile({ fullName: nameLocked ? user.fullName : fullName, phone, twoFA }); toast.success("Profile updated"); }}>Save Changes</Button>
      </Card>
      <CurrencyPreference />
    </div>
  );
}
