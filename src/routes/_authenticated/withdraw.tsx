import { MyFundingRequests } from "@/components/my-funding-requests";
import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { WithdrawPanel } from "@/components/wallet-panels";

export const Route = createFileRoute("/_authenticated/withdraw")({
  head: () => ({ meta: [
    { title: "Withdraw Funds — VIET AI" },
    { name: "description", content: "Request a payout from your VIET AI balance to crypto, bank transfer, PayPal, Skrill or Western Union." },
    { property: "og:title", content: "Withdraw Funds — VIET AI" },
    { property: "og:description", content: "Cash out your VIET AI balance to your preferred payout method." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const wallet = useStore((s) => s.wallets[user.id]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Withdraw Funds</h1>
        <p className="text-sm text-muted-foreground">Available balance {fmtUsd(wallet?.balance ?? 0)}</p>
      </div>
      <Card className="glass-card max-w-xl p-6"><WithdrawPanel /></Card>
      <MyFundingRequests type="withdrawal" />
    </div>
  );
}
