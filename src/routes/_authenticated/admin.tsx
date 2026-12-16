import { FundingRequestTable } from "@/components/funding-request-table";
import { isAddressActivity } from "@/lib/funding-kind";
import { CryptoFundingTable } from "@/components/crypto-funding-table";
import { adminListDeletedUsers, adminRestoreUser, cloudDeleteUser, cloudSettleTransaction } from "@/lib/cloud.functions";
import { refreshCloud } from "@/lib/cloud";
import { AdminBalanceEditor } from "@/components/admin-balance-editor";
import { isCloudId } from "@/lib/cloud-bridge";
import { ActivityFeed } from "@/components/activity-feed";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AdminSupportInbox } from "@/components/admin-support-inbox";
import { useEffect, useState, type ReactElement } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { loadCloudReviews } from "@/lib/reviews-cloud";
import { useStore, computeWalletStats, COINS, COIN_RATES, COIN_CATALOG, ALL_NETWORKS, ALL_SERVICE_KEYS, DEFAULT_TX_TYPES, PROFIT_SOURCES, ACCOUNT_RESTRICTED_MESSAGE, type FeatureKey, type LoanRatePeriod, type CryptoTx, type ServiceAccessKey, type User, type MarketServiceCategory, type MarketServiceItem, LOAN_PERIOD_DAYS } from "@/lib/store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { fmtUsd } from "@/lib/prices";
import { toast } from "sonner";
import { Users, Bot, Zap, Copy, Receipt, Bell, ShieldCheck, ShieldOff, Plus, Trash2, Cpu, Star, Sparkles, PieChart, ArrowDownUp, Settings, Fingerprint, TicketPercent, Banknote, MessagesSquare, Wallet, QrCode, Power, LogIn, Plug, Link2, Mail, Send, Gift, Loader2, ChevronDown, ChevronUp, Phone, TrendingUp, Pause, Play, Lock, Unplug, Check, Newspaper, CandlestickChart, Ban } from "lucide-react";
import { AdminRightsTab, AutoTradeTab } from "@/components/admin-control";
import { MenuTagsTab } from "@/components/admin-menu-tags";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmailTemplatesTab } from "@/components/admin-email-templates";
import { SendEmailTab } from "@/components/admin-send-email";
import { ClaimFundsTab } from "@/components/admin-claim-funds";
import { AdminKycTab } from "@/components/admin-kyc";
import { WelcomeBonusTab } from "@/components/admin-welcome-bonus";
import { TopStoriesTab } from "@/components/admin-top-stories";
import { NewslettersTab } from "@/components/admin-newsletters";
import { ExchangeRatesTab } from "@/components/admin-exchange-rates";
import { AdminSearch } from "@/components/admin-search";
import {
  DEFAULT_ADMIN_NOTIFICATIONS,
  getAdminNotificationSettings,
  getContactInfo,
  getServiceLimit,
  saveAdminNotificationSettings,
  saveContactInfo,
  saveServiceLimit,
  type AdminNotificationConfig,
} from "@/lib/admin-control.functions";
import { AgentsTab } from "@/components/admin-agents";
import { AccountNoticesTab } from "@/components/admin-account-notices";
import { AccountAvailabilityButton } from "@/components/account-availability";
import { PaymentLinksTab } from "@/components/payment-page-composer";
import { useServerFn } from "@tanstack/react-start";
import { getTransferFees, saveTransferFees } from "@/lib/transfers.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [
    { title: "Admin Panel — VIET AI" },
    { name: "description", content: "Administrative control center for VIET AI." },
    { property: "og:title", content: "Admin — VIET AI" },
    { property: "og:description", content: "Manage users, bots, signals and transactions." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Admin,
});

function Admin() {
  const user = useStore((s) => s.currentUser());
  const navigate = useNavigate();
  useEffect(() => { if (user && user.role !== "admin") navigate({ to: "/dashboard" }); }, [user, navigate]);
  if (!user || user.role !== "admin") return null;

  return <AdminConsole />;
}

const SECTIONS: { group: string; items: { id: string; label: string; icon: any; render: () => ReactElement }[] }[] = [
  { group: "People", items: [
    { id: "users", label: "Users", icon: Users, render: () => <UsersTab /> },
    { id: "deleted-users", label: "Deleted Accounts", icon: Trash2, render: () => <DeletedUsersTab /> },
    { id: "admins", label: "Admin Rights", icon: ShieldCheck, render: () => <AdminRightsTab /> },
    { id: "agents", label: "Agents & Permissions", icon: Users, render: () => <AgentsTab /> },
    { id: "autotrade", label: "Auto Trade AI", icon: Sparkles, render: () => <AutoTradeTab /> },
    { id: "menutags", label: "Menu Tags", icon: Sparkles, render: () => <MenuTagsTab /> },
    { id: "kyc", label: "KYC Verification", icon: Fingerprint, render: () => <AdminKycTab /> },
    { id: "connections", label: "Connected Wallets", icon: Link2, render: () => <ConnectionsTab /> },
  ]},
  { group: "Money", items: [
    { id: "funds", label: "Deposits & Withdrawals", icon: ArrowDownUp, render: () => <FundsTab /> },
    { id: "claimfunds", label: "Claim Funds", icon: Gift, render: () => <ClaimFundsTab /> },
    { id: "welcomebonus", label: "Welcome Bonus", icon: Gift, render: () => <WelcomeBonusTab /> },
    { id: "topstories", label: "Top Stories", icon: Gift, render: () => <TopStoriesTab /> },
    { id: "fxrates", label: "Exchange Rates", icon: Banknote, render: () => <ExchangeRatesTab /> },
    { id: "txs", label: "Transactions", icon: Receipt, render: () => <TxsTab /> },
    { id: "loans", label: "Loans", icon: Banknote, render: () => <LoansTab /> },
    { id: "payments", label: "Payment Methods", icon: Wallet, render: () => <PaymentsTab /> },
    { id: "paymentlinks", label: "Payment Links", icon: Link2, render: () => <PaymentLinksTab /> },
  ]},
  { group: "Products", items: [
    { id: "plans", label: "Investment Plans", icon: PieChart, render: () => <PlansTab /> },
    { id: "bots", label: "AI Bots", icon: Bot, render: () => <BotsTab /> },
    { id: "signals", label: "Premium Signals", icon: Zap, render: () => <SignalsTab /> },
    { id: "traders", label: "Copy Traders", icon: Copy, render: () => <TradersTab /> },
    { id: "mirror-market", label: "Mirror Market", icon: CandlestickChart, render: () => <MirrorMarketAdminTab /> },
    { id: "mining", label: "Mining & Gold", icon: Cpu, render: () => <MiningTab /> },
  ]},
  { group: "Engagement", items: [
    { id: "spin", label: "Spin & Win", icon: TicketPercent, render: () => <SpinTab /> },
    { id: "reviews", label: "Reviews", icon: Star, render: () => <ReviewsTab /> },
    { id: "newsletters", label: "Newsletters", icon: Newspaper, render: () => <NewslettersTab /> },
    { id: "notifs", label: "Notifications", icon: Bell, render: () => <NotifsTab /> },
    { id: "activity", label: "Account Activity", icon: MessagesSquare, render: () => <ActivityFeed all /> },
    { id: "support", label: "Support Inbox", icon: MessagesSquare, render: () => <><AdminSupportInbox /><div className="mt-6 text-sm font-semibold text-muted-foreground">Support tickets (this device)</div><SupportTab /></> },
  ]},
  { group: "System", items: [
    { id: "generators", label: "Bulk Generators", icon: Sparkles, render: () => <GeneratorsTab /> },
    { id: "emails", label: "Email Templates", icon: Mail, render: () => <EmailTemplatesTab /> },
    { id: "automated", label: "Automated Messages", icon: Mail, render: () => <AccountNoticesTab /> },
    { id: "sendmail", label: "Send Email", icon: Send, render: () => <SendEmailTab /> },
    { id: "settings", label: "Settings", icon: Settings, render: () => <SettingsTab /> },
  ]},
];

