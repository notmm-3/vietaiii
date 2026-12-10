import { MyFundingRequests } from "@/components/my-funding-requests";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownToLine, Vault } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DepositAddressPanel } from "@/components/deposit-address-panel";
import { Web3ToTradingPanel } from "@/components/wallet-panels";

export const Route = createFileRoute("/_authenticated/deposit")({
  head: () => ({ meta: [
    { title: "Deposit Funds — VIET AI" },
    { name: "description", content: "Fund your VIET AI trading account with crypto. Pick a coin and network and get a dedicated deposit address with a QR code." },
    { property: "og:title", content: "Deposit Funds — VIET AI" },
    { property: "og:description", content: "Fund your VIET AI trading account with crypto in seconds." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Page,
});

function Page() {
  const [method, setMethod] = useState<"crypto" | "vault">("crypto");
  const opts = [
    { id: "crypto" as const, label: "Crypto deposit", desc: "Send crypto to a deposit address", icon: ArrowDownToLine },
    { id: "vault" as const, label: "Crypto Vault", desc: "Pay with tokens in your vault", icon: Vault },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Deposit Funds</h1>
        <p className="text-sm text-muted-foreground">Choose a payment method to fund your account.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {opts.map((o) => (
          <button key={o.id} onClick={() => setMethod(o.id)}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${method === o.id ? "border-primary bg-primary/10" : "border-border/60 hover:border-primary/50"}`}>
            <o.icon className="h-5 w-5 text-primary" />
            <div><div className="font-semibold">{o.label}</div><div className="text-xs text-muted-foreground">{o.desc}</div></div>
          </button>
        ))}
      </div>
      <Card className="glass-card p-6">
        {method === "crypto" ? <DepositAddressPanel /> : <Web3ToTradingPanel />}
      </Card>
      <MyFundingRequests type="deposit" />
    </div>
  );
}
