import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStore, computeWalletStats } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { isMemberTransaction, memberTransactionTitle, memberTransactionSource } from "@/lib/member-transactions";
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Wallet as WalletIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({ meta: [
    { title: "Wallet — VIET AI" },
    { name: "description", content: "Manage deposits, withdrawals, and internal transfers." },
    { property: "og:title", content: "Wallet — VIET AI" },
    { property: "og:description", content: "Manage your VIET AI wallet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser());
  const wallet = useStore((s) => user ? s.wallets[user.id] : undefined);
  const transactions = useStore((s) => s.transactions);
  const txs = transactions.filter((t) => t.userId === user?.id && isMemberTransaction(t));
  const navigate = useNavigate();
  const totalWithdrawal = useStore(s => computeWalletStats(s, user?.id ?? "", wallet).totalWithdrawal);

  const actions = [
    { to: "/deposit" as const, label: "Deposit", desc: "Fund your account with crypto", icon: ArrowDownToLine },
    { to: "/withdraw" as const, label: "Withdraw", desc: "Cash out to your preferred method", icon: ArrowUpFromLine },
    { to: "/transfer" as const, label: "Internal Transfer", desc: "Send funds to another member", icon: ArrowLeftRight },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Wallet</h1>
        <p className="text-sm text-muted-foreground">Deposit, withdraw, and transfer funds.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass-card p-4 md:col-span-2"><div className="flex items-center gap-3"><WalletIcon className="h-6 w-6 text-primary" /><div><div className="text-xs text-muted-foreground">Available Balance</div><div className="font-[Space_Grotesk] text-2xl font-bold gradient-text">{fmtUsd(wallet?.balance ?? 0)}</div></div></div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total Deposits</div><div className="mt-1 text-xl font-bold">{fmtUsd(wallet?.totalDeposit ?? 0)}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total Withdrawals</div><div className="mt-1 text-xl font-bold">{fmtUsd(totalWithdrawal)}</div></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {actions.map((a) => (
          <Card key={a.to} className="glass-card flex flex-col gap-3 p-5">
            <a.icon className="h-6 w-6 text-primary" />
            <div>
              <div className="font-semibold">{a.label}</div>
              <div className="text-xs text-muted-foreground">{a.desc}</div>
            </div>
            <Button className="mt-auto w-full gradient-primary text-primary-foreground" onClick={() => navigate({ to: a.to })}>
              Open {a.label}
            </Button>
          </Card>
        ))}
      </div>

      <Card className="glass-card p-6">
        <div className="mb-4 font-semibold">Transaction History</div>
        <div className="space-y-2">
          {txs.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">No transactions yet</div>}
          {txs.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div><div className="font-medium">{memberTransactionTitle(t)}</div><div className="text-xs text-muted-foreground">{memberTransactionSource(t) ? `${memberTransactionSource(t)} · ` : ""}{new Date(t.createdAt).toLocaleString()}</div></div>
              <div className="text-right"><div className="font-semibold">{fmtUsd(t.amount)}</div><Badge variant="outline" className={t.status === "approved" ? "text-success" : t.status === "rejected" ? "text-destructive" : "text-warning"}>{t.status}</Badge></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
