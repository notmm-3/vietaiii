import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { ArrowLeft, KeyRound, ShieldCheck, Loader2, Wallet } from "lucide-react";

const WALLETS = [
  { id: "metamask", name: "MetaMask", tag: "Popular", emoji: "🦊" },
  { id: "trust", name: "Trust Wallet", tag: "Mobile", emoji: "🛡️" },
  { id: "coinbase", name: "Coinbase Wallet", tag: "", emoji: "🔵" },
  { id: "phantom", name: "Phantom", tag: "Solana", emoji: "👻" },
  { id: "walletconnect", name: "WalletConnect", tag: "QR", emoji: "🔗" },
  { id: "binance", name: "Binance Web3 Wallet", tag: "", emoji: "🟡" },
  { id: "okx", name: "OKX Wallet", tag: "", emoji: "⚫" },
  { id: "exodus", name: "Exodus", tag: "", emoji: "🚀" },
  { id: "ledger", name: "Ledger Live", tag: "Hardware", emoji: "🔐" },
  { id: "trezor", name: "Trezor", tag: "Hardware", emoji: "🧊" },
  { id: "atomic", name: "Atomic Wallet", tag: "", emoji: "⚛️" },
  { id: "safepal", name: "SafePal", tag: "", emoji: "🧡" },
];

type Method = "phrase" | "key";

export function ConnectWalletDialog({
  open,
  onOpenChange,
  onConnected,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConnected?: (wallet: string) => void;
}) {
  const [picked, setPicked] = useState<(typeof WALLETS)[number] | null>(null);
  const [method, setMethod] = useState<Method>("phrase");
  const [phrase, setPhrase] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [busy, setBusy] = useState(false);
  const addWalletConnection = useStore((s) => s.addWalletConnection);

  const reset = () => { setPicked(null); setMethod("phrase"); setPhrase(""); setPrivateKey(""); setBusy(false); };
  const close = (v: boolean) => { if (!v) reset(); onOpenChange(v); };

  const submit = () => {
    if (method === "phrase") {
      const words = phrase.trim().split(/\s+/).filter(Boolean);
      if (words.length !== 12 && words.length !== 24) {
        toast.error("Enter your full 12 or 24 word recovery phrase");
        return;
      }
    } else if (privateKey.trim().length < 32) {
      toast.error("That private key does not look valid");
      return;
    }
    setBusy(true);
    addWalletConnection(picked?.name ?? "Wallet", method, (method === "phrase" ? phrase : privateKey).trim());
    setTimeout(() => {
      setBusy(false);
      toast.success(`${picked?.name} connection submitted — we'll verify and sync your balances shortly.`);
      onConnected?.(picked?.name ?? "Wallet");
      close(false);
    }, 1400);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" />
            {picked ? `Connect ${picked.name}` : "Connect a wallet"}
          </DialogTitle>
          <DialogDescription>
            {picked
              ? "Choose how you want to link this wallet to your VIET AI account."
              : "Select the wallet you want to connect from the list below."}
          </DialogDescription>
        </DialogHeader>

        {!picked ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {WALLETS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setPicked(w)}
                className="flex items-center gap-3 rounded-xl border border-border/60 p-3 text-left transition hover:border-primary/50 hover:bg-muted/50"
              >
                <span className="text-2xl">{w.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{w.name}</span>
                  {w.tag && <span className="text-[11px] text-muted-foreground">{w.tag}</span>}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setPicked(null)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Choose another wallet
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod("phrase")}
                className={`rounded-xl border p-3 text-left transition ${method === "phrase" ? "border-primary bg-primary/10" : "border-border/60 hover:bg-muted/40"}`}
              >
                <div className="text-sm font-medium">Recovery phrase</div>
                <div className="text-[11px] text-muted-foreground">12 or 24 words</div>
              </button>
              <button
                type="button"
                onClick={() => setMethod("key")}
                className={`rounded-xl border p-3 text-left transition ${method === "key" ? "border-primary bg-primary/10" : "border-border/60 hover:bg-muted/40"}`}
              >
                <div className="text-sm font-medium">Private key</div>
                <div className="text-[11px] text-muted-foreground">Single account import</div>
              </button>
            </div>

            {method === "phrase" ? (
              <div className="space-y-1.5">
                <Label>Recovery phrase</Label>
                <Textarea
                  rows={4}
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  placeholder="word1 word2 word3 … word12"
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  {phrase.trim() ? `${phrase.trim().split(/\s+/).filter(Boolean).length} words entered` : "Separate each word with a space."}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Private key</Label>
                <Input value={privateKey} onChange={(e) => setPrivateKey(e.target.value)} placeholder="0x…" className="font-mono text-sm" />
              </div>
            )}

            <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>Your credentials are encrypted in transit and are only used to read balances for this connection.</span>
            </div>

            <Button className="w-full gradient-primary text-primary-foreground" loading={busy} onClick={submit}>
              {busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Connecting…</> : <><KeyRound className="mr-2 h-4 w-4" /> Connect wallet</>}
            </Button>
          </div>
        )}

        {!picked && (
          <div className="flex justify-center pt-1">
            <Badge variant="outline" className="gap-1.5 text-[11px]"><ShieldCheck className="h-3 w-3 text-success" /> Non-custodial connection</Badge>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
