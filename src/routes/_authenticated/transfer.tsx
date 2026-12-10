import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { TransferPanel } from "@/components/wallet-panels";

export const Route = createFileRoute("/_authenticated/transfer")({
  head: () => ({ meta: [
    { title: "Internal Transfer — VIET AI" },
    { name: "description", content: "Send funds instantly to another VIET AI member by email. The sender covers the processing fee." },
    { property: "og:title", content: "Internal Transfer — VIET AI" },
    { property: "og:description", content: "Move money instantly between VIET AI accounts." },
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
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Internal Transfer</h1>
        <p className="text-sm text-muted-foreground">Available balance {fmtUsd(wallet?.balance ?? 0)}</p>
      </div>
      <Card className="glass-card max-w-xl space-y-4 p-6"><TransferPanel /></Card>
    </div>
  );
}