function AdminConsole() {
  useEffect(() => { void loadCloudReviews(); }, []);
  const mirrorMarketName = useStore((s) => s.settings.mirrorMarketName?.trim() || "Mirror Market");
  const sectionsForUi = SECTIONS.map((g) => ({
    ...g,
    items: g.items.map((i) => (i.id === "mirror-market" ? { ...i, label: mirrorMarketName } : i)),
  }));
  const flat = sectionsForUi.flatMap((g) => g.items);
  const [active, setActive] = useState(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab === "another-market") return "mirror-market";
      if (tab && SECTIONS.some((g) => g.items.some((i) => i.id === tab))) return tab;
    }
    return "users";
  });
  const current = flat.find((i) => i.id === active) ?? flat[0]!;

  return (
    <div className="space-y-6">
      <AdminSearch sections={flat.map((i) => ({ id: i.id, label: i.label }))} onSection={setActive} />
      <StatsRow />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Mobile section picker */}
        <div className="lg:hidden">
          <Select value={active} onValueChange={setActive}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {flat.map((i) => <SelectItem key={i.id} value={i.id}>{i.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {/* Desktop nav */}
        <nav className="hidden space-y-5 lg:block">
          {sectionsForUi.map((g) => (
            <div key={g.group}>
              <div className="px-2 pb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">{g.group}</div>
              <div className="space-y-1">
                {g.items.map((i) => (
                  <button
                    key={i.id}
                    onClick={() => setActive(i.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${active === i.id ? "gradient-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-muted"}`}
                  >
                    <i.icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{i.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <section className="min-w-0 space-y-4">
          <h1 className="font-[Space_Grotesk] text-xl font-bold md:text-2xl">{current.label}</h1>
          {current.render()}
        </section>
      </div>
    </div>
  );
}

function SupportTab() {
  const messages = useStore((s) => s.supportMessages);
  const reply = useStore((s) => s.replySupportMessage);
  const remove = useStore((s) => s.deleteSupportMessage);
  const closeChat = useStore((s) => s.closeSupportChat);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (messages.length === 0) {
    return <Card className="glass-card p-8 text-center text-sm text-muted-foreground">No messages yet. Tickets and live-chat messages from users appear here.</Card>;
  }

  return (
    <div className="space-y-3">
      {messages.map((m) => (
        <Card key={m.id} className="glass-card space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="font-semibold">{m.name}</div>
            <span className="text-xs text-muted-foreground">{m.email}</span>
            <Badge variant="outline">{m.channel}</Badge>
            <Badge variant="outline" className={m.status === "answered" ? "text-success" : m.status === "closed" ? "text-muted-foreground" : "text-warning"}>{m.status}</Badge>
            <span className="ml-auto text-xs text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</span>
          </div>
          <div>
            <div className="text-sm font-medium">{m.subject}</div>
            <div className="text-sm text-muted-foreground">{m.body}</div>
          </div>
          {m.aiReply && (
            <div className="rounded-md border border-primary/30 bg-primary/5 p-2 text-sm">
              <span className="font-medium text-primary">AI assistant replied:</span> {m.aiReply}
            </div>
          )}
          {m.reply && <div className="rounded-md bg-muted/50 p-2 text-sm"><span className="font-medium">Your reply:</span> {m.reply}</div>}
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
              <Label>Reply</Label>
              <Textarea rows={2} value={drafts[m.id] ?? ""} onChange={(e) => setDrafts({ ...drafts, [m.id]: e.target.value })} placeholder={`Reply to ${m.email}`} />
            </div>
            <Button
              size="sm"
              onClick={() => {
                const text = (drafts[m.id] ?? "").trim();
                if (!text) { toast.error("Write a reply first"); return; }
                reply(m.id, text);
                setDrafts({ ...drafts, [m.id]: "" });
                toast.success(`Reply sent to ${m.email}`);
              }}
              className="gradient-primary text-primary-foreground"
            >
              Send reply
            </Button>
            {m.channel === "chat" && m.chatId && m.status !== "closed" && (
              <Button size="sm" variant="outline" onClick={() => { if (!window.confirm("Close this chat? The visitor's chat history will be cleared.")) return; closeChat(m.chatId!); toast.success("Chat closed"); }}>Close chat</Button>
            )}
            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; remove(m.id); }} aria-label="Delete message"><Trash2 className="h-4 w-4" /></Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function StatsRow() {
  const allUsers = useStore((s) => s.users);
  const wallets = useStore((s) => s.wallets);
  const txs = useStore((s) => s.transactions);
  const users = allUsers.filter((u) => u.role === "user" && isCloudId(u.id));
  const totalBalance = users.reduce((s, u) => s + (wallets[u.id]?.balance ?? 0), 0);
  const pending = txs.filter((t) => t.status === "pending").length;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Card className="glass-card p-3.5 sm:p-4"><div className="text-xs text-muted-foreground">Total Users</div><div className="mt-1 font-[Space_Grotesk] text-xl font-bold sm:text-2xl">{users.length}</div></Card>
      <Card className="glass-card p-3.5 sm:p-4"><div className="text-xs text-muted-foreground">Assets Under Management</div><div className="mt-1 break-words font-[Space_Grotesk] text-xl font-bold gradient-text sm:text-2xl">{fmtUsd(totalBalance)}</div></Card>
      <Card className="glass-card p-3.5 sm:p-4"><div className="text-xs text-muted-foreground">Pending Transactions</div><div className="mt-1 font-[Space_Grotesk] text-xl font-bold text-warning sm:text-2xl">{pending}</div></Card>
      <Card className="glass-card p-3.5 sm:p-4"><div className="text-xs text-muted-foreground">Total Transactions</div><div className="mt-1 font-[Space_Grotesk] text-xl font-bold sm:text-2xl">{txs.length}</div></Card>
    </div>
  );
}

function ServiceStatusActions({
  kind,
  id,
  active,
  paused,
  label,
}: {
  kind: "bot" | "copy" | "mining" | "investment" | "signal";
  id: string;
  active: boolean;
  paused?: boolean;
  label: string;
}) {
  const pauseServiceItem = useStore((s) => s.pauseServiceItem);
  const disconnectServiceItem = useStore((s) => s.disconnectServiceItem);
  const reconnectServiceItem = useStore((s) => s.reconnectServiceItem);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  if (!active) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className="border-border/70 text-muted-foreground">
          Disconnected
        </Badge>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 border-primary/40 px-2 text-xs text-primary hover:bg-primary/10"
          onClick={() => {
            const res = reconnectServiceItem(kind, id);
            if (!res.ok) {
              toast.error(res.error ?? "Could not reconnect service");
            } else {
              toast.success(
                res.debited && res.debited > 0
                  ? `${label} reconnected (${fmtUsd(res.debited)} staked from balance)`
                  : `${label} reconnected`,
              );
            }
          }}
        >
          <Plug className="mr-1 h-3 w-3" /> Reconnect
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge
        variant="outline"
        className={
          paused
            ? "border-warning/40 bg-warning/10 text-warning"
            : "border-success/40 bg-success/10 text-success"
        }
      >
        {paused ? "Paused" : "Active"}
      </Badge>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 px-2 text-xs"
        onClick={() => {
          pauseServiceItem(kind, id, !paused);
          toast.success(`${label} ${paused ? "enabled" : "paused"}`);
        }}
      >
        {paused ? (
          <>
            <Play className="mr-1 h-3 w-3 text-success" /> Enable
          </>
        ) : (
          <>
            <Pause className="mr-1 h-3 w-3 text-warning" /> Pause
          </>
        )}
      </Button>
      {confirmDisconnect ? (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="destructive"
            className="h-7 px-2 text-xs"
            onClick={() => {
              disconnectServiceItem(kind, id);
              setConfirmDisconnect(false);
              toast.success(`${label} disconnected (can be reconnected anytime)`);
            }}
          >
            Confirm
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-1.5 text-xs text-muted-foreground"
            onClick={() => setConfirmDisconnect(false)}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10"
          onClick={() => setConfirmDisconnect(true)}
        >
          <Unplug className="mr-1 h-3 w-3" /> Disconnect
        </Button>
      )}
    </div>
  );
}

function ServiceAccessButton({ user }: { user: User }) {
  const setUserServiceAccess = useStore((s) => s.setUserServiceAccess);
  const setUserServiceReason = useStore((s) => s.setUserServiceReason);
  const botActivations = useStore((s) => s.botActivations);
  const copyPositions = useStore((s) => s.copyPositions);
  const marketPositions = useStore((s) => s.marketPositions) ?? [];
  const miningContracts = useStore((s) => s.miningContracts);
  const miningPlans = useStore((s) => s.miningPlans);
  const investments = useStore((s) => s.investments);
  const signalSubs = useStore((s) => s.signalSubs);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(user.serviceBlockedReason ?? "");
  const disabledSet = new Set<ServiceAccessKey>(user.disabledServices ?? []);

  useEffect(() => {
    setReason(user.serviceBlockedReason ?? "");
  }, [user.serviceBlockedReason]);

  const goldPlanIds = new Set(miningPlans.filter((p) => p.kind === "gold").map((p) => p.id));
  const isConnected = (key: ServiceAccessKey): boolean => {
    switch (key) {
      case "aiBots":
        return botActivations.some((a) => a.userId === user.id && a.active);
      case "copyTrading":
        return copyPositions.some((p) => p.userId === user.id && p.active);
      case "anotherMarket":
        return marketPositions.some((p) => p.userId === user.id && p.active);
      case "mining":
        return miningContracts.some((c) => c.userId === user.id && c.active && !goldPlanIds.has(c.planId));
      case "goldMining":
        return miningContracts.some((c) => c.userId === user.id && c.active && goldPlanIds.has(c.planId));
      case "investmentPlans":
        return investments.some((iv) => iv.userId === user.id && iv.active);
      case "signals":
        return signalSubs.some((s) => s.userId === user.id && s.active);
      default:
        return false;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className={disabledSet.size > 0 ? "border-warning/40 text-warning hover:bg-warning/10" : ""}>
          <Lock className="mr-1.5 h-3.5 w-3.5" />
          Service Access
          {disabledSet.size > 0 && (
            <Badge className="ml-1.5 bg-warning/20 text-warning px-1.5 py-0 text-[10px]">
              {disabledSet.size} off
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Service Access — {user.fullName}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          Control which services {user.email} can use, including connected services. Blocked services show a restriction popup whenever the member tries to open or interact with them.
        </p>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            className="border-success/40 text-success hover:bg-success/10"
            onClick={() => {
              setUserServiceAccess(user.id, "all", true);
              toast.success(`All services enabled for ${user.fullName}`);
            }}
          >
            Enable All
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="border-destructive/40 text-destructive hover:bg-destructive/10"
            onClick={() => {
              setUserServiceAccess(user.id, "all", false, reason);
              toast.success(`All services blocked for ${user.fullName}`);
            }}
          >
            Block All
          </Button>
        </div>

        <div className="space-y-2">
          {ALL_SERVICE_KEYS.map((svc) => {
            const enabled = !disabledSet.has(svc.key);
            const connected = isConnected(svc.key);
            const svcLabel =
              svc.key === "anotherMarket"
                ? useStore.getState().settings.mirrorMarketName?.trim() || svc.label
                : svc.label;
            return (
              <label
                key={svc.key}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/50 p-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <span>{svcLabel}</span>
                    {connected && (
                      <Badge variant="outline" className="border-primary/40 bg-primary/10 px-1.5 py-0 text-[10px] text-primary">
                        Connected
                      </Badge>
                    )}
                    {!enabled && (
                      <Badge variant="outline" className="border-destructive/40 bg-destructive/10 px-1.5 py-0 text-[10px] text-destructive">
                        Blocked
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {enabled ? "User can access and operate" : "Blocked — popup shown on visit or connected action"}
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(v) => {
                    setUserServiceAccess(user.id, svc.key, v, reason);
                    toast.success(`${svcLabel} ${v ? "enabled" : "blocked"} for ${user.fullName}`);
                  }}
                />
              </label>
            );
          })}
        </div>

        <div className="space-y-2 border-t border-border/50 pt-3">
          <Label className="text-xs">Optional Admin Note (shown beneath the blocked message)</Label>
          <Textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional extra guidance shown below the default blocked popup message."
          />
          <Button
            size="sm"
            className="gradient-primary text-primary-foreground"
            onClick={() => {
              setUserServiceReason(user.id, reason.trim());
              toast.success("Restriction note updated");
            }}
          >
            Save Restriction Note
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type InspectorServiceTab =
  | "all"
  | "bots"
  | "copy"
  | "anotherMarket"
  | "mining"
  | "plans"
  | "signals";

const INSPECTOR_TO_SERVICE_KEY: Record<Exclude<InspectorServiceTab, "all">, ServiceAccessKey> = {
  bots: "aiBots",
  copy: "copyTrading",
  anotherMarket: "anotherMarket",
  mining: "mining",
  plans: "investmentPlans",
  signals: "signals",
};

function UserInvestmentsInspector({
  userId,
  expanded,
  onExpandedChange,
  serviceTab,
  onServiceTabChange,
}: {
  userId: string;
  expanded: boolean;
  onExpandedChange: (next: boolean) => void;
  serviceTab: InspectorServiceTab;
  onServiceTabChange: (tab: InspectorServiceTab) => void;
}) {
  const [openGroups, setOpenGroups] = useState<Record<Exclude<InspectorServiceTab, "all">, boolean>>({
    bots: true,
    copy: true,
    anotherMarket: true,
    mining: true,
    plans: true,
    signals: true,
  });

  const targetUser = useStore((s) => s.users.find((u) => u.id === userId));
  const setUserServiceAccess = useStore((s) => s.setUserServiceAccess);
  const pauseAnotherMarketPosition = useStore((s) => s.pauseAnotherMarketPosition);
  const adminCloseAnotherMarketPosition = useStore((s) => s.adminCloseAnotherMarketPosition);
  const botActivations = useStore((s) => s.botActivations).filter((a) => a.userId === userId);
  const copyPositions = useStore((s) => s.copyPositions).filter((p) => p.userId === userId);
  const marketPositions = (useStore((s) => s.marketPositions) ?? []).filter((p) => p.userId === userId);
  const miningContracts = useStore((s) => s.miningContracts).filter((c) => c.userId === userId);
  const investments = useStore((s) => s.investments).filter((iv) => iv.userId === userId);
  const signalSubs = useStore((s) => s.signalSubs).filter((sub) => sub.userId === userId);
  const bots = useStore((s) => s.bots);
  const traders = useStore((s) => s.traders);
  const marketServices = useStore((s) => s.marketServices) ?? [];
  const miningPlans = useStore((s) => s.miningPlans);
  const investmentPlans = useStore((s) => s.investmentPlans);
  const signals = useStore((s) => s.signals);
  const disabledSet = new Set<ServiceAccessKey>(targetUser?.disabledServices ?? []);

  const activeCount =
    botActivations.filter((a) => a.active).length +
    copyPositions.filter((p) => p.active).length +
    marketPositions.filter((p) => p.active).length +
    miningContracts.filter((c) => c.active).length +
    investments.filter((i) => i.active).length +
    signalSubs.filter((s) => s.active).length;
  const totalCount =
    botActivations.length +
    copyPositions.length +
    marketPositions.length +
    miningContracts.length +
    investments.length +
    signalSubs.length;

  const tabs: {
    key: InspectorServiceTab;
    label: string;
    total: number;
    active: number;
  }[] = [
    { key: "all", label: "All Services", total: totalCount, active: activeCount },
    {
      key: "bots",
      label: "AI Bots",
      total: botActivations.length,
      active: botActivations.filter((a) => a.active).length,
    },
    {
      key: "copy",
      label: "Copy Trading",
      total: copyPositions.length,
      active: copyPositions.filter((p) => p.active).length,
    },
    {
      key: "anotherMarket",
      label: useStore.getState().settings.mirrorMarketName?.trim() || "Mirror Market",
      total: marketPositions.length,
      active: marketPositions.filter((p) => p.active).length,
    },
    {
      key: "mining",
      label: "Mining & Gold",
      total: miningContracts.length,
      active: miningContracts.filter((c) => c.active).length,
    },
    {
      key: "plans",
      label: "Investment Plans",
      total: investments.length,
      active: investments.filter((i) => i.active).length,
    },
    {
      key: "signals",
      label: "Signals",
      total: signalSubs.length,
      active: signalSubs.filter((s) => s.active).length,
    },
  ];

  const toggleGroup = (key: Exclude<InspectorServiceTab, "all">) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const setAllGroups = (open: boolean) =>
    setOpenGroups({
      bots: open,
      copy: open,
      anotherMarket: open,
      mining: open,
      plans: open,
      signals: open,
    });

  const anyGroupCollapsed = Object.values(openGroups).some((v) => !v);

  const selectService = (key: InspectorServiceTab) => {
    onServiceTabChange(key);
    if (!expanded) onExpandedChange(true);
    if (key !== "all") {
      setOpenGroups((prev) => ({ ...prev, [key]: true }));
    }
  };

  const showGroup = (key: Exclude<InspectorServiceTab, "all">, count: number) => {
    if (serviceTab === "all") return count > 0;
    return serviceTab === key;
  };

  const renderSectionHeader = (
    key: Exclude<InspectorServiceTab, "all">,
    title: string,
    total: number,
    active: number,
  ) => {
    const isOpen = serviceTab !== "all" || openGroups[key];
    const svcKey = INSPECTOR_TO_SERVICE_KEY[key];
    const isBlocked = disabledSet.has(svcKey);
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/30 px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => {
            if (serviceTab === "all") toggleGroup(key);
            else onServiceTabChange("all");
          }}
          className="flex min-w-0 flex-1 items-center gap-2 text-left transition-colors hover:opacity-85"
        >
          <span className="text-xs font-semibold text-foreground">{title}</span>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {active} active · {total} total
          </span>
          {isBlocked && (
            <Badge variant="outline" className="border-destructive/40 bg-destructive/10 px-1.5 py-0 text-[10px] text-destructive">
              Blocked
            </Badge>
          )}
        </button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={`h-6 px-2 text-[11px] whitespace-nowrap ${
              isBlocked
                ? "border-success/40 text-success hover:bg-success/10"
                : "border-destructive/40 text-destructive hover:bg-destructive/10"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setUserServiceAccess(userId, svcKey, isBlocked);
              toast.success(`${title} ${isBlocked ? "unblocked" : "blocked"} for ${targetUser?.fullName ?? "user"}`);
            }}
          >
            {isBlocked ? "Unblock Service" : "Block Service"}
          </Button>
          <button
            type="button"
            onClick={() => {
              if (serviceTab === "all") toggleGroup(key);
              else onServiceTabChange("all");
            }}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            {serviceTab === "all" ? (
              <>
                {isOpen ? "Collapse" : "Expand"}
                {isOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </>
            ) : (
              "Show all"
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="border-t border-border/40 pt-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
        <button
          type="button"
          onClick={() => onExpandedChange(!expanded)}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-left text-xs"
        >
          <TrendingUp className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="font-semibold text-foreground">
            Member Services &amp; Investments
          </span>
          <span className="tabular-nums text-muted-foreground">
            {activeCount} active · {totalCount} total
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {expanded && serviceTab === "all" && totalCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
              onClick={() => setAllGroups(anyGroupCollapsed)}
            >
              {anyGroupCollapsed ? "Expand all" : "Collapse all"}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2.5 text-xs whitespace-nowrap"
            onClick={() => onExpandedChange(!expanded)}
          >
            {expanded ? (
              <>
                <ChevronUp className="mr-1 h-3.5 w-3.5" />
                Collapse
              </>
            ) : (
              <>
                <ChevronDown className="mr-1 h-3.5 w-3.5" />
                Expand
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Service Switcher Strip */}
      <div className="mt-2 flex flex-wrap items-center gap-1 rounded-lg border border-border/40 bg-background/50 p-1">
        {tabs.map((tab) => {
          const isActiveTab = expanded && serviceTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => selectService(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                isActiveTab
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`tabular-nums text-[11px] ${
                  isActiveTab ? "text-primary-foreground/85" : "text-muted-foreground"
                }`}
              >
                ({tab.active > 0 ? `${tab.active}/${tab.total}` : tab.total})
              </span>
            </button>
          );
        })}
      </div>

      {expanded && (
        <div className="mt-2 space-y-2.5 rounded-lg border border-border/40 bg-background/40 p-3 text-xs">
          {totalCount === 0 ? (
            <div className="py-3 text-center text-muted-foreground">
              No AI bots, copy trading, mining/gold, investment plans, or signal contracts for this member yet.
            </div>
          ) : (
            <>
              {showGroup("bots", botActivations.length) && (
                <div className="space-y-1.5">
                  {renderSectionHeader(
                    "bots",
                    "AI Trading Bots",
                    botActivations.length,
                    botActivations.filter((a) => a.active).length,
                  )}
                  {(serviceTab !== "all" || openGroups.bots) &&
                    (botActivations.length === 0 ? (
                      <div className="px-2 py-2 text-muted-foreground">
                        No AI bot positions for this member.
                      </div>
                    ) : (
                      botActivations.map((a) => {
                        const bot = bots.find((b) => b.id === a.botId);
                        return (
                          <div
                            key={a.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 px-2.5 py-2"
                          >
                            <div>
                              <span className="font-medium text-foreground">
                                {bot?.name ?? a.botId}
                              </span>
                              <span className="ml-2 tabular-nums text-muted-foreground">
                                {new Date(a.activatedAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 tabular-nums">
                              <span>
                                Invested: <strong>{fmtUsd(a.invested)}</strong>
                              </span>
                              <span className="text-success">
                                Earnings: <strong>+{fmtUsd(a.earnings)}</strong>
                              </span>
                              <ServiceStatusActions
                                kind="bot"
                                id={a.id}
                                active={a.active}
                                paused={a.paused}
                                label={bot?.name ?? "AI Bot"}
                              />
                            </div>
                          </div>
                        );
                      })
                    ))}
                </div>
              )}

              {showGroup("copy", copyPositions.length) && (
                <div className="space-y-1.5">
                  {renderSectionHeader(
                    "copy",
                    "Copy Trading",
                    copyPositions.length,
                    copyPositions.filter((p) => p.active).length,
                  )}
                  {(serviceTab !== "all" || openGroups.copy) &&
                    (copyPositions.length === 0 ? (
                      <div className="px-2 py-2 text-muted-foreground">
                        No copy trading positions for this member.
                      </div>
                    ) : (
                      copyPositions.map((p) => {
                        const trader = traders.find((t) => t.id === p.traderId);
                        const pnl = p.currentValue - p.invested;
                        return (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 px-2.5 py-2"
                          >
                            <div>
                              <span className="font-medium text-foreground">
                                {trader?.name ?? p.traderId}
                              </span>
                              {trader?.strategy && (
                                <span className="ml-1.5 text-muted-foreground">
                                  ({trader.strategy})
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 tabular-nums">
                              <span>
                                Allocated: <strong>{fmtUsd(p.invested)}</strong>
                              </span>
                              <span>
                                Value: <strong>{fmtUsd(p.currentValue)}</strong>
                              </span>
                              <span
                                className={
                                  pnl >= 0 ? "text-success" : "text-destructive"
                                }
                              >
                                P&amp;L:{" "}
                                <strong>
                                  {pnl >= 0 ? "+" : ""}
                                  {fmtUsd(pnl)}
                                </strong>
                              </span>
                              <ServiceStatusActions
                                kind="copy"
                                id={p.id}
                                active={p.active}
                                paused={p.paused}
                                label={trader?.name ?? "Copy Position"}
                              />
                            </div>
                          </div>
                        );
                      })
                    ))}
                </div>
              )}

              {showGroup("anotherMarket", marketPositions.length) && (
                <div className="space-y-1.5">
                  {renderSectionHeader(
                    "anotherMarket",
                    useStore.getState().settings.mirrorMarketName?.trim() || "Mirror Market",
                    marketPositions.length,
                    marketPositions.filter((p) => p.active).length,
                  )}
                  {(serviceTab !== "all" || openGroups.anotherMarket) &&
                    (marketPositions.length === 0 ? (
                      <div className="px-2 py-2 text-muted-foreground">
                        No {useStore.getState().settings.mirrorMarketName?.trim() || "Mirror Market"} positions for this member.
                      </div>
                    ) : (
                      marketPositions.map((p) => {
                        const mkt = marketServices.find((m) => m.id === p.marketId);
                        const pnl = p.currentValue - p.amountUsd;
                        return (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 px-2.5 py-2"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-foreground">
                                {mkt?.symbol ?? p.symbol}
                              </span>
                              <Badge variant="outline" className={p.side === "buy" ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}>
                                {p.side.toUpperCase()} {p.leverage > 1 ? `${p.leverage}x` : "SPOT"}
                              </Badge>
                              <span className="tabular-nums text-muted-foreground">
                                {new Date(p.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                              <span>
                                Allocated: <strong>{fmtUsd(p.amountUsd)}</strong>
                              </span>
                              <span>
                                Value: <strong>{fmtUsd(p.currentValue)}</strong>
                              </span>
                              <span className={pnl >= 0 ? "text-success" : "text-destructive"}>
                                P&amp;L: <strong>{pnl >= 0 ? "+" : ""}{fmtUsd(pnl)}</strong>
                              </span>
                              {p.active ? (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-xs"
                                    onClick={() => {
                                      pauseAnotherMarketPosition(p.id, !p.paused);
                                      toast.success(`${p.symbol} position ${p.paused ? "resumed" : "paused"}`);
                                    }}
                                  >
                                    {p.paused ? "Resume" : "Pause"}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10"
                                    onClick={() => {
                                      adminCloseAnotherMarketPosition(p.id);
                                      toast.success(`${p.symbol} position closed`);
                                    }}
                                  >
                                    Close
                                  </Button>
                                </>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">Closed</Badge>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ))}
                </div>
              )}

              {showGroup("mining", miningContracts.length) && (
                <div className="space-y-1.5">
                  {renderSectionHeader(
                    "mining",
                    "Mining & Gold Contracts",
                    miningContracts.length,
                    miningContracts.filter((c) => c.active).length,
                  )}
                  {(serviceTab !== "all" || openGroups.mining) &&
                    (miningContracts.length === 0 ? (
                      <div className="px-2 py-2 text-muted-foreground">
                        No mining or gold contracts for this member.
                      </div>
                    ) : (
                      miningContracts.map((c) => {
                        const plan = miningPlans.find((m) => m.id === c.planId);
                        const daysActive = Math.max(
                          1,
                          Math.floor(
                            (Date.now() - new Date(c.startedAt).getTime()) /
                              86_400_000,
                          ),
                        );
                        return (
                          <div
                            key={c.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 px-2.5 py-2"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`font-semibold ${
                                  plan?.kind === "gold"
                                    ? "text-warning"
                                    : "text-primary"
                                }`}
                              >
                                {plan?.kind === "gold" ? "GOLD" : "CRYPTO"}
                              </span>
                              <span className="text-muted-foreground">·</span>
                              <span className="font-medium text-foreground">
                                {plan?.name ?? c.planId}
                              </span>
                              <span className="text-muted-foreground">
                                · {plan?.coin ?? ""}{" "}
                                {plan?.equipment ? `(${plan.equipment})` : ""} ·{" "}
                                {c.units} unit{c.units === 1 ? "" : "s"}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 tabular-nums">
                              <span>
                                Invested: <strong>{fmtUsd(c.invested)}</strong>
                              </span>
                              <span className="text-success">
                                Mined: <strong>+{fmtUsd(c.mined)}</strong>
                              </span>
                              <span className="text-muted-foreground">
                                {daysActive}d active
                              </span>
                              <ServiceStatusActions
                                kind="mining"
                                id={c.id}
                                active={c.active}
                                paused={c.paused}
                                label={plan?.name ?? "Mining Contract"}
                              />
                            </div>
                          </div>
                        );
                      })
                    ))}
                </div>
              )}

              {showGroup("plans", investments.length) && (
                <div className="space-y-1.5">
                  {renderSectionHeader(
                    "plans",
                    "Investment Plans",
                    investments.length,
                    investments.filter((i) => i.active).length,
                  )}
                  {(serviceTab !== "all" || openGroups.plans) &&
                    (investments.length === 0 ? (
                      <div className="px-2 py-2 text-muted-foreground">
                        No managed investment plans for this member.
                      </div>
                    ) : (
                      investments.map((iv) => {
                        const plan = investmentPlans.find(
                          (p) => p.id === iv.planId,
                        );
                        return (
                          <div
                            key={iv.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 px-2.5 py-2"
                          >
                            <div>
                              <span className="font-medium text-foreground">
                                {plan?.name ?? iv.planId}
                              </span>
                              <span className="ml-2 tabular-nums text-muted-foreground">
                                {new Date(iv.startedAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 tabular-nums">
                              <span>
                                Invested: <strong>{fmtUsd(iv.amount)}</strong>
                              </span>
                              <span className="text-success">
                                Profit: <strong>+{fmtUsd(iv.earnings)}</strong>
                              </span>
                              <ServiceStatusActions
                                kind="investment"
                                id={iv.id}
                                active={iv.active}
                                paused={iv.paused}
                                label={plan?.name ?? "Investment"}
                              />
                            </div>
                          </div>
                        );
                      })
                    ))}
                </div>
              )}

              {showGroup("signals", signalSubs.length) && (
                <div className="space-y-1.5">
                  {renderSectionHeader(
                    "signals",
                    "Signal Subscriptions",
                    signalSubs.length,
                    signalSubs.filter((s) => s.active).length,
                  )}
                  {(serviceTab !== "all" || openGroups.signals) &&
                    (signalSubs.length === 0 ? (
                      <div className="px-2 py-2 text-muted-foreground">
                        No signal subscriptions for this member.
                      </div>
                    ) : (
                      signalSubs.map((sub) => {
                        const sig = signals.find((s) => s.id === sub.signalId);
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 px-2.5 py-2"
                          >
                            <div>
                              <span className="font-medium text-foreground">
                                {sig?.name ?? sub.signalId}
                              </span>
                              <span className="ml-2 tabular-nums text-muted-foreground">
                                {new Date(sub.startedAt).toLocaleDateString()}
                              </span>
                            </div>
                            <ServiceStatusActions
                              kind="signal"
                              id={sub.id}
                              active={sub.active}
                              paused={sub.paused}
                              label={sig?.name ?? "Signal"}
                            />
                          </div>
                        );
                      })
                    ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function UserMemberRow({
  u,
  isSelf,
}: {
  u: User;
  isSelf: boolean;
}) {
  const wallets = useStore((s) => s.wallets);
  const cryptoWallets = useStore((s) => s.cryptoWallets);
  const setSuspended = useStore((s) => s.setSuspended);
  const setRestricted = useStore((s) => s.setRestricted);
  const setVerified = useStore((s) => s.setVerified);
  const setUserFeature = useStore((s) => s.setUserFeature);
  const loginAsUser = useStore((s) => s.loginAsUser);
  const navigate = useNavigate();

  const [servicesExpanded, setServicesExpanded] = useState(false);
  const [serviceTab, setServiceTab] = useState<InspectorServiceTab>("all");
  const [restrictDialogOpen, setRestrictDialogOpen] = useState(false);
  const [restrictReason, setRestrictReason] = useState(
    u.restrictedReason || ACCOUNT_RESTRICTED_MESSAGE,
  );

  const cryptoUsd = Object.entries(cryptoWallets[u.id] ?? {}).reduce(
    (s, [c, amt]) => s + amt * (COIN_RATES[c] ?? 0),
    0,
  );
  const totals = computeWalletStats(useStore.getState(), u.id, wallets[u.id]);

  return (
    <div className="space-y-3 rounded-lg border border-border/40 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 w-full sm:w-auto sm:min-w-[180px]">
          <div className="font-medium">{u.fullName}</div>
          <div className="break-all text-xs text-muted-foreground">{u.email}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="outline" className={u.role === "admin" ? "text-primary" : ""}>
              {u.role}
            </Badge>
            {u.suspended && (
              <Badge
                variant="outline"
                className="border-destructive/40 bg-destructive/15 font-semibold text-destructive"
              >
                Blocked
              </Badge>
            )}
            {u.restricted && (
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-500/15 font-semibold text-amber-400"
              >
                Restricted
              </Badge>
            )}
            {u.verified && (
              <Badge variant="outline" className="text-success">
                verified
              </Badge>
            )}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Trading balance</div>
          <AdminBalanceEditor
            userId={u.id}
            value={fmtUsd(wallets[u.id]?.balance ?? 0)}
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Profit</div>
          <AdminBalanceEditor
            userId={u.id}
            initialTarget="profit"
            value={fmtUsd(totals.totalProfit)}
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Crypto Vault</div>
          <AdminBalanceEditor
            userId={u.id}
            initialTarget="crypto"
            value={fmtUsd(cryptoUsd)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FundDialog userId={u.id} />
        <AssignProductDialog userId={u.id} />
        <AdminBalanceEditor userId={u.id} />
        <AccountAvailabilityButton userId={u.id} />
        <Button
          size="sm"
          variant="outline"
          onClick={() => setVerified(u.id, !u.verified)}
        >
          <ShieldCheck className="mr-1 h-3.5 w-3.5" />
          {u.verified ? "Unverify" : "Verify"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={isSelf}
          className={
            u.suspended
              ? "border-success/40 text-success hover:bg-success/10"
              : "border-destructive/40 text-destructive hover:bg-destructive/10"
          }
          onClick={() => {
            if (isSelf) {
              toast.error("You cannot block your own account");
              return;
            }
            setSuspended(u.id, !u.suspended);
            toast.success(u.suspended ? "Account unblocked" : "Account blocked");
          }}
        >
          {u.suspended ? (
            <>
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Unblock account
            </>
          ) : (
            <>
              <ShieldOff className="mr-1 h-3.5 w-3.5" />
              Block account
            </>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={isSelf}
          className={
            u.restricted
              ? "border-success/40 text-success hover:bg-success/10 whitespace-nowrap"
              : "border-amber-500/40 text-amber-400 hover:bg-amber-500/10 whitespace-nowrap"
          }
          onClick={() => {
            if (isSelf) {
              toast.error("You cannot restrict your own account");
              return;
            }
            if (u.restricted) {
              setRestricted(u.id, false);
              toast.success(`${u.fullName} re-enabled (restriction removed)`);
            } else {
              setRestrictReason(u.restrictedReason || ACCOUNT_RESTRICTED_MESSAGE);
              setRestrictDialogOpen(true);
            }
          }}
        >
          <Ban className="mr-1 h-3.5 w-3.5" />
          {u.restricted ? "Enable User" : "Disable User"}
        </Button>
        <Dialog open={restrictDialogOpen} onOpenChange={setRestrictDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Disable / Restrict {u.fullName}</DialogTitle>
            </DialogHeader>
            <p className="text-xs text-muted-foreground">
              The member can still sign in and view their account, while seeing a persistent restriction notice and popup blocking trades, investments, and withdrawals.
            </p>
            <div className="space-y-2">
              <Label className="text-xs">Restriction message</Label>
              <Textarea
                rows={3}
                value={restrictReason}
                onChange={(e) => setRestrictReason(e.target.value)}
                placeholder={ACCOUNT_RESTRICTED_MESSAGE}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setRestrictDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  const finalReason = restrictReason.trim() || ACCOUNT_RESTRICTED_MESSAGE;
                  setRestricted(u.id, true, finalReason);
                  setRestrictDialogOpen(false);
                  toast.success(`${u.fullName} disabled with restriction notice`);
                }}
              >
                Disable User
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        {u.role !== "admin" && <DeleteUserButton userId={u.id} name={u.fullName} />}
        {!isSelf && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const r = loginAsUser(u.id);
              if (!r.ok) {
                toast.error(r.error!);
                return;
              }
              toast.success(`Silently viewing ${u.fullName} (no notice sent)`);
              navigate({ to: "/dashboard" });
            }}
          >
            <LogIn className="mr-1 h-3.5 w-3.5" />
            Access silently
          </Button>
        )}
        <Button
          size="sm"
          variant={servicesExpanded ? "default" : "outline"}
          className={
            servicesExpanded
              ? "gradient-primary text-primary-foreground whitespace-nowrap"
              : "whitespace-nowrap"
          }
          onClick={() => setServicesExpanded((v) => !v)}
        >
          <TrendingUp className="mr-1 h-3.5 w-3.5" />
          {servicesExpanded ? "Collapse Services" : "Expand Services"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-border/40 pt-2 text-xs">
        <label className="flex items-center gap-2">
          <Switch
            checked={u.cryptoWalletEnabled ?? false}
            onCheckedChange={(v) => {
              setUserFeature(u.id, "cryptoWallet", v);
              toast.success(
                `Crypto wallet ${v ? "enabled" : "disabled"} for ${u.fullName}`,
              );
            }}
          />
          Crypto wallet
        </label>
        <label className="flex items-center gap-2">
          <Switch
            checked={u.spinEnabled ?? false}
            onCheckedChange={(v) => {
              setUserFeature(u.id, "spin", v);
              toast.success(
                `Spin & Win ${v ? "enabled" : "disabled"} for ${u.fullName}`,
              );
            }}
          />
          Spin &amp; Win
        </label>
        <div className="ml-auto">
          <ServiceAccessButton user={u} />
        </div>
      </div>

      <UserInvestmentsInspector
        userId={u.id}
        expanded={servicesExpanded}
        onExpandedChange={setServicesExpanded}
        serviceTab={serviceTab}
        onServiceTabChange={setServiceTab}
      />
    </div>
  );
}

function UsersTab() {
  const users = useStore((s) => s.users);
  const currentUser = useStore((s) => s.currentUser());
  const [q, setQ] = useState("");
  const list = users
    .filter((u) => isCloudId(u.id) || (u.id !== "demo-seed" && u.id !== "admin-seed"))
    .filter(
      (u) =>
        u.email.toLowerCase().includes(q.toLowerCase()) ||
        u.fullName.toLowerCase().includes(q.toLowerCase()),
    );

  return (
    <Card className="glass-card p-4">
      <Input
        placeholder="Search users..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="mb-3"
      />
      <div className="space-y-2">
        {list.map((u) => (
          <UserMemberRow
            key={u.id}
            u={u}
            isSelf={currentUser?.id === u.id}
          />
        ))}
      </div>
    </Card>
  );
}

/** Permanently removes an account after an explicit confirmation. */
function DeleteUserButton({ userId, name }: { userId: string; name: string }) {
  const deleteUser = useStore((s) => s.deleteUser);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" className="text-destructive" onClick={() => setOpen(true)}>
        <Trash2 className="mr-1 h-3.5 w-3.5" />Delete account
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Delete {name}?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            The account moves to Deleted Accounts and can no longer sign in. You can restore it or delete it permanently from there.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => {
              const r = deleteUser(userId);
              if (!r.ok) { toast.error(r.error!); return; }
              setOpen(false); toast.success("Account deleted");
            }}>Delete permanently</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Deleted accounts: restore or remove permanently. */
function DeletedUsersTab() {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof adminListDeletedUsers>> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => adminListDeletedUsers().then(setRows).catch((e: Error) => { toast.error(e.message); setRows([]); });
  useEffect(() => { void load(); }, []);
  const act = async (id: string, kind: "restore" | "purge") => {
    if (kind === "purge" && !window.confirm("Delete this account permanently? This cannot be undone.")) return;
    if (kind === "restore" && !window.confirm("Restore this account? The member will be able to sign in again.")) return;
    setBusy(id);
    try {
      const r = kind === "restore" ? await adminRestoreUser({ data: { userId: id } }) : await cloudDeleteUser({ data: { userId: id } });
      if (!r.ok) toast.error(("error" in r && r.error) || "Failed");
      else { toast.success(kind === "restore" ? "Account restored" : "Account permanently deleted"); if (kind === "restore") void refreshCloud(); }
      await load();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  };
  return (
    <Card className="glass-card p-4">
      <p className="mb-3 text-sm text-muted-foreground">Deleted members cannot sign in (they see "Account not found"). Restore them or delete them permanently.</p>
      {rows === null ? <Loader2 className="h-5 w-5 animate-spin" /> : rows.length === 0 ? <p className="text-sm text-muted-foreground">No deleted accounts.</p> : (
        <div className="space-y-2">
          {rows.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
              <div className="min-w-0 w-full sm:w-auto sm:min-w-[180px]"><div className="font-medium">{u.fullName}</div><div className="break-all text-xs text-muted-foreground">{u.email}</div><div className="text-xs text-muted-foreground">Deleted {new Date(u.deletedAt).toLocaleString()}</div></div>
              <div><div className="text-xs text-muted-foreground">Trading balance</div><div className="font-semibold">{fmtUsd(u.balance)}</div></div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={busy === u.id} onClick={() => act(u.id, "restore")}>Restore</Button>
                <Button size="sm" variant="outline" className="text-destructive" disabled={busy === u.id} onClick={() => act(u.id, "purge")}><Trash2 className="mr-1 h-3.5 w-3.5" />Delete permanently</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/** Category picker backed by the admin-editable list in settings. */
function TxTypeSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const types = useStore((s) => s.settings.txTypes) ?? [...DEFAULT_TX_TYPES];
  const addTxType = useStore((s) => s.addTxType);
  const [custom, setCustom] = useState("");
  return (
    <div className="space-y-2">
      <Label>Show on statement as</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>{types.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
      </Select>
      <div className="flex gap-2">
        <Input placeholder="Add your own category" value={custom} onChange={(e) => setCustom(e.target.value)} className="h-9" />
        <Button size="sm" variant="outline" className="h-9" onClick={() => {
          const l = custom.trim().toLowerCase();
          if (!l) return;
          addTxType(l); onChange(l); setCustom(""); toast.success("Category added");
        }}><Plus className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}

function SourceSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label>Source of funds</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>{PROFIT_SOURCES.map((src) => <SelectItem key={src} value={src}>{src}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

function FundDialog({ userId }: { userId: string }) {
  const adminFund = useStore((s) => s.adminFund);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<"balance" | "profit" | "bonus" | "deposit" | "crypto">("balance");
  const [amount, setAmount] = useState(500);
  const [coin, setCoin] = useState("BTC");
  const [txType, setTxType] = useState("deposit");
  const [source, setSource] = useState<string>(PROFIT_SOURCES[0]);
  const [note, setNote] = useState("Account funded by support");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" className="gradient-primary text-primary-foreground"><Banknote className="mr-1 h-3.5 w-3.5" />Fund</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Fund user account</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Balance to fund</Label>
            <Select value={target} onValueChange={(v) => setTarget(v as typeof target)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="balance">Trading balance</SelectItem>
                <SelectItem value="profit">Profit (adds to balance)</SelectItem>
                <SelectItem value="bonus">Bonus balance</SelectItem>
                <SelectItem value="deposit">Deposit balance</SelectItem>
                <SelectItem value="crypto">Crypto wallet</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {target === "crypto" && (
            <div>
              <Label>Coin</Label>
              <Select value={coin} onValueChange={setCoin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COINS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div><Label>Amount in USD (negative debits)</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
          {target !== "crypto" && (<><TxTypeSelect value={txType} onChange={setTxType} /><SourceSelect value={source} onChange={setSource} /></>)}
          <div><Label>Note</Label><Input value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
            const r = adminFund(userId, target, amount, note, coin, txType, source);
            if (!r.ok) { toast.error(r.error!); return; }
            toast.success("Account funded and transaction recorded"); setOpen(false);
          }}>Apply funding</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AssignProductDialog({ userId }: { userId: string }) {
  const bots = useStore((s) => s.bots);
  const signals = useStore((s) => s.signals);
  const traders = useStore((s) => s.traders);
  const wallets = useStore((s) => s.wallets);
  const adminAssignProduct = useStore((s) => s.adminAssignProduct);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"bot" | "signal" | "trader">("bot");
  const [productId, setProductId] = useState(bots[0]?.id ?? "");
  const [amount, setAmount] = useState(1000);
  const [charge, setCharge] = useState(false);
  const options = kind === "bot"
    ? bots.map((b) => ({ id: b.id, name: b.name, min: b.minInvestment ?? 0 }))
    : kind === "signal"
      ? signals.map((s) => ({ id: s.id, name: s.name, min: s.price ?? 0 }))
      : traders.map((t) => ({ id: t.id, name: t.name, min: 100 }));
  const selected = options.some((o) => o.id === productId) ? productId : options[0]?.id ?? "";
  const current = options.find((o) => o.id === selected);
  const minimum = current?.min ?? 0;
  const chargeAmount = kind === "signal" ? minimum : amount;
  const balance = wallets[userId]?.balance ?? 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><Plug className="mr-1 h-3.5 w-3.5" />Connect product</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Connect a product instantly</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Type</Label>
            <Select value={kind} onValueChange={(v) => { setKind(v as typeof kind); setProductId(""); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bot">AI trading bot</SelectItem>
                <SelectItem value="signal">Premium signal</SelectItem>
                <SelectItem value="trader">Copy trader</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Product</Label>
            <Select value={selected} onValueChange={setProductId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{options.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/20 p-3 text-sm">
            <span className="text-muted-foreground">{kind === "signal" ? "Monthly price" : "Minimum investment"}</span>
            <span className="font-semibold">{fmtUsd(minimum)}</span>
          </div>
          {kind !== "signal" && <div><Label>Invested amount (USD)</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>}
          <label className="flex items-center justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm">
            <span>
              <span className="font-medium">Charge the user</span>
              <span className="block text-xs text-muted-foreground">Deducts {fmtUsd(chargeAmount)} from their {fmtUsd(balance)} balance</span>
            </span>
            <Switch checked={charge} onCheckedChange={setCharge} />
          </label>
          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
            const r = adminAssignProduct(userId, kind, selected, kind === "signal" ? minimum : amount, charge);
            if (!r.ok) { toast.error(r.error!); return; }
            toast.success("Product connected and active"); setOpen(false);
          }}>Activate now</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Approve / reject / restatus / delete controls shared by the money tabs. */
function TxControls({ id, status }: { id: string; status: "pending" | "approved" | "rejected" }) {
  const settle = useServerFn(cloudSettleTransaction);
  const [busy, setBusy] = useState(false);
  const setTxStatus = useStore((s) => s.setTxStatus);
  const deleteTx = useStore((s) => s.deleteTx);
  const transaction = useStore(s => s.transactions.find(t => t.id === id));
  const fundingRecord = transaction?.type === "deposit" || transaction?.type === "withdrawal";
  const decide = async (next: "approved" | "rejected") => {
    if (busy || !window.confirm(`${next === "approved" ? "Approve" : "Reject"} this request?`)) return;
    setBusy(true);
    try {
      if (fundingRecord && isCloudId(id)) {
        const result = await settle({ data: { id, approve: next === "approved" } });
        if (!result.ok) throw new Error(result.error);
        await refreshCloud();
      } else setTxStatus(id, next);
      toast.success(next === "approved" ? "Approved" : "Rejected — history retained");
    } catch (error) { toast.error(error instanceof Error ? error.message : "This request could not be processed. Please retry."); }
    finally { setBusy(false); }
  };
  if (fundingRecord && status !== "pending") return <Badge variant="outline">{status === "rejected" ? "Declined · history retained" : "History retained"}</Badge>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!fundingRecord && <Select value={status} onValueChange={(v) => { setTxStatus(id, v as typeof status); toast.success(`Marked as ${v}`); }}>
        <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="pending">Pending</SelectItem>
          <SelectItem value="approved">Approved</SelectItem>
          <SelectItem value="rejected">Rejected</SelectItem>
        </SelectContent>
      </Select>}
      {status === "pending" && (
        <>
          <Button size="sm" loading={busy} className="h-8 gradient-primary text-primary-foreground" onClick={() => void decide("approved")}>Approve</Button>
          <Button size="sm" disabled={busy} variant="outline" className="h-8 border-destructive/50 text-destructive hover:bg-destructive/10" onClick={() => void decide("rejected")}>Reject</Button>
        </>
      )}
      {!fundingRecord && <Button size="sm" variant="outline" className="h-8 text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteTx(id); toast.success("Transaction deleted"); }}><Trash2 className="h-3.5 w-3.5" /></Button>}
    </div>
  );
}

function GenerateTxDialog() {
  const users = useStore((s) => s.users);
  const generate = useStore((s) => s.generateTransactions);
  const types = useStore((s) => s.settings.txTypes) ?? [...DEFAULT_TX_TYPES];
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState(users[0]?.id ?? "");
  const [mode, setMode] = useState<"year" | "month" | "day" | "range">("month");
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10));
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [count, setCount] = useState(10);
  const [min, setMin] = useState(50);
  const [max, setMax] = useState(500);
  const [source, setSource] = useState<string>(PROFIT_SOURCES[0]);
  const [type, setType] = useState("profit");
  const [credit, setCredit] = useState(true);

  const range = () => {
    if (mode === "year") return { from: `${year}-01-01`, to: `${year}-12-31` };
    if (mode === "month") { const m = String(month).padStart(2, "0"); const last = new Date(year, month, 0).getDate(); return { from: `${year}-${m}-01`, to: `${year}-${m}-${last}` }; }
    if (mode === "day") return { from: day, to: day };
    return { from, to };
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" className="gradient-primary text-primary-foreground"><Sparkles className="mr-1 h-3.5 w-3.5" />Generate transactions</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader><DialogTitle>Generate transaction history</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>User</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
              <SelectContent>{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName} — {u.email}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Period</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="year">By year</SelectItem>
                <SelectItem value="month">By month</SelectItem>
                <SelectItem value="day">By single date</SelectItem>
                <SelectItem value="range">By date range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {(mode === "year" || mode === "month") && <div><Label>Year</Label><Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} /></div>}
            {mode === "month" && <div><Label>Month</Label><Input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value))} /></div>}
            {mode === "day" && <div className="sm:col-span-2"><Label>Date</Label><Input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></div>}
            {mode === "range" && <><div><Label>From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div><div><Label>To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div></>}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>How many</Label><Input type="number" min={1} value={count} onChange={(e) => setCount(Number(e.target.value))} /></div>
            <div><Label>Min amount</Label><Input type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} /></div>
            <div><Label>Max amount</Label><Input type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} /></div>
          </div>
          <SourceSelect value={source} onChange={setSource} />
          <div>
            <Label>Transaction type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{types.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <label className="flex items-center justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm">
            <span>Apply the total to the user's wallet balance</span>
            <Switch checked={credit} onCheckedChange={setCredit} />
          </label>
          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
            const r = generate({ userId, count, ...range(), minAmount: min, maxAmount: max, source, type, credit });
            if (!r.ok) { toast.error(r.error!); return; }
            toast.success(`${r.created} transactions generated · ${fmtUsd(r.total ?? 0)}`);
            setOpen(false);
          }}>Generate</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TxsTab() {
  const txs = useStore((s) => s.transactions);
  const users = useStore((s) => s.users);
  const types = useStore((s) => s.settings.txTypes) ?? [...DEFAULT_TX_TYPES];
  const [userFilter, setUserFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const list = txs.filter((t) =>
    (userFilter === "all" || t.userId === userFilter) &&
    (typeFilter === "all" || t.type === typeFilter) &&
    (statusFilter === "all" || t.status === statusFilter));

  return (
    <Card className="glass-card p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <GenerateTxDialog />
        <Select value={userFilter} onValueChange={setUserFilter}>
          <SelectTrigger className="h-9 w-full text-xs sm:w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All users</SelectItem>{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.email}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-9 w-full text-xs sm:w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All types</SelectItem>{types.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-full text-xs sm:w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="approved">Approved</SelectItem><SelectItem value="rejected">Rejected</SelectItem></SelectContent>
        </Select>
        <span className="ml-auto text-xs text-muted-foreground">{list.length} record{list.length === 1 ? "" : "s"}</span>
      </div>
      <div className="space-y-2">
        {list.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">No transactions</div>}
        {list.map((t) => { const u = users.find((x) => x.id === t.userId); return (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
            <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px]">
              <div className="font-medium capitalize">{t.type} · {fmtUsd(t.amount)}</div>
              <div className="text-xs text-muted-foreground">{u?.email} · {new Date(t.createdAt).toLocaleString()}</div>
              {t.source && <div className="text-xs text-muted-foreground">Source: {t.source}</div>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={t.status === "approved" ? "text-success" : t.status === "rejected" ? "text-destructive" : "text-warning"}>{t.status}</Badge>
              <TxControls id={t.id} status={t.status} />
            </div>
          </div>
        );})}
      </div>
    </Card>
  );
}

function BotsTab() {
  return <BotsTabInner />;
}

function FundsTab() {
  const txs = useStore((s) => s.transactions);
  const cryptoTxs = useStore((s) => s.cryptoTxs);
  const users = useStore((s) => s.users);
  const settleCryptoTx = useStore((s) => s.settleCryptoTx);
  const deleteCryptoTx = useStore((s) => s.deleteCryptoTx);
  const [query, setQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const funds = txs.filter((t) => (t.type === "deposit" || t.type === "withdrawal") && !isAddressActivity(t));
  const addressActivity = txs.filter(isAddressActivity);
  const vault = cryptoTxs.filter((t) => t.kind === "crypto_deposit" || t.kind === "crypto_withdraw");
  const normalizedQuery = query.trim().toLowerCase();
  const matchesUser = (userId: string) => userFilter === "all" || userId === userFilter;
  const visibleFunds = funds.filter((t) => {
    const u = users.find((x) => x.id === t.userId);
    const haystack = `${u?.fullName ?? ""} ${u?.email ?? ""} ${t.id} ${t.method ?? ""} ${t.details ?? ""}`.toLowerCase();
    return matchesUser(t.userId) && (!normalizedQuery || haystack.includes(normalizedQuery));
  });
  const visibleVault = vault.filter((t) => {
    const u = users.find((x) => x.id === t.userId);
    const haystack = `${u?.fullName ?? ""} ${u?.email ?? ""} ${t.id} ${t.coin} ${t.address ?? ""}`.toLowerCase();
    return matchesUser(t.userId) && (!normalizedQuery || haystack.includes(normalizedQuery));
  });
  const pending = visibleFunds.filter((t) => t.status === "pending");
  const declined = visibleFunds.filter((t) => t.status === "rejected");
  const vaultDeposits = visibleVault.filter((t) => t.kind === "crypto_deposit");
  const vaultWithdrawals = visibleVault.filter((t) => t.kind === "crypto_withdraw");
  const sum = (list: typeof funds, type: string) => list.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);

  const cryptoActions = (t: CryptoTx) => (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {t.status === "pending" ? <>
        <Button size="sm" className="h-8 gradient-primary text-primary-foreground" onClick={() => { if (!window.confirm("Approve this Crypto Vault request?")) return; settleCryptoTx(t.id, true); toast.success("Approved"); }}>Approve</Button>
        <Button size="sm" variant="outline" className="h-8 border-destructive/50 text-destructive hover:bg-destructive/10" onClick={() => { if (!window.confirm("Decline this Crypto Vault request?")) return; settleCryptoTx(t.id, false); toast.success("Declined"); }}>Decline</Button>
      </> : <Badge variant="outline">{t.status === "rejected" ? "Declined · history retained" : "History retained"}</Badge>}
      {t.kind === "crypto_deposit" && <Button size="sm" variant="outline" className="h-8 text-destructive" onClick={() => { if (!window.confirm("Delete this vault deposit? This cannot be undone.")) return; deleteCryptoTx(t.id); toast.success("Vault deposit deleted"); }}><Trash2 className="h-3.5 w-3.5" /></Button>}
    </div>
  );

  const accountTable = (list: typeof funds, emptyMessage: string) => <FundingRequestTable requests={list} users={users} renderActions={(t) => <TxControls id={t.id} status={t.status} />} emptyMessage={emptyMessage} />;
  const vaultTable = (list: CryptoTx[], emptyMessage: string) => <CryptoFundingTable requests={list} users={users} renderActions={cryptoActions} emptyMessage={emptyMessage} />;
  const tabCount = (count: number) => <span className="rounded-full bg-background/70 px-1.5 py-0.5 text-[10px] text-muted-foreground">{count}</span>;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="glass-card border-warning/20 p-4"><div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Account requests pending</div><div className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-warning">{pending.length}</div></Card>
        <Card className="glass-card p-4"><div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Pending deposits</div><div className="mt-2 font-[Space_Grotesk] text-2xl font-bold">{fmtUsd(sum(pending, "deposit"))}</div></Card>
        <Card className="glass-card p-4"><div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Pending withdrawals</div><div className="mt-2 font-[Space_Grotesk] text-2xl font-bold">{fmtUsd(sum(pending, "withdrawal"))}</div></Card>
        <Card className="glass-card border-destructive/20 p-4"><div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Declined records retained</div><div className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-destructive">{declined.length + visibleVault.filter((t) => t.status === "rejected").length}</div></Card>
      </div>

      <Card className="glass-card p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_240px]">
          <Input placeholder="Search member, email, method, address or reference…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <Select value={userFilter} onValueChange={setUserFilter}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All members</SelectItem>{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName} — {u.email}</SelectItem>)}</SelectContent></Select>
        </div>
      </Card>

      <Tabs defaultValue="review" className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 md:grid-cols-3 xl:grid-cols-6">
          <TabsTrigger value="addresses" className="gap-1.5 px-2 py-2 text-xs">Address activity {tabCount(addressActivity.length)}</TabsTrigger>
          <TabsTrigger value="review" className="gap-1.5 px-2 py-2 text-xs">Review {tabCount(pending.length)}</TabsTrigger>
          <TabsTrigger value="deposits" className="gap-1.5 px-2 py-2 text-xs">Account deposits {tabCount(visibleFunds.filter((t) => t.type === "deposit").length)}</TabsTrigger>
          <TabsTrigger value="withdrawals" className="gap-1.5 px-2 py-2 text-xs">Account withdrawals {tabCount(visibleFunds.filter((t) => t.type === "withdrawal").length)}</TabsTrigger>
          <TabsTrigger value="vault-deposits" className="gap-1.5 px-2 py-2 text-xs">Vault deposits {tabCount(vaultDeposits.length)}</TabsTrigger>
          <TabsTrigger value="vault-withdrawals" className="gap-1.5 px-2 py-2 text-xs">Vault withdrawals {tabCount(vaultWithdrawals.length)}</TabsTrigger>
          <TabsTrigger value="declined" className="gap-1.5 px-2 py-2 text-xs">Declined {tabCount(declined.length)}</TabsTrigger>
        </TabsList>

        <TabsContent value="addresses" className="mt-0"><h2 className="mb-4 font-[Space_Grotesk] text-lg font-semibold">Generated deposit addresses · payment not submitted</h2><FundingRequestTable requests={addressActivity.filter(t => matchesUser(t.userId) && (!normalizedQuery || `${t.details ?? ""} ${users.find(u => u.id === t.userId)?.email ?? ""}`.toLowerCase().includes(normalizedQuery)))} users={users} emptyMessage="No address activity matches this view." /></TabsContent>
        <TabsContent value="review" className="mt-0"><Card className="glass-card p-4 md:p-5"><div className="mb-4"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Awaiting review</h2><p className="mt-1 text-xs text-muted-foreground">Open a request to inspect every submitted field before approving or declining it.</p></div>{accountTable(pending, "No account deposit or withdrawal requests are waiting for review.")}</Card></TabsContent>
        <TabsContent value="deposits" className="mt-0"><Card className="glass-card p-4 md:p-5"><div className="mb-4"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Account deposits</h2><p className="mt-1 text-xs text-muted-foreground">Pending, approved and declined account-funding deposits in one dedicated table.</p></div>{accountTable(visibleFunds.filter((t) => t.type === "deposit"), "No account deposits match this view.")}</Card></TabsContent>
        <TabsContent value="withdrawals" className="mt-0"><Card className="glass-card p-4 md:p-5"><div className="mb-4"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Account withdrawals</h2><p className="mt-1 text-xs text-muted-foreground">Review payout methods, bank or wallet details, amounts, fees and exact submission times.</p></div>{accountTable(visibleFunds.filter((t) => t.type === "withdrawal"), "No account withdrawals match this view.")}</Card></TabsContent>
        <TabsContent value="vault-deposits" className="mt-0"><Card className="glass-card p-4 md:p-5"><div className="mb-4"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Crypto Vault deposits</h2><p className="mt-1 text-xs text-muted-foreground">Confirm incoming crypto and inspect the coin, value, address and member information.</p></div>{vaultTable(vaultDeposits, "No Crypto Vault deposits match this view.")}</Card></TabsContent>
        <TabsContent value="vault-withdrawals" className="mt-0"><Card className="glass-card p-4 md:p-5"><div className="mb-4"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Crypto Vault withdrawals</h2><p className="mt-1 text-xs text-muted-foreground">Process outgoing crypto while preserving declined requests and destination addresses.</p></div>{vaultTable(vaultWithdrawals, "No Crypto Vault withdrawals match this view.")}</Card></TabsContent>
        <TabsContent value="declined" className="mt-0"><Card className="glass-card border-destructive/20 p-4 md:p-5"><div className="mb-4"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Declined account requests</h2><p className="mt-1 text-xs text-muted-foreground">Declined deposits and withdrawals stay here permanently with every original submission detail.</p></div>{accountTable(declined, "No declined account requests match this view.")}</Card></TabsContent>
      </Tabs>
    </div>
  );
}


function PlansTab() {
  const plans = useStore((s) => s.investmentPlans);
  const investments = useStore((s) => s.investments);
  const users = useStore((s) => s.users);
  const upsert = useStore((s) => s.upsertInvestmentPlan);
  const remove = useStore((s) => s.deleteInvestmentPlan);
  const adjustInvestment = useStore((s) => s.adjustInvestment);
  const totalInvested = investments.filter((i) => i.active).reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Plans</div><div className="mt-1 text-2xl font-bold">{plans.length}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Active Investments</div><div className="mt-1 text-2xl font-bold">{investments.filter((i) => i.active).length}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Capital Under Management</div><div className="mt-1 text-2xl font-bold gradient-text">{fmtUsd(totalInvested)}</div></Card>
      </div>

      <Card className="glass-card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="font-semibold">Investment Plans</div>
          <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => upsert({ id: Math.random().toString(36).slice(2, 8), name: "New Plan", minAmount: 100, maxAmount: 10000, roi: 12, durationDays: 30, features: ["Auto-diversification", "Daily profit accrual"], active: true, investors: 0 })}><Plus className="mr-1 h-4 w-4" />Add Plan</Button>
        </div>
        {plans.map((p) => (
          <div key={p.id} className="space-y-2 rounded-lg border border-border/40 p-3 text-sm">
            <div className="grid gap-2 md:grid-cols-4">
              <div><Label className="text-xs">Name</Label><Input value={p.name} onChange={(e) => upsert({ ...p, name: e.target.value })} /></div>
              <div><Label className="text-xs">Minimum $</Label><Input type="number" value={p.minAmount} onChange={(e) => upsert({ ...p, minAmount: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Maximum $</Label><Input type="number" value={p.maxAmount} onChange={(e) => upsert({ ...p, maxAmount: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Total ROI %</Label><Input type="number" step="0.1" value={p.roi} onChange={(e) => upsert({ ...p, roi: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Duration (days)</Label><Input type="number" value={p.durationDays} onChange={(e) => upsert({ ...p, durationDays: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Displayed investors</Label><Input type="number" value={p.investors ?? 0} onChange={(e) => upsert({ ...p, investors: Number(e.target.value) })} /></div>
              <div className="md:col-span-2"><Label className="text-xs">Features (comma separated)</Label><Input value={p.features.join(", ")} onChange={(e) => upsert({ ...p, features: e.target.value.split(",").map((f) => f.trim()).filter(Boolean) })} /></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={p.active ? "default" : "outline"} onClick={() => upsert({ ...p, active: !p.active })}>{p.active ? "Live" : "Off"}</Button>
              <Button size="sm" variant={p.popular ? "default" : "outline"} onClick={() => upsert({ ...p, popular: !p.popular })}>{p.popular ? "Popular" : "Mark popular"}</Button>
              <Button size="sm" variant="outline" onClick={() => upsert({ ...p, investors: (p.investors ?? 0) + 250 })}>+250 investors</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; remove(p.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        ))}
      </Card>

      <Card className="glass-card p-4">
        <div className="mb-3 font-semibold">User Investments</div>
        {investments.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No user investments yet.</div>}
        <div className="space-y-2">
          {investments.map((iv) => {
            const u = users.find((x) => x.id === iv.userId);
            const plan = plans.find((x) => x.id === iv.planId);
            return (
              <div key={iv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                  <div className="font-medium">{u?.fullName ?? "User"} · {plan?.name ?? "Plan"}</div>
                  <div className="text-xs text-muted-foreground">{u?.email} · started {new Date(iv.startedAt).toLocaleDateString()}</div>
                </div>
                <div>Invested <span className="font-semibold">{fmtUsd(iv.amount)}</span></div>
                <div>Profit <span className="font-semibold text-success">{fmtUsd(iv.earnings)}</span></div>
                <ServiceStatusActions kind="investment" id={iv.id} active={iv.active} paused={iv.paused} label={plan?.name ?? "Investment"} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => { adjustInvestment(iv.id, 500); toast.success("Investment increased by $500"); }}>+$500</Button>
                  <Button size="sm" variant="outline" onClick={() => { adjustInvestment(iv.id, 5000); toast.success("Investment increased by $5,000"); }}>+$5,000</Button>
                  <Button size="sm" variant="outline" onClick={() => { adjustInvestment(iv.id, -500); toast.success("Investment reduced by $500"); }}>-$500</Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function BotsTabInner() {
  const bots = useStore((s) => s.bots);
  const activations = useStore((s) => s.botActivations);
  const users = useStore((s) => s.users);
  const upsertBot = useStore((s) => s.upsertBot);
  const deleteBot = useStore((s) => s.deleteBot);
  return (
    <div className="space-y-4">
      <Card className="glass-card p-4 space-y-3">
        <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => { useStore.getState().generateBots(1); toast.success("Bot added with random details"); }}><Plus className="mr-1 h-4 w-4" />Add Bot</Button>
        <div className="space-y-2">
          {bots.map((b) => (
            <div key={b.id} className="space-y-2 rounded-lg border border-border/40 p-3 text-sm">
              <div className="grid gap-2 md:grid-cols-6">
                <div><Label className="text-xs">Name</Label><Input value={b.name} onChange={(e) => upsertBot({ ...b, name: e.target.value })} /></div>
                <div className="md:col-span-2"><Label className="text-xs">Description</Label><Input value={b.description} onChange={(e) => upsertBot({ ...b, description: e.target.value })} /></div>
                <div><Label className="text-xs">ROI %</Label><Input type="number" value={b.roi} onChange={(e) => upsertBot({ ...b, roi: Number(e.target.value) })} /></div>
                <div><Label className="text-xs">Min $</Label><Input type="number" value={b.minInvestment} onChange={(e) => upsertBot({ ...b, minInvestment: Number(e.target.value) })} /></div>
                <div><Label className="text-xs">Displayed users</Label><Input type="number" value={b.users ?? 0} onChange={(e) => upsertBot({ ...b, users: Number(e.target.value) })} /></div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant={b.active ? "default" : "outline"} onClick={() => upsertBot({ ...b, active: !b.active })}>{b.active ? "Live" : "Off"}</Button>
                <Button size="sm" variant="outline" onClick={() => upsertBot({ ...b, users: (b.users ?? 0) + 250 })}>+250 users</Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteBot(b.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="glass-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="font-semibold">Active Member Investments — AI Bots</div>
          <Badge variant="outline">{activations.filter((a) => a.active).length} active</Badge>
        </div>
        {activations.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">No member AI bot investments yet.</div>
        ) : (
          <div className="space-y-2">
            {activations.map((a) => {
              const u = users.find((x) => x.id === a.userId);
              const b = bots.find((x) => x.id === a.botId);
              return (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                  <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                    <div className="font-medium">{u?.fullName ?? "Member"} · {b?.name ?? a.botId}</div>
                    <div className="text-xs text-muted-foreground">{u?.email ?? a.userId} · started {new Date(a.activatedAt).toLocaleString()}</div>
                  </div>
                  <div>Invested <span className="font-semibold">{fmtUsd(a.invested)}</span></div>
                  <div>Earnings <span className="font-semibold text-success">+{fmtUsd(a.earnings)}</span></div>
                  <ServiceStatusActions kind="bot" id={a.id} active={a.active} paused={a.paused} label={b?.name ?? "AI Bot"} />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function SignalsTab() {
  const signals = useStore((s) => s.signals);
  const subs = useStore((s) => s.signalSubs);
  const users = useStore((s) => s.users);
  const upsertSignal = useStore((s) => s.upsertSignal);
  const deleteSignal = useStore((s) => s.deleteSignal);
  return (
    <div className="space-y-4">
      <Card className="glass-card p-4 space-y-3">
        <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => upsertSignal({ id: Math.random().toString(36).slice(2, 8), name: "New Signal", price: 500, successRate: 60, features: ["Real-time notifications"], active: true })}><Plus className="mr-1 h-4 w-4" />Add Signal</Button>
        {signals.map((s) => (
          <div key={s.id} className="space-y-2 rounded-lg border border-border/40 p-3 text-sm">
            <div className="grid gap-2 md:grid-cols-4">
              <div><Label className="text-xs">Name</Label><Input value={s.name} onChange={(e) => upsertSignal({ ...s, name: e.target.value })} /></div>
              <div><Label className="text-xs">Price / month $</Label><Input type="number" value={s.price} onChange={(e) => upsertSignal({ ...s, price: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Success rate %</Label><Input type="number" step="0.1" value={s.successRate} onChange={(e) => upsertSignal({ ...s, successRate: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Features (comma separated)</Label><Input value={s.features.join(", ")} onChange={(e) => upsertSignal({ ...s, features: e.target.value.split(",").map((f) => f.trim()).filter(Boolean) })} /></div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant={s.active ? "default" : "outline"} onClick={() => upsertSignal({ ...s, active: !s.active })}>{s.active ? "Live" : "Off"}</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteSignal(s.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        ))}
      </Card>

      <Card className="glass-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="font-semibold">Active Member Subscriptions — Premium Signals</div>
          <Badge variant="outline">{subs.filter((x) => x.active).length} active</Badge>
        </div>
        {subs.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">No member signal subscriptions yet.</div>
        ) : (
          <div className="space-y-2">
            {subs.map((sub) => {
              const u = users.find((x) => x.id === sub.userId);
              const sig = signals.find((x) => x.id === sub.signalId);
              return (
                <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                  <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                    <div className="font-medium">{u?.fullName ?? "Member"} · {sig?.name ?? sub.signalId}</div>
                    <div className="text-xs text-muted-foreground">{u?.email ?? sub.userId} · {new Date(sub.startedAt).toLocaleString()}</div>
                  </div>
                  <ServiceStatusActions kind="signal" id={sub.id} active={sub.active} paused={sub.paused} label={sig?.name ?? "Signal"} />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function TradersTab() {
  const traders = useStore((s) => s.traders);
  const copyPositions = useStore((s) => s.copyPositions);
  const users = useStore((s) => s.users);
  const upsertTrader = useStore((s) => s.upsertTrader);
  const deleteTrader = useStore((s) => s.deleteTrader);
  const [tradersOpen, setTradersOpen] = useState(true);
  const [positionsOpen, setPositionsOpen] = useState(true);
  return (
    <div className="space-y-4">
      <Card className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => { useStore.getState().generateTraders(1); toast.success("Trader added with random details"); }}><Plus className="mr-1 h-4 w-4" />Add Trader</Button>
            <span className="text-xs tabular-nums text-muted-foreground">{traders.length} traders</span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setTradersOpen((v) => !v)}>
            {tradersOpen ? <><ChevronUp className="mr-1 h-3.5 w-3.5" />Collapse</> : <><ChevronDown className="mr-1 h-3.5 w-3.5" />Expand</>}
          </Button>
        </div>
        {tradersOpen && traders.map((t) => (
          <div key={t.id} className="grid gap-2 rounded-lg border border-border/40 p-3 text-sm md:grid-cols-6">
            <Input value={t.name} onChange={(e) => upsertTrader({ ...t, name: e.target.value })} />
            <Input value={t.strategy} onChange={(e) => upsertTrader({ ...t, strategy: e.target.value })} />
            <Input type="number" value={t.roi} onChange={(e) => upsertTrader({ ...t, roi: Number(e.target.value) })} placeholder="ROI %" />
            <Input type="number" value={t.winRate} onChange={(e) => upsertTrader({ ...t, winRate: Number(e.target.value) })} placeholder="Win %" />
            <Button size="sm" variant={t.active ? "default" : "outline"} onClick={() => upsertTrader({ ...t, active: !t.active })}>{t.active ? "Live" : "Off"}</Button>
            <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteTrader(t.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        ))}
      </Card>

      <Card className="glass-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="font-semibold">Active Member Investments — Copy Trading</div>
            <span className="text-xs tabular-nums text-muted-foreground">{copyPositions.filter((p) => p.active).length} active</span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setPositionsOpen((v) => !v)}>
            {positionsOpen ? <><ChevronUp className="mr-1 h-3.5 w-3.5" />Collapse</> : <><ChevronDown className="mr-1 h-3.5 w-3.5" />Expand</>}
          </Button>
        </div>
        {positionsOpen && (copyPositions.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">No member copy trading positions yet.</div>
        ) : (
          <div className="space-y-2">
            {copyPositions.map((p) => {
              const u = users.find((x) => x.id === p.userId);
              const tr = traders.find((x) => x.id === p.traderId);
              const pnl = p.currentValue - p.invested;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                  <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                    <div className="font-medium">{u?.fullName ?? "Member"} · {tr?.name ?? p.traderId}</div>
                    <div className="text-xs text-muted-foreground">{u?.email ?? p.userId} · {tr?.strategy ?? "Copy strategy"} · {new Date(p.startedAt).toLocaleString()}</div>
                  </div>
                  <div className="tabular-nums">Capital <span className="font-semibold">{fmtUsd(p.invested)}</span></div>
                  <div className="tabular-nums">Value <span className="font-semibold">{fmtUsd(p.currentValue)}</span></div>
                  <div className={`tabular-nums ${pnl >= 0 ? "text-success" : "text-destructive"}`}>P&amp;L <span className="font-semibold">{pnl >= 0 ? "+" : ""}{fmtUsd(pnl)}</span></div>
                  <ServiceStatusActions kind="copy" id={p.id} active={p.active} paused={p.paused} label={tr?.name ?? "Copy Position"} />
                </div>
              );
            })}
          </div>
        ))}
      </Card>
    </div>
  );
}

function AdminNotificationSettingsCard() {
  const stored = useStore((s) => s.settings.adminNotifications) ?? DEFAULT_ADMIN_NOTIFICATIONS;
  const setAdminNotifications = useStore((s) => s.setAdminNotifications);
  const [cfg, setCfg] = useState<AdminNotificationConfig>(() => ({
    email: stored.email ?? "",
    events: { ...DEFAULT_ADMIN_NOTIFICATIONS.events, ...(stored.events ?? {}) },
  }));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getAdminNotificationSettings({})
      .then((remote) => {
        const merged: AdminNotificationConfig = {
          email: remote?.email ?? "",
          events: { ...DEFAULT_ADMIN_NOTIFICATIONS.events, ...(remote?.events ?? {}) },
        };
        setCfg(merged);
        setAdminNotifications(merged);
      })
      .catch(() => { /* keep local */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = (key: keyof AdminNotificationConfig["events"], value: boolean) => {
    setCfg((c) => ({ ...c, events: { ...c.events, [key]: value } }));
  };

  const setAllEvents = (value: boolean) => {
    setCfg((c) => ({
      ...c,
      events: {
        deposit: value,
        withdrawal: value,
        kyc: value,
        support: value,
        loan: value,
        auth: value,
        investments: value,
        trading: value,
        transfers: value,
        wallet: value,
        engagement: value,
      },
    }));
  };

  const save = async () => {
    const email = cfg.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid notification email address");
      return;
    }
    setSaving(true);
    const next: AdminNotificationConfig = {
      email,
      events: { ...DEFAULT_ADMIN_NOTIFICATIONS.events, ...cfg.events },
    };
    setAdminNotifications(next);
    try {
      await saveAdminNotificationSettings({ data: next });
      toast.success("Admin notification email & alert preferences saved");
    } catch {
      toast.success("Admin notification settings saved");
    } finally {
      setSaving(false);
    }
  };

  const events: { key: keyof AdminNotificationConfig["events"]; label: string; desc: string }[] = [
    { key: "deposit", label: "Deposits & Funding", desc: "Alert when a member submits a deposit, claim credit, or marks \"I have paid\"." },
    { key: "withdrawal", label: "Withdrawals & Profit Cashouts", desc: "Alert when a member requests an account withdrawal or cashes out profit." },
    { key: "kyc", label: "KYC Verifications", desc: "Alert when a member uploads identity verification documents." },
    { key: "support", label: "Support, Contact & Live Chat", desc: "Alert when a visitor or member sends a contact form message, ticket, or live chat." },
    { key: "loan", label: "Loan Applications & Repayments", desc: "Alert when a member applies for a loan, pays a loan fee, or submits a repayment." },
    { key: "auth", label: "Signups, Sign-Ins & Password Resets", desc: "Alert on new member registrations, member logins, and password recovery requests." },
    { key: "investments", label: "Investments, Bots, Copy Trading, Mining & Signals", desc: "Alert when members start, stop, or exit investment plans, bots, copy traders, mining, or signals." },
    { key: "trading", label: "Spot/Leverage Trades", desc: "Alert when members open or close manual market orders." },
    { key: "transfers", label: "Member-to-Member Transfers", desc: "Alert when funds are transferred between member accounts." },
    { key: "wallet", label: "Crypto Vault, Swaps & External Wallets", desc: "Alert on token swaps, vault-to-trading funding, crypto sells, and wallet connections." },
    { key: "engagement", label: "Newsletter Signups, Reviews & Rewards", desc: "Alert on new newsletter subscribers, spin-wheel plays, prize claims, and member reviews." },
  ];

  return (
    <Card className="glass-card max-w-2xl space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          <Bell className="h-4 w-4 text-primary" /> Admin Notification Email &amp; Site-Wide Alerts
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setAllEvents(true)}>
            Enable All
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setAllEvents(false)}>
            Disable All
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Choose the email address that receives instant alerts across every member action, sign-up, trade, investment, vault transfer, support inquiry, and newsletter subscription.
      </p>
      <div>
        <Label>Admin notification email</Label>
        <Input
          type="email"
          placeholder="e.g. warav91money@gmail.com"
          value={cfg.email}
          onChange={(e) => setCfg({ ...cfg, email: e.target.value })}
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {events.map((ev) => (
          <label key={ev.key} className="flex items-start justify-between gap-3 rounded-lg border border-border/60 p-3 text-sm">
            <div className="min-w-0">
              <div className="font-medium">{ev.label}</div>
              <div className="text-xs text-muted-foreground">{ev.desc}</div>
            </div>
            <Switch
              className="mt-0.5 shrink-0"
              checked={Boolean(cfg.events[ev.key])}
              onCheckedChange={(v) => toggle(ev.key, v)}
            />
          </label>
        ))}
      </div>
      <Button loading={saving} className="gradient-primary text-primary-foreground" onClick={() => void save()}>
        Save Notification Settings
      </Button>
    </Card>
  );
}

function AdminContactInfoCard() {
  const contactEmail = useStore((s) => s.settings.contactEmail ?? "");
  const contactPhone = useStore((s) => s.settings.contactPhone ?? "");
  const setContactInfo = useStore((s) => s.setContactInfo);
  const [email, setEmail] = useState(contactEmail);
  const [phone, setPhone] = useState(contactPhone);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getContactInfo({})
      .then((info) => {
        if (!info) return;
        setEmail(info.email ?? "");
        setPhone(info.phone ?? "");
        setContactInfo({ email: info.email ?? "", phone: info.phone ?? "" });
      })
      .catch(() => { /* keep local */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Enter a valid support email address");
      return;
    }
    setSaving(true);
    const next = { email: trimmedEmail, phone: phone.trim() };
    setContactInfo(next);
    try {
      await saveContactInfo({ data: next });
      toast.success("Public contact information updated");
    } catch {
      toast.success("Public contact information saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 border-t border-border/50 pt-4">
      <div className="flex items-center gap-2 font-semibold"><Phone className="h-4 w-4 text-primary" /> Admin Contact Information (Public Support)</div>
      <p className="text-xs text-muted-foreground">
        Displayed to visitors and members on the Support Center, Help Center, and website footer.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label>Contact Email Address</Label>
          <Input type="email" placeholder="support@vietai.dev" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label>Contact Phone Number</Label>
          <Input type="tel" placeholder="+1 (555) 000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
      </div>
      <Button loading={saving} className="gradient-primary text-primary-foreground" onClick={() => void save()}>
        Save Contact Info
      </Button>
    </div>
  );
}

function NotifsTab() {
  const sendNotification = useStore((s) => s.sendNotification);
  const users = useStore((s) => s.users);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mode, setMode] = useState<"all" | "selected">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const members = users.filter((u) => isCloudId(u.id) || (u.id !== "demo-seed" && u.id !== "admin-seed"));
  const filteredMembers = members.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  const toggleUser = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllFiltered = () => {
    const merged = new Set([...selectedIds, ...filteredMembers.map((u) => u.id)]);
    setSelectedIds(Array.from(merged));
  };

  const handleSend = () => {
    if (!title.trim() || !body.trim()) {
      toast.error("Fill title and body");
      return;
    }
    if (mode === "selected" && selectedIds.length === 0) {
      toast.error("Select at least one user account");
      return;
    }
    sendNotification(mode === "all" ? null : selectedIds, title.trim(), body.trim());
    toast.success(
      mode === "all"
        ? "Notification sent to all users"
        : `Notification sent to ${selectedIds.length} selected user${selectedIds.length === 1 ? "" : "s"}`,
    );
    setTitle("");
    setBody("");
  };

  return (
    <div className="space-y-4">
      <AdminNotificationSettingsCard />
      <Card className="glass-card p-5 space-y-4 max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">Broadcast Notification</div>
            <p className="text-xs text-muted-foreground">Send an in-app bell alert to everyone or pick specific user accounts.</p>
          </div>
          {mode === "selected" && (
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
              {selectedIds.length} selected
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === "all" ? "default" : "outline"}
            className={mode === "all" ? "gradient-primary text-primary-foreground" : ""}
            onClick={() => setMode("all")}
          >
            All Users
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "selected" ? "default" : "outline"}
            className={mode === "selected" ? "gradient-primary text-primary-foreground" : ""}
            onClick={() => setMode("selected")}
          >
            Select Users (Multiple)
          </Button>
        </div>

        {mode === "selected" && (
          <div className="space-y-2.5 rounded-xl border border-border/50 bg-muted/20 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Filter users by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 flex-1 min-w-[180px] text-xs"
              />
              <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={selectAllFiltered}>
                Select all ({filteredMembers.length})
              </Button>
              <Button type="button" size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setSelectedIds([])}>
                Clear
              </Button>
            </div>
            <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
              {filteredMembers.length === 0 ? (
                <div className="py-4 text-center text-xs text-muted-foreground">No matching users.</div>
              ) : (
                filteredMembers.map((u) => {
                  const checked = selectedIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleUser(u.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                        checked
                          ? "border-primary/50 bg-primary/10"
                          : "border-border/40 bg-background/50 hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-foreground">{u.fullName}</div>
                          <div className="truncate text-[11px] text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {u.role}
                      </Badge>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea placeholder="Message" value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
        <Button className="gradient-primary text-primary-foreground" onClick={handleSend}>
          <Send className="mr-1.5 h-4 w-4" />
          {mode === "all"
            ? "Send to All Users"
            : `Send to ${selectedIds.length} Selected User${selectedIds.length === 1 ? "" : "s"}`}
        </Button>
      </Card>
    </div>
  );
}

function MiningTab() {
  const plans = useStore((s) => s.miningPlans);
  const contracts = useStore((s) => s.miningContracts);
  const users = useStore((s) => s.users);
  const upsertMiningPlan = useStore((s) => s.upsertMiningPlan);
  const deleteMiningPlan = useStore((s) => s.deleteMiningPlan);
  return (
    <div className="space-y-4">
      <Card className="glass-card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="font-semibold">Mining Plans</div>
          <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => upsertMiningPlan({ id: Math.random().toString(36).slice(2, 8), name: "New Rig", coin: "BTC", hashrate: "10 TH/s", pricePerUnit: 100, dailyRoi: 1.5, durationDays: 30, active: true })}><Plus className="mr-1 h-4 w-4" />Add Plan</Button>
        </div>
        {plans.map((p) => (
          <div key={p.id} className="space-y-2 rounded-lg border border-border/40 p-3 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={p.kind === "gold" ? "text-warning" : "text-primary"}>{p.kind === "gold" ? "GOLD" : "CRYPTO"}</Badge>
              <Button size="sm" variant="outline" onClick={() => upsertMiningPlan({ ...p, kind: p.kind === "gold" ? "crypto" : "gold" })}>Switch type</Button>
            </div>
            <div className="grid gap-2 md:grid-cols-4">
              <div><Label className="text-xs">Name</Label><Input value={p.name} onChange={(e) => upsertMiningPlan({ ...p, name: e.target.value })} /></div>
              <div><Label className="text-xs">Equipment</Label><Input value={p.equipment ?? ""} placeholder="Mining equipment" onChange={(e) => upsertMiningPlan({ ...p, equipment: e.target.value })} /></div>
              <div><Label className="text-xs">Output / hashrate</Label><Input value={p.hashrate} onChange={(e) => upsertMiningPlan({ ...p, hashrate: e.target.value })} /></div>
              <div><Label className="text-xs">Asset</Label><Input value={p.coin} onChange={(e) => upsertMiningPlan({ ...p, coin: e.target.value as typeof p.coin })} /></div>
              <div><Label className="text-xs">Price / unit</Label><Input type="number" value={p.pricePerUnit} onChange={(e) => upsertMiningPlan({ ...p, pricePerUnit: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Daily earning %</Label><Input type="number" step="0.1" value={p.dailyRoi} onChange={(e) => upsertMiningPlan({ ...p, dailyRoi: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Duration (days)</Label><Input type="number" value={p.durationDays} onChange={(e) => upsertMiningPlan({ ...p, durationDays: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Displayed miners</Label><Input type="number" value={p.users ?? 0} onChange={(e) => upsertMiningPlan({ ...p, users: Number(e.target.value) })} /></div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant={p.active ? "default" : "outline"} onClick={() => upsertMiningPlan({ ...p, active: !p.active })}>{p.active ? "Live" : "Off"}</Button>
              <Button size="sm" variant="outline" onClick={() => upsertMiningPlan({ ...p, users: (p.users ?? 0) + 250 })}>+250 miners</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteMiningPlan(p.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        ))}
      </Card>
      <Card className="glass-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="font-semibold">Active Member Investments — Mining &amp; Gold Contracts</div>
          <Badge variant="outline">{contracts.filter((c) => c.active).length} active</Badge>
        </div>
        {contracts.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No contracts yet</div>}
        <div className="space-y-2">
          {contracts.map((c) => {
            const u = users.find((x) => x.id === c.userId);
            const p = plans.find((x) => x.id === c.planId);
            const daysActive = Math.max(1, Math.floor((Date.now() - new Date(c.startedAt).getTime()) / 86_400_000));
            return (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <Badge variant="outline" className={p?.kind === "gold" ? "border-warning/40 text-warning" : "border-primary/40 text-primary"}>
                      {p?.kind === "gold" ? "GOLD" : "CRYPTO"}
                    </Badge>
                    <span>{p?.name ?? c.planId}</span>
                    <span className="text-xs text-muted-foreground">· {c.units} unit(s) · {p?.coin ?? ""}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {u?.fullName ?? "Member"} ({u?.email ?? c.userId}) · {p?.equipment ? `${p.equipment} · ` : ""}{daysActive}d active · {new Date(c.startedAt).toLocaleString()}
                  </div>
                </div>
                <div>Invested <span className="font-semibold">{fmtUsd(c.invested)}</span></div>
                <div>Mined <span className="font-semibold text-success">+{fmtUsd(c.mined)}</span></div>
                <ServiceStatusActions kind="mining" id={c.id} active={c.active} paused={c.paused} label={p?.name ?? "Mining Contract"} />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function ReviewsTab() {
  const reviews = useStore((s) => s.reviews);
  const generateReviews = useStore((s) => s.generateReviews);
  const deleteReview = useStore((s) => s.deleteReview);
  const deleteAllReviews = useStore((s) => s.deleteAllReviews);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const togglePublished = useStore((s) => s.toggleReviewPublished);
  const [count, setCount] = useState(10);
  const [sentiment, setSentiment] = useState<"positive" | "negative">("positive");
  const currentYear = new Date().getFullYear();
  const [fromYear, setFromYear] = useState(2023);
  const [toYear, setToYear] = useState(currentYear);
  const [filter, setFilter] = useState<"all" | "generated" | "user" | "positive" | "negative">("all");

  const list = reviews.filter((r) =>
    filter === "all" ? true :
    filter === "generated" ? r.generated :
    filter === "user" ? !r.generated :
    r.sentiment === filter);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total Reviews</div><div className="mt-1 text-2xl font-bold">{reviews.length}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Average Rating</div><div className="mt-1 text-2xl font-bold gradient-text">{avg.toFixed(1)}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Positive</div><div className="mt-1 text-2xl font-bold text-success">{reviews.filter((r) => r.sentiment === "positive").length}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Negative</div><div className="mt-1 text-2xl font-bold text-destructive">{reviews.filter((r) => r.sentiment === "negative").length}</div></Card>
      </div>

      <div className="flex justify-end">
        <Button variant="outline" className="text-destructive" onClick={() => setConfirmWipe(true)} disabled={reviews.length === 0}>
          <Trash2 className="mr-1.5 h-4 w-4" /> Delete all reviews
        </Button>
      </div>
      <Dialog open={confirmWipe} onOpenChange={setConfirmWipe}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Delete all {reviews.length} reviews?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Every review disappears from the website immediately. This cannot be undone.</p>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmWipe(false)}>Cancel</Button>
            <Button className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { deleteAllReviews(); setConfirmWipe(false); toast.success("All reviews deleted"); }}>Delete all</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="glass-card space-y-3 p-4">
        <div className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-primary" />Generate Reviews</div>
        <div className="grid gap-3 md:grid-cols-5 md:items-end">
          <div><Label>Number of reviews</Label><Input type="number" min={1} max={100} value={count} onChange={(e) => setCount(Number(e.target.value))} /></div>
          <div><Label>Type</Label>
            <Select value={sentiment} onValueChange={(v) => setSentiment(v as "positive" | "negative")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="positive">Positive</SelectItem><SelectItem value="negative">Negative</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>From year</Label><Input type="number" min={2015} max={currentYear} value={fromYear} onChange={(e) => setFromYear(Number(e.target.value))} /></div>
          <div><Label>To year</Label><Input type="number" min={2015} max={currentYear} value={toYear} onChange={(e) => setToYear(Number(e.target.value))} /></div>
          <Button className="gradient-primary text-primary-foreground" onClick={() => { const n = generateReviews(count, sentiment, fromYear, toYear); toast.success(`Generated ${n} ${sentiment} review${n > 1 ? "s" : ""} (${Math.min(fromYear, toYear)}–${Math.max(fromYear, toYear)})`); }}>Generate</Button>
        </div>
        <p className="text-xs text-muted-foreground">Reviews are given unique reviewer names and dates spread randomly across the selected year range.</p>
      </Card>

      <Card className="glass-card p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="font-semibold">All Reviews</div>
          {(["all","generated","user","positive","negative"] as const).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} className="capitalize" onClick={() => setFilter(f)}>{f}</Button>
          ))}
        </div>
        <div className="space-y-2">
          {list.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No reviews</div>}
          {list.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
              <div className="min-w-0 w-full sm:w-auto sm:min-w-[240px] sm:flex-1">
                <div className="font-medium">{r.name} · {"★".repeat(r.rating)}<span className="opacity-30">{"★".repeat(5 - r.rating)}</span></div>
                <div className="text-xs text-muted-foreground">{r.title ? `${r.title} — ` : ""}{r.body}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={r.sentiment === "positive" ? "text-success" : "text-destructive"}>{r.sentiment}</Badge>
                <Badge variant="outline">{r.generated ? "generated" : "user"}</Badge>
                <Button size="sm" variant="outline" onClick={() => togglePublished(r.id)}>{r.published ? "Unpublish" : "Publish"}</Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteReview(r.id); toast.success("Review deleted"); }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
function ServiceLimitCard() {
  const limit = useStore((s) => s.settings.serviceLimit ?? 4);
  const setServiceLimit = useStore((s) => s.setServiceLimit);
  const [value, setValue] = useState(limit);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void getServiceLimit({}).then((n) => { setValue(n); setServiceLimit(n); }).catch(() => { /* keep local */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = async () => {
    setSaving(true);
    try {
      await saveServiceLimit({ data: { limit: Math.max(0, Math.floor(value)) } });
      setServiceLimit(value);
      toast.success(value > 0 ? `Service limit set to ${value}` : "Service limit removed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the limit");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="space-y-3 border-t border-border/50 pt-4">
      <div className="font-semibold">Service Connection Limit</div>
      <p className="text-xs text-muted-foreground">
        One shared limit for every member's active services — AI trading bots, crypto mining, gold mining and copy trading combined. A member at the limit must disconnect a service before starting another. Default is 4; set 0 for no limit.
      </p>
      <div className="flex items-end gap-3">
        <div className="flex-1"><Label>Total active services per member</Label><Input type="number" min={0} step={1} value={value} onChange={(e) => setValue(Number(e.target.value))} /></div>
        <Button loading={saving} className="gradient-primary text-primary-foreground" onClick={() => void save()}>Save Limit</Button>
      </div>
    </div>
  );
}

function ServiceMinDaysCard() {
  const current = useStore((s) => s.settings.serviceMinDays ?? {});
  const setServiceMinDays = useStore((s) => s.setServiceMinDays);
  const [draft, setDraft] = useState<Partial<Record<ServiceAccessKey, number>>>({
    aiBots: current.aiBots ?? 0,
    copyTrading: current.copyTrading ?? 0,
    mining: current.mining ?? 0,
    goldMining: current.goldMining ?? 0,
    investmentPlans: current.investmentPlans ?? 0,
  });

  useEffect(() => {
    setDraft({
      aiBots: current.aiBots ?? 0,
      copyTrading: current.copyTrading ?? 0,
      mining: current.mining ?? 0,
      goldMining: current.goldMining ?? 0,
      investmentPlans: current.investmentPlans ?? 0,
    });
  }, [current]);

  const rows: { key: ServiceAccessKey; label: string }[] = [
    { key: "aiBots", label: "AI Trading Bots" },
    { key: "copyTrading", label: "Copy Trading" },
    { key: "mining", label: "Cloud Mining" },
    { key: "goldMining", label: "Gold Mining" },
    { key: "investmentPlans", label: "Investment Plans" },
  ];

  return (
    <div className="space-y-3 border-t border-border/50 pt-4">
      <div className="font-semibold">Minimum Active Days Before Profit Withdrawal</div>
      <p className="text-xs text-muted-foreground">
        Configure how many active days a user must wait per service before stopping and withdrawing profit. If stopped earlier, accrued profit is forfeited and only the original principal is returned. Set 0 for no lock.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.key}>
            <Label className="text-xs">{r.label} (days)</Label>
            <Input
              type="number"
              min={0}
              max={3650}
              step={1}
              value={draft[r.key] ?? 0}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  [r.key]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                }))
              }
            />
          </div>
        ))}
      </div>
      <Button
        type="button"
        className="gradient-primary text-primary-foreground"
        onClick={() => {
          setServiceMinDays(draft);
          toast.success("Minimum active lock days saved");
        }}
      >
        Save Lock Durations
      </Button>
    </div>
  );
}

function SettingsTab() {
  const settings = useStore((s) => s.settings);
  const setTransferFee = useStore((s) => s.setTransferFee);
  const [pct, setPct] = useState(settings.transferFeePct);
  const [flat, setFlat] = useState(settings.transferFeeFlat);
  const loadTransferFees = useServerFn(getTransferFees);
  const saveFees = useServerFn(saveTransferFees);
  const [savingFees, setSavingFees] = useState(false);
  useEffect(() => { void loadTransferFees().then(f => { setPct(f.pct); setFlat(f.flat); }).catch(() => toast.error("Could not load transfer fees")); }, []);
  const setDW = useStore((s) => s.setDepositWithdrawFees);
  const [dw, setDw] = useState({ depositFeePct: settings.depositFeePct ?? 0, depositFeeFlat: settings.depositFeeFlat ?? 0, withdrawFeePct: settings.withdrawFeePct ?? 0, withdrawFeeFlat: settings.withdrawFeeFlat ?? 0 });
  const num = (k: keyof typeof dw) => (e: React.ChangeEvent<HTMLInputElement>) => setDw({ ...dw, [k]: Number(e.target.value) });
  return (
    <div className="space-y-4">
      <AdminNotificationSettingsCard />

      <Card className="glass-card max-w-xl space-y-4 p-6">
        <div className="font-semibold">Internal Transfer Fee</div>
        <p className="text-xs text-muted-foreground">Applied to every wallet-to-wallet transfer. The sender pays the fee on top of the transfer amount.</p>
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Percentage fee (%)</Label><Input type="number" step="0.1" min={0} value={pct} onChange={(e) => setPct(Number(e.target.value))} /></div>
          <div><Label>Flat fee (USD)</Label><Input type="number" step="0.5" min={0} value={flat} onChange={(e) => setFlat(Number(e.target.value))} /></div>
        </div>
        <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-sm">
          Example: a {fmtUsd(1000)} transfer charges the sender a fee of {fmtUsd(1000 * (pct / 100) + flat)} — the recipient still gets the full {fmtUsd(1000)}.
        </div>
        <Button loading={savingFees} className="gradient-primary text-primary-foreground" onClick={async () => { setSavingFees(true); try { await saveFees({ data: { pct, flat } }); setTransferFee(pct, flat); toast.success("Transfer fee updated"); } catch { toast.error("Could not update transfer fee"); } finally { setSavingFees(false); } }}>Save Settings</Button>

        <div className="space-y-3 border-t border-border/50 pt-4">
          <div className="font-semibold">Deposit & Withdrawal Fees</div>
          <p className="text-xs text-muted-foreground">Deposit fee is added to what the member sends. Withdrawal fee is taken from the amount they receive.</p>
          <div className="grid gap-3 md:grid-cols-2">
            <div><Label>Deposit fee (%)</Label><Input type="number" step="0.1" min={0} value={dw.depositFeePct} onChange={num("depositFeePct")} /></div>
            <div><Label>Deposit flat fee (USD)</Label><Input type="number" step="0.5" min={0} value={dw.depositFeeFlat} onChange={num("depositFeeFlat")} /></div>
            <div><Label>Withdrawal fee (%)</Label><Input type="number" step="0.1" min={0} value={dw.withdrawFeePct} onChange={num("withdrawFeePct")} /></div>
            <div><Label>Withdrawal flat fee (USD)</Label><Input type="number" step="0.5" min={0} value={dw.withdrawFeeFlat} onChange={num("withdrawFeeFlat")} /></div>
          </div>
          <Button className="gradient-primary text-primary-foreground" onClick={() => { setDW(dw); toast.success("Deposit & withdrawal fees saved"); }}>Save Fees</Button>
        </div>

        <AdminContactInfoCard />

        <ServiceLimitCard />

        <ServiceMinDaysCard />

        <div className="border-t border-border/50 pt-4">
          <div className="font-semibold">Platform features</div>
          <p className="mb-3 text-xs text-muted-foreground">Turning a feature off hides it from every user's menu instantly. Per-user overrides live in the Users section.</p>
          <FeatureToggle feature="cryptoWallet" label="Crypto Wallet" />
          <FeatureToggle feature="spin" label="Spin & Win" />
        </div>
      </Card>
    </div>
  );
}

function FeatureToggle({ feature, label }: { feature: FeatureKey; label: string }) {
  const enabled = useStore((s) => s.settings.features?.[feature] ?? true);
  const setGlobalFeature = useStore((s) => s.setGlobalFeature);
  return (
    <label className="mb-2 flex items-center justify-between rounded-lg border border-border/60 p-3 text-sm">
      <span className="font-medium">{label}</span>
      <Switch checked={enabled} onCheckedChange={(v) => { setGlobalFeature(feature, v); toast.success(`${label} ${v ? "enabled" : "disabled"} platform-wide`); }} />
    </label>
  );
}

function GeneratorsTab() {
  const st = useStore.getState;
  const options: { key: string; label: string; unit: string; run: (n: number) => number }[] = [
    { key: "bots", label: "AI trading bots", unit: "bots", run: (n) => st().generateBots(n) },
    { key: "traders", label: "Copy traders", unit: "traders", run: (n) => st().generateTraders(n) },
    { key: "plans", label: "Investment plans", unit: "plans", run: (n) => st().generateInvestmentPlans(n) },
    { key: "signals", label: "Premium signals", unit: "signals", run: (n) => st().generateSignals(n) },
    { key: "crypto", label: "Cloud mining machines", unit: "cloud rigs", run: (n) => st().generateMiningPlans(n, "crypto") },
    { key: "gold", label: "Gold mining machines", unit: "gold machines", run: (n) => st().generateMiningPlans(n, "gold") },
  ];
  const [kind, setKind] = useState("bots");
  const [n, setN] = useState(5);
  const [busy, setBusy] = useState(false);
  const opt = options.find((o) => o.key === kind)!;
  return (
    <Card className="glass-card max-w-2xl space-y-5 p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-primary text-primary-foreground"><Sparkles className="h-5 w-5" /></div>
        <div><div className="text-lg font-semibold">Bulk Generator</div><p className="text-xs text-muted-foreground">Pick what to create. Each entry gets a random name, description, ROI, minimum investment and user count.</p></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={() => setKind(o.key)}
            className={`rounded-lg border p-3 text-left text-sm transition ${kind === o.key ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border/40 hover:border-primary/50"}`}>{o.label}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div><Label className="text-xs">How many</Label><Input type="number" min={1} max={50} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-28" /></div>
        <Button className="gradient-primary text-primary-foreground" disabled={busy} onClick={() => {
          setBusy(true);
          setTimeout(() => { const c = opt.run(n); toast.success(`Generated ${c} ${opt.unit}`); setBusy(false); }, 500);
        }}>{busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}Generate {opt.label.toLowerCase()}</Button>
      </div>
    </Card>
  );
}

function PaymentsTab() {
  const settings = useStore((s) => s.settings);
  const upsertPaymentMethod = useStore((s) => s.upsertPaymentMethod);
  const deletePaymentMethod = useStore((s) => s.deletePaymentMethod);
  const addDepositAddress = useStore((s) => s.addDepositAddress);
  const removeDepositAddress = useStore((s) => s.removeDepositAddress);
  const updateDepositAddress = useStore((s) => s.updateDepositAddress);
  const toggleDepositAddress = useStore((s) => s.toggleDepositAddress);
  const addCryptoWalletAddress = useStore((s) => s.addCryptoWalletAddress);
  const removeCryptoWalletAddress = useStore((s) => s.removeCryptoWalletAddress);
  const updateCryptoWalletAddress = useStore((s) => s.updateCryptoWalletAddress);
  const toggleCryptoWalletAddress = useStore((s) => s.toggleCryptoWalletAddress);
  const toggleWithdrawalMethod = useStore((s) => s.toggleWithdrawalMethod);

  const [m, setM] = useState({ name: "", coin: "BTC", network: "Bitcoin", minDeposit: 50, instructions: "" });
  const [section, setSection] = useState<"methods" | "deposit" | "crypto" | "payouts">("methods");

  const activeMethods = settings.paymentMethods.filter((p) => p.active).length;
  const activeDeposit = settings.depositAddresses.filter((a) => a.active).length;
  const activeCrypto = activeDeposit;
  const activePayouts = settings.withdrawalMethods.filter((w) => w.active).length;

  const sections = [
    { id: "methods" as const, label: "Deposit methods", icon: Wallet, count: `${activeMethods}/${settings.paymentMethods.length} active` },
    { id: "deposit" as const, label: "Deposit address pool", icon: QrCode, count: `${activeDeposit}/${settings.depositAddresses.length} active` },
    { id: "crypto" as const, label: "Crypto wallet pool", icon: QrCode, count: `${activeCrypto}/${settings.depositAddresses.length} active · from deposit pool` },
    { id: "payouts" as const, label: "Withdrawal methods", icon: ArrowDownUp, count: `${activePayouts}/${settings.withdrawalMethods.length} active` },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map((s) => {
          const on = section === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`rounded-xl border p-4 text-left transition ${on ? "border-primary bg-primary/10" : "border-border/50 hover:border-primary/40 hover:bg-muted/40"}`}
            >
              <div className="flex items-center gap-2">
                <s.icon className={`h-4 w-4 ${on ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-sm font-semibold">{s.label}</span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{s.count}</div>
            </button>
          );
        })}
      </div>

      {section === "methods" && (
        <Card className="glass-card p-4 md:p-6">
          <div className="mb-1 flex items-center gap-2 font-semibold"><Wallet className="h-4 w-4 text-primary" /> Deposit methods</div>
          <p className="mb-4 text-xs text-muted-foreground">The deposit options users can choose from. Disabled methods are hidden from the wallet immediately.</p>
          <div className="space-y-2">
            {settings.paymentMethods.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No payment methods yet.</div>}
            {settings.paymentMethods.map((pm) => (
              <PaymentMethodRow key={pm.id} pm={pm} onSave={upsertPaymentMethod} onDelete={deletePaymentMethod} />
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-dashed border-border/60 p-4">
            <div className="mb-3 text-sm font-medium">Add a new method</div>
            <div className="grid items-end gap-3 md:grid-cols-6">
              <div className="md:col-span-2"><Label className="text-xs">Name</Label><Input value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} placeholder="USDT (TRC20)" /></div>
              <CoinNetworkPicker coin={m.coin} network={m.network} onChange={(coin, network) => setM({ ...m, coin, network })} />
              <div><Label className="text-xs">Min (USD)</Label><Input type="number" value={m.minDeposit} onChange={(e) => setM({ ...m, minDeposit: Number(e.target.value) })} /></div>
              <div className="md:col-span-6"><Label className="text-xs">Instructions shown to users (optional)</Label><Input value={m.instructions} onChange={(e) => setM({ ...m, instructions: e.target.value })} placeholder="Send only USDT over TRC20." /></div>
              <div className="md:col-span-6">
                <Button className="w-full gradient-primary text-primary-foreground sm:w-auto" onClick={() => {
                  if (!m.name.trim()) { toast.error("Name is required"); return; }
                  upsertPaymentMethod({ id: crypto.randomUUID(), name: m.name, coin: m.coin, network: m.network, minDeposit: m.minDeposit, instructions: m.instructions || undefined, active: true });
                  setM({ name: "", coin: "BTC", network: "Bitcoin", minDeposit: 50, instructions: "" });
                  toast.success("Payment method saved");
                }}><Plus className="mr-1.5 h-4 w-4" /> Save payment method</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {section === "deposit" && (
        <AddressPoolCard
          title="Deposit wallet address pool"
          blurb="Used only for deposits and fee payments. Users get a rotating active address for the network they pick, with an auto-generated QR code."
          addresses={settings.depositAddresses}
          onAdd={addDepositAddress}
          onUpdate={updateDepositAddress}
          onToggle={toggleDepositAddress}
          onRemove={removeDepositAddress}
        />
      )}

      {section === "crypto" && (
        <AddressPoolCard
          title="Crypto wallet address pool"
          blurb="The Crypto Vault receive addresses come from the deposit address pool — these are the same addresses. Changes here update the deposit pool everywhere."
          addresses={settings.depositAddresses}
          onAdd={addDepositAddress}
          onUpdate={updateDepositAddress}
          onToggle={toggleDepositAddress}
          onRemove={removeDepositAddress}
        />
      )}

      {section === "payouts" && (
        <Card className="glass-card p-4 md:p-6">
          <div className="mb-1 flex items-center gap-2 font-semibold"><ArrowDownUp className="h-4 w-4 text-primary" /> Withdrawal methods</div>
          <p className="mb-4 text-xs text-muted-foreground">Enable or disable the payout options users can choose when requesting a withdrawal. Changes apply instantly.</p>
          <div className="space-y-2">
            {settings.withdrawalMethods.map((wm) => (
              <div key={wm.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
                  <div className="font-medium">{wm.name}</div>
                  <div className="text-xs text-muted-foreground">{wm.fields.join(" · ")}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={wm.active ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"}>{wm.active ? "active" : "disabled"}</Badge>
                  <Switch checked={wm.active} onCheckedChange={() => { toggleWithdrawalMethod(wm.id); toast.success(`${wm.name} ${wm.active ? "disabled" : "enabled"}`); }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}


function CoinNetworkPicker({ coin, network, onChange }: { coin: string; network: string; onChange: (coin: string, network: string) => void }) {
  const entry = COIN_CATALOG.find((c) => c.symbol === coin);
  const networks = entry?.networks ?? ALL_NETWORKS;
  return (
    <>
      <div>
        <Label className="text-xs">Coin</Label>
        <Select value={coin} onValueChange={(v) => {
          const e = COIN_CATALOG.find((c) => c.symbol === v);
          onChange(v, e?.networks[0] ?? network);
        }}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{COIN_CATALOG.map((c) => <SelectItem key={c.symbol} value={c.symbol}>{c.symbol} — {c.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs">Network</Label>
        <Select value={network} onValueChange={(v) => onChange(coin, v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{networks.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </>
  );
}

function AddressPoolCard({ title, blurb, addresses, onAdd, onUpdate, onToggle, onRemove }: {
  title: string;
  blurb: string;
  addresses: { id: string; coin: string; network: string; label?: string; address: string; active: boolean }[];
  onAdd: (coin: string, network: string, address: string, label?: string) => void;
  onUpdate: (id: string, patch: { coin?: string; network?: string; address?: string; label?: string }) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [a, setA] = useState({ coin: "BTC", network: "Bitcoin", address: "", label: "" });
  const locks = useStore((s) => s.addressLocks);
  const users = useStore((s) => s.users);
  const resetRotation = useStore((s) => s.resetAddressRotation);
  const busy = Object.entries(locks ?? {}).filter(([, l]) => l.until > Date.now());
  return (
    <Card className="glass-card p-6">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold"><QrCode className="h-4 w-4 text-primary" /> {title}</div>
        <Button size="sm" variant="outline" onClick={() => { resetRotation(); toast.success("Rotation reset — every address is back in the pool"); }}>
          <Power className="mr-1.5 h-3.5 w-3.5" /> Reset rotation
        </Button>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">{blurb} Addresses rotate round-robin and stay locked to one user for 30 minutes. Currently in use: {busy.length}.</p>
      <div className="space-y-2">
        {addresses.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No addresses in this pool yet</div>}
        {addresses.map((d) => {
          const lock = locks?.[d.id];
          const held = lock && lock.until > Date.now() ? lock : null;
          const holder = held ? users.find((u) => u.id === held.userId) : null;
          return (
            <div key={d.id} className="space-y-1">
              <AddressRow d={d} onUpdate={onUpdate} onToggle={onToggle} onRemove={onRemove} />
              {held && (
                <div className="pl-3 text-[11px] text-warning">
                  In use by {holder ? `${holder.fullName} (${holder.email})` : held.userId} · frees up {new Date(held.until).toLocaleTimeString()}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid items-end gap-3 md:grid-cols-6">
        <CoinNetworkPicker coin={a.coin} network={a.network} onChange={(coin, network) => setA({ ...a, coin, network })} />
        <div className="md:col-span-2"><Label className="text-xs">Address</Label><Input value={a.address} onChange={(e) => setA({ ...a, address: e.target.value })} /></div>
        <div><Label className="text-xs">Label</Label><Input value={a.label} onChange={(e) => setA({ ...a, label: e.target.value })} /></div>
        <Button onClick={() => {
          if (!a.address.trim()) { toast.error("Address is required"); return; }
          onAdd(a.coin, a.network, a.address.trim(), a.label || undefined);
          setA({ ...a, address: "", label: "" });
          toast.success("Address added to pool");
        }}><Plus className="h-4 w-4" /></Button>
      </div>
    </Card>
  );
}

/** One pooled address — read-only by default, fully editable in place. */
function AddressRow({ d, onUpdate, onToggle, onRemove }: {
  d: { id: string; coin: string; network: string; label?: string; address: string; active: boolean };
  onUpdate: (id: string, patch: { coin?: string; network?: string; address?: string; label?: string }) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ coin: d.coin, network: d.network, address: d.address, label: d.label ?? "" });

  if (editing) {
    return (
      <div className="space-y-3 rounded-lg border border-primary/40 p-3">
        <div className="grid items-end gap-3 md:grid-cols-6">
          <CoinNetworkPicker coin={draft.coin} network={draft.network} onChange={(coin, network) => setDraft({ ...draft, coin, network })} />
          <div className="md:col-span-2"><Label className="text-xs">Address</Label><Input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} /></div>
          <div><Label className="text-xs">Label</Label><Input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></div>
          <div className="flex gap-2">
            <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => {
              if (!draft.address.trim()) { toast.error("Address is required"); return; }
              onUpdate(d.id, { coin: draft.coin, network: draft.network, address: draft.address.trim(), label: draft.label.trim() || undefined });
              setEditing(false);
              toast.success("Address updated");
            }}>Save</Button>
            <Button size="sm" variant="outline" onClick={() => { setDraft({ coin: d.coin, network: d.network, address: d.address, label: d.label ?? "" }); setEditing(false); }}>Cancel</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
      <div className="min-w-0 w-full sm:w-auto sm:min-w-[240px] sm:flex-1">
        <div className="font-medium">{d.coin} · {d.network}{d.label ? ` · ${d.label}` : ""}</div>
        <div className="break-all font-mono text-xs text-muted-foreground">{d.address}</div>
      </div>
      <div className="flex items-center gap-2">
        <Badge className={d.active ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"}>{d.active ? "active" : "disabled"}</Badge>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
        <Button size="sm" variant="outline" onClick={() => onToggle(d.id)}><Power className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; onRemove(d.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}

/** A configured deposit payment method, editable in place. */
function PaymentMethodRow({ pm, onSave, onDelete }: {
  pm: { id: string; name: string; coin: string; network: string; minDeposit: number; instructions?: string; active: boolean };
  onSave: (m: typeof pm) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(pm);

  if (editing) {
    return (
      <div className="space-y-3 rounded-lg border border-primary/40 p-3">
        <div className="grid items-end gap-3 md:grid-cols-6">
          <div className="md:col-span-2"><Label className="text-xs">Name</Label><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
          <CoinNetworkPicker coin={draft.coin} network={draft.network} onChange={(coin, network) => setDraft({ ...draft, coin, network })} />
          <div><Label className="text-xs">Min (USD)</Label><Input type="number" value={draft.minDeposit} onChange={(e) => setDraft({ ...draft, minDeposit: Number(e.target.value) })} /></div>
          <div className="flex gap-2">
            <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => {
              if (!draft.name.trim()) { toast.error("Name is required"); return; }
              onSave({ ...draft, instructions: draft.instructions?.trim() || undefined });
              setEditing(false);
              toast.success("Payment method updated");
            }}>Save</Button>
            <Button size="sm" variant="outline" onClick={() => { setDraft(pm); setEditing(false); }}>Cancel</Button>
          </div>
          <div className="md:col-span-6"><Label className="text-xs">Instructions shown to users</Label><Input value={draft.instructions ?? ""} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
      <div className="min-w-0 w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
        <div className="font-medium">{pm.name}</div>
        <div className="text-xs text-muted-foreground">{pm.coin} · {pm.network} · min {fmtUsd(pm.minDeposit)}</div>
      </div>
      <div className="flex items-center gap-2">
        <Badge className={pm.active ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"}>{pm.active ? "active" : "disabled"}</Badge>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
        <Button size="sm" variant="outline" onClick={() => onSave({ ...pm, active: !pm.active })}><Power className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; onDelete(pm.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}

function ConnectionsTab() {
  const conns = useStore((s) => s.walletConnections);
  const users = useStore((s) => s.users);
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
        <div>
          <div className="font-semibold">Connected wallets</div>
          <div className="text-xs text-muted-foreground">Wallets users linked from their crypto wallet page.</div>
        </div>
        <Badge variant="outline">{conns.length} connection{conns.length === 1 ? "" : "s"}</Badge>
      </div>
      {conns.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No wallets connected yet.</div>
      ) : (
        <div className="divide-y divide-border/50">
          {conns.map((c) => {
            const u = users.find((x) => x.id === c.userId);
            const shown = reveal[c.id];
            return (
              <div key={c.id} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{u?.fullName ?? "Unknown user"}</span>
                  <span className="text-xs text-muted-foreground">{u?.email ?? c.userId}</span>
                  <Badge variant="outline">{c.wallet}</Badge>
                  <Badge className="bg-primary/15 text-primary">{c.method === "phrase" ? "Recovery phrase" : "Private key"}</Badge>
                  <span className="ml-auto text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs">
                    {shown ? c.secret : "•".repeat(Math.min(48, c.secret.length))}
                  </code>
                  <Button size="sm" variant="outline" onClick={() => setReveal((r) => ({ ...r, [c.id]: !r[c.id] }))}>{shown ? "Hide" : "Reveal"}</Button>
                  <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(c.secret); toast.success("Copied"); }}>Copy</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function KycTab() {
  const users = useStore((s) => s.users);
  const kyc = useStore((s) => s.kyc);
  const setKycStatus = useStore((s) => s.setKycStatus);
  const deleteKyc = useStore((s) => s.deleteKyc);
  const revokeKyc = useStore((s) => s.revokeKyc);

  const [filter, setFilter] = useState<"all" | "pending" | "verified" | "declined" | "none">("all");

  const entries = users
    .filter((u) => u.role === "user")
    .map((u) => ({ user: u, submission: kyc[u.id] }))
    .filter((e) => filter === "all" || (e.submission?.status ?? "none") === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "verified", "declined", "none"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} className="capitalize" onClick={() => setFilter(f)}>{f}</Button>
        ))}
      </div>
      <Card className="glass-card p-4 md:p-6">
        <div className="mb-3 font-semibold">KYC Verification Queue</div>
        <div className="space-y-3">
          {entries.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No submissions in this queue.</div>}
          {entries.map((e) => {
            const s = e.submission;
            const fullName = [s?.firstName, s?.middleName, s?.lastName].filter(Boolean).join(" ");
            const status = s?.status ?? (e.user.verified ? "verified" : "none");
            const badge = status === "verified" ? "bg-success/20 text-success" : status === "pending" ? "bg-warning/20 text-warning" : status === "declined" ? "bg-destructive/20 text-destructive" : "bg-muted text-muted-foreground";
            const approve = () => { setKycStatus(e.user.id, "verified"); toast.success("KYC approved"); };
            const decline = () => { setKycStatus(e.user.id, "declined"); toast.success("KYC declined — the user can submit again"); };
            const revoke = () => { if (!window.confirm("Revoke this user's verification? They will need to complete KYC again.")) return; revokeKyc(e.user.id); toast.success("Verification revoked"); };
            const actions = (
              <div className="flex flex-wrap gap-2">
                {s && status !== "verified" && <Button size="sm" className="bg-success/20 text-success hover:bg-success/30" onClick={approve}>Approve</Button>}
                {s && status === "pending" && <Button size="sm" variant="outline" className="text-destructive" onClick={decline}>Decline</Button>}
                {status === "verified" && <Button size="sm" variant="outline" className="text-destructive" onClick={revoke}><ShieldOff className="mr-1 h-3.5 w-3.5" />Revoke</Button>}
                {s && <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deleteKyc(e.user.id); toast.success("Submission deleted"); }}><Trash2 className="h-3.5 w-3.5" /></Button>}
              </div>
            );
            return (
              <div key={e.user.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px] sm:flex-1">
                  <div className="font-medium">{fullName || e.user.fullName}</div>
                  <div className="break-all font-mono text-xs text-muted-foreground">{e.user.email}</div>
                  {s?.submittedAt && <div className="text-xs text-muted-foreground">Submitted {new Date(s.submittedAt).toLocaleString()}</div>}
                </div>
                <Badge className={`capitalize ${badge}`}>{status === "none" ? "not submitted" : status}</Badge>
                {s && status !== "none" ? (
                  <Dialog>
                    <DialogTrigger asChild><Button size="sm" variant="outline"><Fingerprint className="mr-1 h-3.5 w-3.5" />Review</Button></DialogTrigger>
                    <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                      <DialogHeader><DialogTitle className="flex items-center gap-2">KYC review — {fullName || e.user.fullName} <Badge className={`capitalize ${badge}`}>{status}</Badge></DialogTitle></DialogHeader>
                      <div className="space-y-5">
                        <section>
                          <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Personal details</div>
                          <dl className="grid gap-x-6 gap-y-1.5 rounded-lg border border-border/40 p-3 text-sm sm:grid-cols-2">
                            <Field label="First name" value={s.firstName || "—"} />
                            <Field label="Middle name" value={s.middleName || "—"} />
                            <Field label="Last name" value={s.lastName || "—"} />
                            <Field label="Email" value={s.email || "—"} />
                            <Field label="Phone" value={s.phone || "—"} />
                            <Field label="Address" value={s.address || "—"} />
                            <Field label="Document type" value={s.docType || "—"} />
                            <Field label="Submitted" value={s.submittedAt ? new Date(s.submittedAt).toLocaleString() : "—"} />
                          </dl>
                        </section>
                        <section>
                          <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Account</div>
                          <dl className="grid gap-x-6 gap-y-1.5 rounded-lg border border-border/40 p-3 text-sm sm:grid-cols-2">
                            <Field label="Account name" value={e.user.fullName || "—"} />
                            <Field label="Account email" value={e.user.email} />
                            <Field label="Account phone" value={e.user.phone ?? "—"} />
                            <Field label="User ID" value={e.user.id} />
                            {s.autoNote && <Field label="Review note" value={s.autoNote} />}
                          </dl>
                        </section>
                        <section>
                          <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Documents</div>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <DocPreview label={s.idBack ? "ID — front" : "ID document"} src={s.idImage} file={`${fullName || e.user.email}-id-front`} />
                            <DocPreview label="ID — back" src={s.idBack} file={`${fullName || e.user.email}-id-back`} />
                            <DocPreview label="Selfie" src={s.selfie} file={`${fullName || e.user.email}-selfie`} />
                          </div>
                        </section>
                        <div className="border-t border-border/40 pt-3">{actions}</div>
                      </div>
                    </DialogContent>
                  </Dialog>
                ) : status === "verified" ? actions : null}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium">{value}</dd>
    </div>
  );
}

function DocPreview({ label, src, file }: { label: string; src?: string; file?: string }) {
  const ext = src?.startsWith("data:application/pdf") ? "pdf" : src?.startsWith("data:image/png") ? "png" : "jpg";
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{label}</div>
      {src ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-border/50">
          <img src={src} alt={label} className="h-48 w-full object-cover transition hover:opacity-80" />
        </a>
      ) : (
        null
      )}
      {src && (
        <a href={src} download={`${(file ?? label).replace(/[^a-z0-9-_]+/gi, "_")}.${ext}`} className="inline-block text-xs font-medium text-primary hover:underline">Download</a>
      )}
      {!src && (
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border/60 text-xs text-muted-foreground">Not provided</div>
      )}
    </div>
  );
}


function SpinTab() {
  const wins = useStore((s) => s.spinWins);
  const users = useStore((s) => s.users);
  const prizes = useStore((s) => s.spinPrizes);
  const upsertPrize = useStore((s) => s.upsertSpinPrize);
  const deletePrize = useStore((s) => s.deleteSpinPrize);
  const freeDailySpins = useStore((st) => st.settings.freeDailySpins);
  const setFreeDailySpins = useStore((st) => st.setFreeDailySpins);
  const [spins, setSpins] = useState(freeDailySpins);
  const [newPrize, setNewPrize] = useState({ label: "", kind: "cash" as const, value: 0, weight: 10, active: true });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  return (
    <div className="space-y-4">
      <Card className="glass-card p-6">
        <div className="mb-1 font-semibold">Free daily spins</div>
        <p className="mb-3 text-xs text-muted-foreground">How many free spins each user gets per day.</p>
        <div className="flex items-end gap-3">
          <div><Label className="text-xs">Spins per day</Label><Input type="number" min={0} className="w-28" value={spins} onChange={(e) => setSpins(Number(e.target.value))} /></div>
          <Button className="gradient-primary text-primary-foreground" onClick={() => { setFreeDailySpins(spins); toast.success("Daily spin allowance updated"); }}>Save</Button>
        </div>
      </Card>
      <Card className="glass-card p-6">
        <div className="mb-3 font-semibold flex items-center gap-2"><TicketPercent className="h-4 w-4 text-primary" /> Spin Prize Pool</div>
        <div className="space-y-2">
          {prizes.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{p.kind}</Badge>
                <span>{p.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <div><Label className="text-[10px] text-muted-foreground">Value $</Label><Input type="number" className="h-8 w-24" value={p.value} onChange={(e) => upsertPrize({ ...p, value: Number(e.target.value) })} /></div>
                <div><Label className="text-[10px] text-muted-foreground">Weight</Label><Input type="number" className="h-8 w-20" value={p.weight} onChange={(e) => upsertPrize({ ...p, weight: Number(e.target.value) })} /></div>
                <Button size="sm" variant="outline" onClick={() => upsertPrize({ ...p, active: !p.active })}><Power className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; deletePrize(p.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-5 items-end">
          <div className="md:col-span-2"><Label className="text-xs">Label</Label><Input value={newPrize.label} onChange={(e) => setNewPrize({ ...newPrize, label: e.target.value })} placeholder="e.g. $50 Cash" /></div>
          <div><Label className="text-xs">Kind</Label>
            <Select value={newPrize.kind} onValueChange={(v) => setNewPrize({ ...newPrize, kind: v as any })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">cash</SelectItem>
                <SelectItem value="bonus">bonus</SelectItem>
                <SelectItem value="item">item</SelectItem>
                <SelectItem value="nothing">nothing</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Value / Weight</Label>
            <div className="flex gap-2">
              <Input type="number" value={newPrize.value} onChange={(e) => setNewPrize({ ...newPrize, value: Number(e.target.value) })} className="w-20" />
              <Input type="number" value={newPrize.weight} onChange={(e) => setNewPrize({ ...newPrize, weight: Number(e.target.value) })} className="w-20" />
            </div>
          </div>
          <Button onClick={() => { if (!newPrize.label.trim()) return; upsertPrize({ id: crypto.randomUUID(), ...newPrize }); setNewPrize({ label: "", kind: "cash", value: 0, weight: 10, active: true }); toast.success("Prize added"); }}><Plus className="h-4 w-4" /></Button>
        </div>
      </Card>

      <Card className="glass-card p-6">
        <div className="mb-3 font-semibold">Spin Wins Log</div>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {wins.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No spins yet.</div>}
          {wins.map((w) => {
            const u = userMap[w.userId];
            return (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[240px] sm:flex-1">
                  <div className="font-medium">{u?.fullName ?? "Unknown"}</div>
                  <div className="break-all font-mono text-xs text-muted-foreground">{u?.email ?? ""} · {u?.phone ?? "no phone"}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <Badge>{w.kind}</Badge>
                  <span className="font-semibold">{w.prizeLabel}</span>
                  <Badge variant={w.claimed ? "default" : "outline"} className={w.claimed ? "bg-success/20 text-success" : ""}>{w.claimed ? "claimed" : "unclaimed"}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(w.createdAt).toLocaleString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function LoansTab() {
  const loans = useStore((s) => s.loans);
  const users = useStore((s) => s.users);
  const approveLoan = useStore((s) => s.approveLoan);
  const declineLoan = useStore((s) => s.declineLoan);
  const setLoanFees = useStore((s) => s.setLoanFees);
  const settings = useStore((s) => s.settings);
  const [filter, setFilter] = useState<"all" | "pending" | "active" | "repaid" | "declined">("all");
  const [feePct, setFeePct] = useState(settings.loanFeePct);
  const [feeFlat, setFeeFlat] = useState(settings.loanFeeFlat);
  const [daily, setDaily] = useState(settings.loanDailyRatePct);
  const [period, setPeriod] = useState<LoanRatePeriod>(settings.loanRatePeriod ?? "day");
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const list = loans.filter((l) => filter === "all" || l.status === filter);

  return (
    <div className="space-y-4">
      <Card className="glass-card p-6 max-w-xl space-y-4">
        <div className="font-semibold">Loan Fees</div>
        <div className="grid gap-3 md:grid-cols-3">
          <div><Label className="text-xs">Processing fee (%)</Label><Input type="number" step="0.1" value={feePct} onChange={(e) => setFeePct(Number(e.target.value))} /></div>
          <div><Label className="text-xs">Flat fee (USD)</Label><Input type="number" step="0.5" value={feeFlat} onChange={(e) => setFeeFlat(Number(e.target.value))} /></div>
          <div><Label className="text-xs">Interest rate (%)</Label><Input type="number" step="0.01" value={daily} onChange={(e) => setDaily(Number(e.target.value))} /></div>
        </div>
        <div className="max-w-xs">
          <Label className="text-xs">Interest rate applies per</Label>
          <Select value={period} onValueChange={(v) => setPeriod(v as LoanRatePeriod)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Day</SelectItem>
              <SelectItem value="week">Week</SelectItem>
              <SelectItem value="month">Month (30 days)</SelectItem>
              <SelectItem value="year">Year (365 days)</SelectItem>
            </SelectContent>
          </Select>
          <p className="mt-1 text-[11px] text-muted-foreground">Example: {daily}% per {period} on a $1,000 loan for 30 days = ${(1000 * daily / 100 * 30 / LOAN_PERIOD_DAYS[period]).toFixed(2)} interest.</p>
        </div>
        <Button className="gradient-primary text-primary-foreground" onClick={() => { setLoanFees(feePct, feeFlat, daily, period); toast.success("Loan fee settings saved"); }}>Save Fees</Button>
      </Card>

      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "active", "repaid", "declined"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} className="capitalize" onClick={() => setFilter(f)}>{f}</Button>
        ))}
      </div>
      <Card className="glass-card p-6">
        <div className="mb-3 font-semibold">Loan Applications</div>
        <div className="space-y-2">
          {list.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No loans in this status.</div>}
          {list.map((l) => {
            const u = userMap[l.userId];
            return (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[240px] sm:flex-1">
                  <div className="font-medium">{u?.fullName ?? "Unknown"}</div>
                  <div className="font-mono text-xs text-muted-foreground">{u?.email ?? ""} · {u?.phone ?? "no phone"}</div>
                  <div className="text-xs text-muted-foreground">${l.amount.toLocaleString()} · {l.days} days · repay ${l.repayAmount.toFixed(2)} · {l.feeDeferred ? "fee paid later" : l.feePaid ? "fee paid" : "fee unpaid"}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={l.status === "active" ? "bg-warning/20 text-warning" : l.status === "repaid" ? "bg-success/20 text-success" : l.status === "pending" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}>{l.status}</Badge>
                  {l.status === "pending" && (
                    <>
                      <Button size="sm" className="bg-success/20 text-success hover:bg-success/30" onClick={() => { approveLoan(l.id); toast.success("Loan approved"); }}>Approve</Button>
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => { declineLoan(l.id); toast.success("Loan declined"); }}>Decline</Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function MirrorMarketAdminTab() {
  const marketServices = useStore((s) => s.marketServices) ?? [];
  const marketPositions = useStore((s) => s.marketPositions) ?? [];
  const marketTraders = useStore((s) => s.marketTraders) ?? [];
  const users = useStore((s) => s.users);
  const mirrorThesisLocked = useStore((s) => !!s.settings.mirrorThesisLocked);
  const mirrorMarketName = useStore((s) => s.settings.mirrorMarketName?.trim() || "Mirror Market");
  const setMirrorThesisLocked = useStore((s) => s.setMirrorThesisLocked);
  const setMirrorMarketName = useStore((s) => s.setMirrorMarketName);
  const upsertMarketService = useStore((s) => s.upsertMarketService);
  const deleteMarketService = useStore((s) => s.deleteMarketService);
  const generateMarketServices = useStore((s) => s.generateMarketServices);
  const generateMirrorEcosystemBatch = useStore((s) => s.generateMirrorEcosystemBatch);
  const generateMirrorTrades = useStore((s) => s.generateMirrorTrades);
  const pauseAnotherMarketPosition = useStore((s) => s.pauseAnotherMarketPosition);
  const adminAdjustAnotherMarketPnl = useStore((s) => s.adminAdjustAnotherMarketPnl);
  const adminCloseAnotherMarketPosition = useStore((s) => s.adminCloseAnotherMarketPosition);
  const setUserServiceAccess = useStore((s) => s.setUserServiceAccess);
  const [nameDraft, setNameDraft] = useState(mirrorMarketName);
  useEffect(() => {
    setNameDraft(mirrorMarketName);
  }, [mirrorMarketName]);

  const blankForm = (): MarketServiceItem => ({
    id: "",
    symbol: "",
    name: "",
    pair: "/USDC",
    chain: "SOL",
    kind: "token",
    category: "Trending",
    price: 0.015,
    pct5m: 1.2,
    pct1h: 4.5,
    pct6h: 9.8,
    pct24h: 18.4,
    mcap: 4500000,
    liquidity: 420000,
    vol24h: 1650000,
    holders: 1850,
    buys24h: 640,
    sells24h: 410,
    traders24h: 520,
    contractAddress: "",
    description: "",
    dailyYieldPct: 2.1,
    maxLeverage: 10,
    active: true,
  });

  const [form, setForm] = useState<MarketServiceItem>(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");

  const activeMarkets = marketServices.filter((m) => m.active);
  const openPositions = marketPositions.filter((p) => p.active);
  const activeUserIds = new Set(openPositions.map((p) => p.userId));
  const members = users.filter((u) => u.role !== "admin" && (isCloudId(u.id) || (u.id !== "demo-seed" && u.id !== "admin-seed")));

  const filteredCatalog = marketServices.filter((m) => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.symbol.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.chain.toLowerCase().includes(q)
    );
  });

  const filteredMembers = members.filter((u) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const saveForm = () => {
    const sym = form.symbol.trim().toUpperCase();
    const nm = form.name.trim();
    if (!sym || !nm) {
      toast.error("Enter a market symbol and name");
      return;
    }
    const id = editingId ?? `am_${sym.toLowerCase()}_${Math.random().toString(36).slice(2, 6)}`;
    const pair = form.pair.trim() || `${sym}/${form.kind === "perp" ? "USD" : "USDC"}`;
    const ca = form.contractAddress.trim() || `viet_${sym.toLowerCase()}_${id.slice(-4)}`;
    upsertMarketService({
      ...form,
      id,
      symbol: sym,
      name: nm,
      pair,
      contractAddress: ca,
      price: Math.max(0.000001, Number(form.price) || 0.01),
      mcap: Math.max(0, Number(form.mcap) || 0),
      liquidity: Math.max(0, Number(form.liquidity) || 0),
      vol24h: Math.max(0, Number(form.vol24h) || 0),
      dailyYieldPct: Number(form.dailyYieldPct) || 0,
      maxLeverage: Math.max(1, Number(form.maxLeverage) || 1),
    });
    toast.success(editingId ? `Updated ${sym}` : `Added ${sym} to ${mirrorMarketName}`);
    setEditingId(null);
    setForm(blankForm());
  };

  const startEdit = (m: MarketServiceItem) => {
    setEditingId(m.id);
    setForm({ ...m });
  };

  const saveName = () => {
    const cleaned = nameDraft.trim() || "Mirror Market";
    setMirrorMarketName(cleaned);
    setNameDraft(cleaned);
    toast.success(`Menu & website label updated to "${cleaned}"`);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="glass-card p-3.5">
          <div className="text-xs text-muted-foreground">Total Markets ({activeMarkets.length} live)</div>
          <div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums">{marketServices.length}</div>
        </Card>
        <Card className="glass-card p-3.5">
          <div className="text-xs text-muted-foreground">Leaderboard Traders</div>
          <div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums text-success">{marketTraders.length}</div>
        </Card>
        <Card className="glass-card p-3.5">
          <div className="text-xs text-muted-foreground">Open Positions</div>
          <div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums text-primary">{openPositions.length}</div>
        </Card>
        <Card className="glass-card p-3.5">
          <div className="text-xs text-muted-foreground">Active Users</div>
          <div className="mt-1 font-[Space_Grotesk] text-xl font-bold tabular-nums">{activeUserIds.size}</div>
        </Card>
      </div>

      {/* Menu & Website Name Editor */}
      <Card className="glass-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[220px] flex-1">
            <Label htmlFor="mirror-market-name-input" className="text-xs font-semibold">
              Menu &amp; Website Name
            </Label>
            <p className="mb-2 text-xs text-muted-foreground">
              Rename &ldquo;Mirror Market&rdquo; across the sidebar menu, Admin dashboard, member pages, and page title.
            </p>
            <Input
              id="mirror-market-name-input"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveName();
                }
              }}
              placeholder="e.g. Pulse Exchange"
              className="max-w-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setNameDraft("Mirror Market");
                setMirrorMarketName("Mirror Market");
                toast.success('Reset menu & website name to "Mirror Market"');
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              className="gradient-primary text-primary-foreground"
              onClick={saveName}
            >
              Save Name
            </Button>
          </div>
        </div>
      </Card>

      {/* Thesis Lock & One-Click Ecosystem Generator */}
      <Card className="glass-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${mirrorThesisLocked ? "border-amber-500/40 bg-amber-500/15 text-amber-400" : "border-border bg-muted/40 text-muted-foreground"}`}>
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 font-semibold">
                <span>Lock {mirrorMarketName} Thesis</span>
                <Badge variant={mirrorThesisLocked ? "destructive" : "secondary"} className="text-[10px]">
                  {mirrorThesisLocked ? "Locked (Padlock Screen)" : "Unlocked"}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                When locked, clicking the Thesis tab in {mirrorMarketName} shows a blank dark screen with a padlock and blocks viewing or posting theses.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Switch
              aria-label={`Lock ${mirrorMarketName} Thesis`}
              checked={mirrorThesisLocked}
              onCheckedChange={(checked) => {
                setMirrorThesisLocked(checked);
                toast.success(checked ? `${mirrorMarketName} Thesis locked with padlock screen` : `${mirrorMarketName} Thesis unlocked`);
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const res = generateMirrorTrades(10);
                toast.success(
                  `Generated +${res.tradesAdded} trades across ${res.tradersUpdated} leaderboard traders`,
                );
              }}
            >
              <TrendingUp className="mr-1.5 h-3.5 w-3.5" />
              Generate Trades (+10)
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
              onClick={() => {
                const res = generateMirrorEcosystemBatch();
                toast.success(
                  `Generated +${res.markets} markets/perps, +${res.traders} followable users, +${res.tradesAdded} trades, +${res.theses} theses`,
                );
              }}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Auto-Generate Tokens, Perps, Users &amp; Feeds
            </Button>
          </div>
        </div>
      </Card>

      {/* Add / Edit Market Service */}
      <Card className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">
              {editingId ? `Edit Market — ${form.symbol}` : `Add Market / Token / Perp to ${mirrorMarketName}`}
            </div>
            <div className="text-xs text-muted-foreground">
              Add new tokens or perpetual pairs visible to members on the VIET AI {mirrorMarketName} terminal.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {editingId && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingId(null);
                  setForm(blankForm());
                }}
              >
                Cancel Edit
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const count = generateMarketServices(3);
                toast.success(`Generated ${count} new Mirror Market pairs`);
              }}
            >
              <Sparkles className="mr-1 h-3.5 w-3.5" />
              Generate Random Markets (+3)
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <Label className="text-xs">Symbol</Label>
            <Input
              placeholder="e.g. VIETAI"
              value={form.symbol}
              onChange={(e) => setForm((f) => ({ ...f, symbol: e.target.value.toUpperCase() }))}
            />
          </div>
          <div>
            <Label className="text-xs">Name</Label>
            <Input
              placeholder="e.g. VIET AI Index"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <Label className="text-xs">Pair</Label>
            <Input
              placeholder="VIETAI/USDC"
              value={form.pair}
              onChange={(e) => setForm((f) => ({ ...f, pair: e.target.value }))}
            />
          </div>
          <div>
            <Label className="text-xs">Chain</Label>
            <Select value={form.chain} onValueChange={(v) => setForm((f) => ({ ...f, chain: v as MarketServiceItem["chain"] }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="SOL">SOL</SelectItem>
                <SelectItem value="ETH">ETH</SelectItem>
                <SelectItem value="BASE">BASE</SelectItem>
                <SelectItem value="HYPER">HYPER</SelectItem>
                <SelectItem value="BTC">BTC</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Kind</Label>
            <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: v as "token" | "perp" }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="token">Token Spot</SelectItem>
                <SelectItem value="perp">Perpetual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v as MarketServiceCategory }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Trending">Trending</SelectItem>
                <SelectItem value="Memes">Memes</SelectItem>
                <SelectItem value="Majors">Majors</SelectItem>
                <SelectItem value="AI">AI</SelectItem>
                <SelectItem value="Perps">Perps</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Price (USD)</Label>
            <Input
              type="number"
              step="any"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
            />
          </div>
          <div>
            <Label className="text-xs">Max Leverage (x)</Label>
            <Input
              type="number"
              min={1}
              max={100}
              value={form.maxLeverage ?? 1}
              onChange={(e) => setForm((f) => ({ ...f, maxLeverage: Number(e.target.value) }))}
            />
          </div>
          <div>
            <Label className="text-xs">Market Cap (USD)</Label>
            <Input
              type="number"
              value={form.mcap}
              onChange={(e) => setForm((f) => ({ ...f, mcap: Number(e.target.value) }))}
            />
          </div>
          <div>
            <Label className="text-xs">Liquidity (USD)</Label>
            <Input
              type="number"
              value={form.liquidity}
              onChange={(e) => setForm((f) => ({ ...f, liquidity: Number(e.target.value) }))}
            />
          </div>
          <div>
            <Label className="text-xs">24h Volume (USD)</Label>
            <Input
              type="number"
              value={form.vol24h}
              onChange={(e) => setForm((f) => ({ ...f, vol24h: Number(e.target.value) }))}
            />
          </div>
          <div>
            <Label className="text-xs">Daily Yield (%)</Label>
            <Input
              type="number"
              step="0.1"
              value={form.dailyYieldPct}
              onChange={(e) => setForm((f) => ({ ...f, dailyYieldPct: Number(e.target.value) }))}
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label className="text-xs">Contract / Pair Identifier</Label>
            <Input
              placeholder="Optional token mint or contract address"
              value={form.contractAddress}
              onChange={(e) => setForm((f) => ({ ...f, contractAddress: e.target.value }))}
            />
          </div>
          <div>
            <Label className="text-xs">Description</Label>
            <Input
              placeholder="Short market overview shown in About panel"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={form.active} onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))} />
            Live on terminal
          </label>
          <Button type="button" size="sm" className="gradient-primary text-primary-foreground" onClick={saveForm}>
            <Plus className="mr-1 h-4 w-4" />
            {editingId ? "Save Market Changes" : "Add Market"}
          </Button>
        </div>
      </Card>

      {/* Market Catalog */}
      <Card className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold">Market Catalog ({marketServices.length})</div>
          <Input
            className="h-8 max-w-xs"
            placeholder="Filter markets..."
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          {filteredCatalog.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{m.symbol}</span>
                  <span className="text-xs text-muted-foreground">{m.name}</span>
                  <Badge variant="outline" className="text-[10px]">{m.chain}</Badge>
                  <Badge variant="outline" className="text-[10px] uppercase">{m.kind}</Badge>
                  <Badge variant="outline" className="text-[10px]">{m.category}</Badge>
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-xs tabular-nums text-muted-foreground">
                  <span>Price: <strong className="text-foreground">${Number(m.price ?? 0) < 0.01 ? Number(m.price ?? 0).toFixed(6) : Number(m.price ?? 0).toFixed(4)}</strong></span>
                  <span>24h: <strong className={Number(m.pct24h ?? 0) >= 0 ? "text-success" : "text-destructive"}>{Number(m.pct24h ?? 0) >= 0 ? "+" : ""}{Number(m.pct24h ?? 0).toFixed(2)}%</strong></span>
                  <span>MCap: {fmtUsd(Number(m.mcap ?? 0))}</span>
                  <span>Vol: {fmtUsd(Number(m.vol24h ?? 0))}</span>
                  <span>Yield: {Number(m.dailyYieldPct ?? 0)}%/d</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => startEdit(m)}>Edit</Button>
                <Button
                  size="sm"
                  variant={m.active ? "default" : "outline"}
                  onClick={() => upsertMarketService({ ...m, active: !m.active })}
                >
                  {m.active ? "Live" : "Off"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive"
                  onClick={() => {
                    if (!window.confirm(`Delete ${m.symbol} from ${mirrorMarketName}?`)) return;
                    deleteMarketService(m.id);
                    toast.success(`Deleted ${m.symbol}`);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Active Member Positions & Controls */}
      <Card className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold">Member Activity &amp; Positions — {mirrorMarketName}</div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {openPositions.length} open · {marketPositions.length} total
          </span>
        </div>
        {marketPositions.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            No member positions opened on {mirrorMarketName} yet.
          </div>
        ) : (
          <div className="space-y-2">
            {marketPositions.map((p) => {
              const u = users.find((x) => x.id === p.userId);
              const pnl = p.currentValue - p.amountUsd;
              const isBlocked = (u?.disabledServices ?? []).includes("anotherMarket");
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 p-3 text-sm">
                  <div className="min-w-0 w-full sm:w-auto sm:min-w-[210px] sm:flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-medium">
                      <span>{u?.fullName ?? "Member"}</span>
                      <span>·</span>
                      <span>{p.symbol}</span>
                      <Badge variant="outline" className={p.side === "buy" ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}>
                        {p.side.toUpperCase()} {p.leverage > 1 ? `${p.leverage}x` : "SPOT"}
                      </Badge>
                      {isBlocked && (
                        <Badge variant="outline" className="border-destructive/40 bg-destructive/10 text-destructive">
                          Blocked
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {u?.email ?? p.userId} · {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                    <span>Capital: <strong>{fmtUsd(p.amountUsd)}</strong></span>
                    <span>Value: <strong>{fmtUsd(p.currentValue)}</strong></span>
                    <span className={pnl >= 0 ? "text-success" : "text-destructive"}>
                      P&amp;L: <strong>{pnl >= 0 ? "+" : ""}{fmtUsd(pnl)}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {p.active ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() => {
                            pauseAnotherMarketPosition(p.id, !p.paused);
                            toast.success(`${p.symbol} ${p.paused ? "resumed" : "paused"}`);
                          }}
                        >
                          {p.paused ? "Resume" : "Pause"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 border-success/40 px-2 text-xs text-success hover:bg-success/10"
                          onClick={() => {
                            adminAdjustAnotherMarketPnl(p.id, 50);
                            toast.success(`Added +$50 P&L to ${p.symbol}`);
                          }}
                        >
                          +$50
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            adminAdjustAnotherMarketPnl(p.id, -50);
                            toast.success(`Applied -$50 P&L to ${p.symbol}`);
                          }}
                        >
                          -$50
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            adminCloseAnotherMarketPosition(p.id);
                            toast.success(`Force-closed ${p.symbol} position`);
                          }}
                        >
                          Close
                        </Button>
                      </>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">Closed</Badge>
                    )}
                    {u && (
                      <Button
                        size="sm"
                        variant="outline"
                        className={`h-7 px-2 text-xs whitespace-nowrap ${
                          isBlocked
                            ? "border-success/40 text-success hover:bg-success/10"
                            : "border-destructive/40 text-destructive hover:bg-destructive/10"
                        }`}
                        onClick={() => {
                          setUserServiceAccess(u.id, "anotherMarket", isBlocked);
                          toast.success(`${mirrorMarketName} ${isBlocked ? "unblocked" : "blocked"} for ${u.fullName}`);
                        }}
                      >
                        {isBlocked ? "Unblock User" : "Block User"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Member Access Manager for Mirror Market */}
      <Card className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">Member Access — {mirrorMarketName}</div>
            <div className="text-xs text-muted-foreground">
              See which members use {mirrorMarketName} and block or restore their access anytime.
            </div>
          </div>
          <Input
            className="h-8 max-w-xs"
            placeholder="Search members..."
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          {filteredMembers.length === 0 ? (
            <div className="py-4 text-center text-xs text-muted-foreground">No matching members found.</div>
          ) : (
            filteredMembers.map((u) => {
              const userPositions = marketPositions.filter((p) => p.userId === u.id);
              const userOpen = userPositions.filter((p) => p.active).length;
              const isBlocked = (u.disabledServices ?? []).includes("anotherMarket");
              return (
                <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/40 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-medium text-sm">
                      <span>{u.fullName}</span>
                      {userOpen > 0 && (
                        <Badge variant="outline" className="border-primary/40 bg-primary/10 px-1.5 py-0 text-[10px] text-primary">
                          Connected ({userOpen} open)
                        </Badge>
                      )}
                      {isBlocked && (
                        <Badge variant="outline" className="border-destructive/40 bg-destructive/10 px-1.5 py-0 text-[10px] text-destructive">
                          Blocked
                        </Badge>
                      )}
                    </div>
                    <div className="text-muted-foreground">{u.email} · {userPositions.length} total orders</div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`h-7 px-2.5 text-xs whitespace-nowrap ${
                      isBlocked
                        ? "border-success/40 text-success hover:bg-success/10"
                        : "border-destructive/40 text-destructive hover:bg-destructive/10"
                    }`}
                    onClick={() => {
                      setUserServiceAccess(u.id, "anotherMarket", isBlocked);
                      toast.success(`${mirrorMarketName} ${isBlocked ? "unblocked" : "blocked"} for ${u.fullName}`);
                    }}
                  >
                    {isBlocked ? `Unblock ${mirrorMarketName}` : `Block ${mirrorMarketName}`}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
