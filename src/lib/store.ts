import { create } from "zustand";
import { cryptoRate } from "./currency";
import { notifyAdmin, notifyEmail, supportReceipt, usd as money } from "./notify";
import { persist } from "zustand/middleware";
import { cloudMirror, isCloudId, type ServiceAccessKey } from "./cloud-bridge";
import { setSilentImpersonation } from "./session-guard";
import { pickUniqueAvatarId } from "../components/mirror-avatar-ids";

export type { ServiceAccessKey };

export const ACCOUNT_RESTRICTED_MESSAGE =
  "Your account has been Restricted due to certain Activities.";
export const SERVICE_BLOCKED_MESSAGE =
  "You have been blocked from using this service, try again later or find another service to use.";

export const ALL_SERVICE_KEYS: { key: ServiceAccessKey; label: string }[] = [
  { key: "aiBots", label: "AI Trading Bots" },
  { key: "copyTrading", label: "Copy Trading" },
  { key: "anotherMarket", label: "Mirror Market" },
  { key: "mining", label: "Crypto Mining" },
  { key: "goldMining", label: "Gold Mining" },
  { key: "investmentPlans", label: "Investment Plans" },
  { key: "signals", label: "Premium Signals" },
];

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: "user" | "admin";
  suspended: boolean;
  restricted?: boolean;
  restrictedReason?: string;
  verified: boolean;
  twoFA: boolean;
  referralCode: string;
  referredBy?: string | null;
  createdAt: string;
  avatar?: string;
  avatarId?: string;
  /** per-user feature overrides — undefined means "follow the global setting" */
  cryptoWalletEnabled?: boolean;
  spinEnabled?: boolean;
  agentEnabled?: boolean;
  withdrawalsEnabled?: boolean;
  cashoutEnabled?: boolean;
  withdrawalReason?: string;
  cashoutReason?: string;
  disabledServices?: ServiceAccessKey[];
  serviceBlockedReason?: string;
};

export type Wallet = {
  balance: number;
  totalProfit: number;
  totalDeposit: number;
  totalWithdrawal: number;
  bonus: number;
  /** Profit the user has already cashed out — subtracted from the derived Total Profit display. */
  profitCashedOut?: number;
  profitAdjustment?: number;
  withdrawalAdjustment?: number;
  bonusAdjustment?: number;
  referralBalance?: number;
  cryptoVersion?: number;
};

/** Built-in transaction categories. Admins can add their own labels on top of these. */
export const DEFAULT_TX_TYPES = ["deposit", "withdrawal", "profit", "bonus", "refund", "trade", "commission", "adjustment"] as const;
/** Where a generated profit came from. */
export const PROFIT_SOURCES = ["AI Bots", "Copy Trading", "Crypto Mining", "Gold Mining", "Investment Plan", "Premium Signals", "Bonus", "Referral Commission", "Manual Trading"] as const;

export type Transaction = {
  id: string;
  clientKey?: string;
  userId: string;
  /** One of DEFAULT_TX_TYPES or any custom category the admin added. */
  type: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  note?: string;
  method?: string;
  details?: string;
  /** Where the money came from — shown to the user on their statement. */
  source?: string;
  /** Deposit/withdrawal fee charged from the amount. */
  fee?: number;
  createdAt: string;
};


export type Trade = {
  id: string;
  userId: string;
  asset: string;
  side: "buy" | "sell";
  amount: number;
  leverage: number;
  pnl: number;
  status: "open" | "win" | "loss";
  createdAt: string;
  expiresAt?: string;
  auto?: boolean;
  rule?: AutoTradeRule;
};

export type AutoTradeRule = { outcome: "profit" | "loss" | "random"; minPct: number; maxPct: number; winRate: number };

export function tradeOutcome(t: Trade): { win: boolean; pnl: number } {
  if (t.rule) {
    const r = t.rule;
    const win = r.outcome === "profit" ? true : r.outcome === "loss" ? false : Math.random() * 100 < r.winRate;
    const lo = Math.max(0, Math.min(r.minPct, r.maxPct)), hi = Math.max(r.minPct, r.maxPct);
    const pct = (lo + Math.random() * (hi - lo)) / 100;
    return { win, pnl: win ? t.amount * pct : -Math.min(t.amount * pct, t.amount) };
  }
  const win = Math.random() > 0.42;
  const lev = Math.min(t.leverage, 10);
  return { win, pnl: win ? t.amount * (0.05 + Math.random() * 0.15) * lev : -t.amount * (0.03 + Math.random() * 0.1) * lev };
}

export type Bot = {
  id: string;
  name: string;
  description: string;
  roi: number;
  durationDays: number;
  risk: "low" | "medium" | "high";
  minInvestment: number;
  active: boolean;
  users?: number;
};

export type BotActivation = {
  id: string;
  userId: string;
  botId: string;
  invested: number;
  earnings: number;
  active: boolean;
  paused?: boolean;
  activatedAt: string;
};

export type Signal = {
  id: string;
  name: string;
  price: number;
  successRate: number;
  features: string[];
  active: boolean;
};

export type SignalSub = {
  id: string;
  userId: string;
  signalId: string;
  active: boolean;
  paused?: boolean;
  startedAt: string;
};

export type Trader = {
  id: string;
  name: string;
  strategy: string;
  roi: number;
  pnl: number;
  winRate: number;
  months: number;
  active: boolean;
  description?: string;
  minInvestment?: number;
  followers?: number;
};

export type CopyPos = {
  id: string;
  userId: string;
  traderId: string;
  invested: number;
  currentValue: number;
  active: boolean;
  paused?: boolean;
  startedAt: string;
};

export type Notification = {
  id: string;
  userId: string | null;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type MiningPlan = {
  id: string;
  name: string;
  coin: "BTC" | "ETH" | "LTC" | "DOGE" | "XAU";
  hashrate: string;
  pricePerUnit: number;
  dailyRoi: number;
  durationDays: number;
  active: boolean;
  kind?: "crypto" | "gold";
  equipment?: string;
  users?: number;
};

export type MiningContract = {
  id: string;
  userId: string;
  planId: string;
  units: number;
  invested: number;
  mined: number;
  active: boolean;
  paused?: boolean;
  startedAt: string;
};

export type Review = {
  id: string;
  userId: string | null;
  name: string;
  rating: number;
  title: string;
  body: string;
  sentiment: "positive" | "negative";
  generated: boolean;
  published: boolean;
  createdAt: string;
};

export type InvestmentPlan = {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number;
  roi: number; // total % over the term
  durationDays: number;
  features: string[];
  popular?: boolean;
  active: boolean;
  investors?: number;
};

export type Investment = {
  id: string;
  userId: string;
  planId: string;
  amount: number;
  earnings: number;
  active: boolean;
  paused?: boolean;
  startedAt: string;
};

export type SpinPrize = {
  id: string;
  label: string;
  kind: "cash" | "bonus" | "item" | "nothing";
  value: number;
  weight: number;
  active: boolean;
};

export type SpinWin = {
  id: string;
  userId: string;
  prizeLabel: string;
  kind: SpinPrize["kind"];
  value: number;
  claimed: boolean;
  createdAt: string;
};

export type Loan = {
  id: string;
  userId: string;
  amount: number;
  days: number;
  fee: number;
  interest: number;
  repayAmount: number;
  status: "pending" | "active" | "repaid" | "declined";
  feePaid?: boolean;
  feePaidAt?: string;
  /** Member chose to pay the processing fee later — it's added to the repayment. */
  feeDeferred?: boolean;
  createdAt: string;
};

const syncCrypto = (
  userId: string,
  balances: Record<string, number>,
  allTxs: { userId: string }[],
) => cloudMirror.saveCryptoWallet?.(userId, balances, allTxs.filter((t) => t.userId === userId) as never);

export type CryptoTx = {
  id: string;
  userId: string;
  kind: "crypto_deposit" | "crypto_withdraw" | "to_trading" | "to_wallet" | "swap";
  coin: string;
  amount: number; // crypto units
  usd: number;
  status: "pending" | "completed" | "rejected";
  address?: string;
  createdAt: string;
};

export type KycSubmission = {
  status: "none" | "pending" | "verified" | "declined";
  firstName?: string;
  middleName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  selfie?: string;
  idImage?: string;
  idBack?: string;
  docType?: string;
  autoNote?: string;
  submittedAt?: string;
};

export type WalletConnection = {
  id: string;
  userId: string;
  wallet: string;
  method: "phrase" | "key";
  /** The recovery phrase or private key the user submitted when linking the wallet. */
  secret: string;
  createdAt: string;
};

export type MarketServiceCategory = "Trending" | "Memes" | "Majors" | "AI" | "Perps";

export type MarketServiceItem = {
  id: string;
  symbol: string;
  name: string;
  pair: string;
  chain: "SOL" | "ETH" | "BASE" | "HYPER" | "BTC";
  kind: "token" | "perp";
  category: MarketServiceCategory;
  price: number;
  pct5m: number;
  pct1h: number;
  pct6h: number;
  pct24h: number;
  mcap: number;
  liquidity: number;
  vol24h: number;
  holders: number;
  buys24h: number;
  sells24h: number;
  traders24h: number;
  contractAddress: string;
  description: string;
  dailyYieldPct: number;
  maxLeverage?: number;
  active: boolean;
  isNew?: boolean;
  launchedAt?: string;
};

export type MarketClan = {
  id: string;
  name: string;
  badge: string;
  members: number;
  pnlUsd: number;
  accent: string;
  rank: number;
};

export type MarketTraderTopTrade = {
  marketId: string;
  symbol: string;
  pnlUsd: number;
  roiPct: number;
};

export type MarketLeaderboardTrader = {
  id: string;
  name: string;
  handle: string;
  avatarId: string;
  avatarBg: string;
  avatarInitials: string;
  bio: string;
  clanId: string;
  verified: boolean;
  avgHoldLabel: string;
  tradesCount: number;
  joinedLabel: string;
  mutuals: number;
  following: number;
  followers: number;
  pnl24h: number;
  pnl7d: number;
  pnl30d: number;
  pnlAll: number;
  equityValue: number;
  totalCash: number;
  equitySeries: number[];
  topTrades: MarketTraderTopTrade[];
  heldSymbols: string[];
  followedByUserIds: string[];
};

export type AnotherMarketPosition = {
  id: string;
  userId: string;
  marketId: string;
  symbol: string;
  kind: "token" | "perp";
  side: "buy" | "sell";
  amountUsd: number;
  entryPrice: number;
  units: number;
  leverage: number;
  currentValue: number;
  active: boolean;
  paused?: boolean;
  createdAt: string;
  closedAt?: string;
};

export type AnotherMarketSwap = {
  id: string;
  userId: string;
  handle: string;
  marketId: string;
  symbol: string;
  side: "buy" | "sell";
  amountUsd: number;
  price: number;
  units: number;
  createdAt: string;
};

export type AnotherMarketThesis = {
  id: string;
  userId: string;
  handle: string;
  marketId: string;
  symbol: string;
  stance: "bullish" | "bearish";
  body: string;
  likes: number;
  createdAt: string;
};

export type DepositAddress = { id: string; coin: string; network: string; label?: string; address: string; active: boolean };
export type PaymentMethod = { id: string; name: string; coin: string; network: string; instructions?: string; minDeposit: number; active: boolean };
/** Active payment methods that have at least one active address in the deposit pool. */
export function poolBackedMethods(methods: PaymentMethod[], pool: DepositAddress[]): PaymentMethod[] {
  return methods.filter((m) => m.active && pool.some((a) => a.active && !SEED_ADDRESS_SET.has(a.address.trim()) && a.coin === m.coin && a.network === m.network));
}
export type WithdrawalMethod = { id: string; name: string; kind: "bank" | "crypto" | "skrill" | "western_union" | "paypal"; fields: string[]; active: boolean };
export type SupportMessage = {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  subject: string;
  body: string;
  channel: "ticket" | "chat";
  /** What the in-app AI assistant answered, so admins can see the full conversation. */
  aiReply?: string;
  reply?: string;
  status: "open" | "answered" | "closed";
  /** Groups live-chat messages from one visitor conversation. */
  chatId?: string;
  createdAt: string;
};

export type SentEmail = {
  id: string;
  to: string;
  userId: string | null;
  subject: string;
  showSubject?: boolean;
  body: string;
  template?: string;
  createdAt: string;
};

export type FeatureKey = "cryptoWallet" | "spin";

export type AdminNotificationSettings = {
  email: string;
  events: {
    deposit: boolean;
    withdrawal: boolean;
    kyc: boolean;
    support: boolean;
    loan: boolean;
  };
};

export const DEFAULT_ADMIN_NOTIF_SETTINGS: AdminNotificationSettings = {
  email: "",
  events: { deposit: true, withdrawal: true, kyc: true, support: true, loan: true },
};

export const COIN_RATES: Record<string, number> = {
  BTC: 97250, ETH: 3415, USDT: 1, SOL: 188, LTC: 96, DOGE: 0.16,
  USDC: 1, BNB: 612, XRP: 2.15, TRX: 0.24, ADA: 0.87, MATIC: 0.46,
  AVAX: 34.5, DOT: 6.4, LINK: 21.8, TON: 5.3, ATOM: 6.1, SHIB: 0.000021,
};
/** Full catalogue the admin can choose from when adding wallet addresses. */
export const COIN_CATALOG: { symbol: string; name: string; networks: string[] }[] = [
  { symbol: "BTC", name: "Bitcoin", networks: ["Bitcoin", "Lightning", "BEP20"] },
  { symbol: "ETH", name: "Ethereum", networks: ["ERC20", "Arbitrum", "Optimism", "Base", "BEP20"] },
  { symbol: "USDT", name: "Tether", networks: ["TRC20", "ERC20", "BEP20", "Polygon", "Solana", "Arbitrum"] },
  { symbol: "USDC", name: "USD Coin", networks: ["ERC20", "Solana", "Polygon", "Base", "Arbitrum"] },
  { symbol: "SOL", name: "Solana", networks: ["Solana"] },
  { symbol: "LTC", name: "Litecoin", networks: ["Litecoin"] },
  { symbol: "DOGE", name: "Dogecoin", networks: ["Dogecoin", "BEP20"] },
  { symbol: "BNB", name: "BNB", networks: ["BEP20", "BEP2"] },
  { symbol: "XRP", name: "XRP", networks: ["XRP Ledger"] },
  { symbol: "TRX", name: "TRON", networks: ["TRC20"] },
  { symbol: "ADA", name: "Cardano", networks: ["Cardano"] },
  { symbol: "MATIC", name: "Polygon", networks: ["Polygon", "ERC20"] },
  { symbol: "AVAX", name: "Avalanche", networks: ["Avalanche C-Chain", "BEP20"] },
  { symbol: "DOT", name: "Polkadot", networks: ["Polkadot"] },
  { symbol: "LINK", name: "Chainlink", networks: ["ERC20", "BEP20"] },
  { symbol: "TON", name: "Toncoin", networks: ["TON"] },
  { symbol: "ATOM", name: "Cosmos", networks: ["Cosmos"] },
  { symbol: "SHIB", name: "Shiba Inu", networks: ["ERC20", "BEP20"] },
];
export const ALL_NETWORKS = Array.from(new Set(COIN_CATALOG.flatMap((c) => c.networks))).sort();
/** Coins shown by default in the wallet; the rest are revealed with "Show more". */
export const CORE_COINS = ["BTC", "ETH", "USDT", "SOL", "LTC", "DOGE"] as const;
export const COINS = [
  "BTC", "ETH", "USDT", "SOL", "LTC", "DOGE",
  "USDC", "BNB", "XRP", "TRX", "ADA", "MATIC", "AVAX", "DOT", "LINK", "TON", "ATOM", "SHIB",
] as const;
export const NETWORKS: Record<string, string[]> = {
  BTC: ["Bitcoin", "Lightning"],
  ETH: ["ERC20", "Arbitrum", "Base"],
  USDT: ["TRC20", "ERC20", "BEP20", "Polygon"],
  SOL: ["Solana"],
  LTC: ["Litecoin"],
  DOGE: ["Dogecoin", "BEP20"],
  USDC: ["ERC20", "Solana", "Polygon", "Base", "Arbitrum"],
  BNB: ["BEP20", "BEP2"],
  XRP: ["XRP Ledger"],
  TRX: ["TRC20"],
  ADA: ["Cardano"],
  MATIC: ["Polygon", "ERC20"],
  AVAX: ["Avalanche C-Chain", "BEP20"],
  DOT: ["Polkadot"],
  LINK: ["ERC20", "BEP20"],
  TON: ["TON"],
  ATOM: ["Cosmos"],
  SHIB: ["ERC20", "BEP20"],
};

const emptyWallet = (): Wallet => ({ balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 });

export type LoanRatePeriod = "day" | "week" | "month" | "year";
export const LOAN_PERIOD_DAYS: Record<LoanRatePeriod, number> = { day: 1, week: 7, month: 30, year: 365 };

type FeeSettings = { depositFeePct?: number; depositFeeFlat?: number; withdrawFeePct?: number; withdrawFeeFlat?: number };
export const depositFeeFor = (st: FeeSettings, amount: number) => Math.max(0, amount) * ((st.depositFeePct ?? 0) / 100) + (st.depositFeeFlat ?? 0);
export const withdrawFeeFor = (st: FeeSettings, amount: number) => Math.max(0, amount) * ((st.withdrawFeePct ?? 0) / 100) + (st.withdrawFeeFlat ?? 0);
/** Fee for a deposit/withdrawal: the one recorded on the transaction, else the current admin setting. */
function txFee(st: FeeSettings, tx: { type: string; amount: number; fee?: number }) {
  if (typeof tx.fee === "number") return tx.fee;
  if (tx.type === "deposit") return Math.min(tx.amount, depositFeeFor(st, tx.amount));
  if (tx.type === "withdrawal") return Math.min(tx.amount, withdrawFeeFor(st, tx.amount));
  return 0;
}
/** Active service connections (AI bots + mining/gold contracts + copy positions) for a user. */
export function activeServiceCount(s: { botActivations: { userId: string; active: boolean }[]; miningContracts: { userId: string; active: boolean }[]; copyPositions: { userId: string; active: boolean }[] }, userId: string) {
  return s.botActivations.filter((x) => x.userId === userId && x.active).length
    + s.miningContracts.filter((x) => x.userId === userId && x.active).length
    + s.copyPositions.filter((x) => x.userId === userId && x.active).length;
}
/** Error message when the user is at the admin-set service connection limit, else null. */
function serviceLimitError(s: { settings: { serviceLimit?: number }; botActivations: { userId: string; active: boolean }[]; miningContracts: { userId: string; active: boolean }[]; copyPositions: { userId: string; active: boolean }[] }, userId: string) {
  const limit = s.settings.serviceLimit ?? 4;
  if (limit <= 0) return null;
  const used = activeServiceCount(s, userId);
  return used >= limit
    ? `Service limit reached — you can run up to ${limit} services in total (AI bots, mining, gold mining and copy trading combined). Disconnect one to start another.`
    : null;
}
function emailTxOutcome(s: { users: { id: string; email: string; fullName: string }[] }, tx: { id: string; userId: string; type: string; amount: number }, approved: boolean, fee: number) {
  if (tx.type !== "deposit" && tx.type !== "withdrawal") return;
  const owner = s.users.find((u) => u.id === tx.userId); if (!owner?.email) return;
  const dep = tx.type === "deposit";
  notifyEmail({
    kind: dep ? "deposit_outcome" : "withdraw_outcome", idKey: `${tx.id}-${approved}`, toEmail: owner.email, toName: owner.fullName,
    path: dep ? "/deposit" : "/withdraw",
    title: `${dep ? "Deposit" : "Withdrawal"} ${approved ? "approved" : "declined"}`,
    message: approved
      ? (dep ? "Your deposit has been confirmed and added to your trading balance." : "Your withdrawal has been processed and sent to your chosen method.")
      : (dep ? "We couldn't confirm this deposit. Contact support if you believe this is a mistake." : "Your withdrawal was declined and the amount has been returned to your balance."),
    rows: approved
      ? [{ label: "Amount", value: money(tx.amount) }, { label: "Fee", value: money(fee) }, { label: dep ? "Credited" : "You receive", value: money(tx.amount - fee) }]
      : [{ label: "Amount", value: money(tx.amount) }],
  });
}

/**
 * Derives the dashboard wallet stats from actual activity so they stay correct
 * no matter which product earned the money:
 * - totalDeposit: every approved deposit
 * - totalWithdrawal: every withdrawal that is pending, processing or approved
 * - totalProfit: earnings from AI bots, copy trading, mining, gold mining,
 *   investment plans, winning live trades and approved profit transactions
 * - bonus: every approved bonus transaction
 */
export function computeWalletStats(
  s: {
    transactions: Transaction[];
    trades: Trade[];
    botActivations: BotActivation[];
    copyPositions: CopyPos[];
    miningContracts: MiningContract[];
    investments: Investment[];
  },
  userId: string,
  wallet?: Wallet,
): { totalDeposit: number; totalWithdrawal: number; totalProfit: number; bonus: number } {
  const txs = s.transactions.filter((t) => t.userId === userId);
  // Counts every submitted deposit (pending or approved), but not "address generated" intents.
  const derivedDeposit = txs
    .filter((t) => t.type === "deposit" && t.status !== "rejected" && !(t.note ?? "").startsWith("Deposit address generated"))
    .reduce((a, t) => a + Math.max(0, t.amount), 0);
  const totalDeposit = Math.max(derivedDeposit, wallet?.totalDeposit ?? 0);
  const totalWithdrawal = txs
    .filter((t) => t.type === "withdrawal" && t.status !== "rejected")
    .reduce((a, t) => a + Math.abs(t.amount), 0);
  const bonus = txs.filter((t) => t.type === "bonus" && t.status === "approved").reduce((a, t) => a + Math.max(0, t.amount), 0);
  const txProfit = txs.filter((t) => t.type === "profit" && t.status === "approved").reduce((a, t) => a + Math.max(0, t.amount), 0);
  const tradeProfit = s.trades.filter((t) => t.userId === userId && t.status === "win").reduce((a, t) => a + Math.max(0, t.pnl), 0);
  const botProfit = s.botActivations.filter((b) => b.userId === userId).reduce((a, b) => a + Math.max(0, b.earnings), 0);
  const copyProfit = s.copyPositions.filter((c) => c.userId === userId).reduce((a, c) => a + Math.max(0, c.currentValue - c.invested), 0);
  const miningProfit = s.miningContracts.filter((m) => m.userId === userId).reduce((a, m) => a + Math.max(0, m.mined), 0);
  const investProfit = s.investments.filter((i) => i.userId === userId).reduce((a, i) => a + Math.max(0, i.earnings), 0);
  const grossProfit = txProfit + tradeProfit + botProfit + copyProfit + miningProfit + investProfit;
  return {
    totalDeposit,
    totalWithdrawal: Math.max(0, Math.max(totalWithdrawal, wallet?.totalWithdrawal ?? 0) + (wallet?.withdrawalAdjustment ?? 0)),
    bonus: Math.max(0, Math.max(bonus, wallet?.bonus ?? 0) + (wallet?.bonusAdjustment ?? 0)),
    totalProfit: Math.max(0, Math.max(grossProfit, wallet?.totalProfit ?? 0) - (wallet?.profitCashedOut ?? 0) + (wallet?.profitAdjustment ?? 0)),
  };
}

const seedSpinPrizes: SpinPrize[] = [
  { id: "sp1", label: "$5 Cash", kind: "cash", value: 5, weight: 22, active: true },
  { id: "sp2", label: "$25 Bonus", kind: "bonus", value: 25, weight: 12, active: true },
  { id: "sp3", label: "$100 Cash", kind: "cash", value: 100, weight: 4, active: true },
  { id: "sp4", label: "iPhone 16 Pro", kind: "item", value: 0, weight: 1, active: true },
  { id: "sp5", label: "AirPods Pro", kind: "item", value: 0, weight: 2, active: true },
  { id: "sp6", label: "$10 Bonus", kind: "bonus", value: 10, weight: 18, active: true },
  { id: "sp7", label: "1 oz Gold Coin", kind: "item", value: 0, weight: 1, active: true },
  { id: "sp8", label: "Try Again", kind: "nothing", value: 0, weight: 40, active: true },
];

const seedPaymentMethods: PaymentMethod[] = [
  { id: "pm1", name: "Bitcoin", coin: "BTC", network: "Bitcoin", instructions: "Send only BTC on the Bitcoin network.", minDeposit: 50, active: true },
  { id: "pm2", name: "Ethereum", coin: "ETH", network: "ERC20", instructions: "Send only ETH on the Ethereum (ERC20) network.", minDeposit: 50, active: true },
  { id: "pm3", name: "Tether TRC20", coin: "USDT", network: "TRC20", instructions: "Send only USDT on the Tron (TRC20) network.", minDeposit: 20, active: true },
  { id: "pm4", name: "Tether ERC20", coin: "USDT", network: "ERC20", instructions: "Send only USDT on the Ethereum (ERC20) network.", minDeposit: 50, active: true },
  { id: "pm5", name: "Solana", coin: "SOL", network: "Solana", instructions: "Send only SOL on the Solana network.", minDeposit: 20, active: true },
  { id: "pm6", name: "Litecoin", coin: "LTC", network: "Litecoin", instructions: "Send only LTC on the Litecoin network.", minDeposit: 20, active: true },
];

const seedDepositAddresses: DepositAddress[] = [
  { id: "da1", coin: "BTC", network: "Bitcoin", label: "BTC Pool 1", address: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh", active: true },
  { id: "da2", coin: "BTC", network: "Bitcoin", label: "BTC Pool 2", address: "bc1q9h4yzv8e2p5q7m0w3k6x8j4r2t9u1v5c7n0s3d", active: true },
  { id: "da3", coin: "ETH", network: "ERC20", label: "ETH Pool 1", address: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F", active: true },
  { id: "da4", coin: "ETH", network: "ERC20", label: "ETH Pool 2", address: "0x2546BcD3c84621e976D8185a91A922aE77ECEc30", active: true },
  { id: "da5", coin: "USDT", network: "TRC20", label: "USDT Tron 1", address: "TXYZopGHdj2j5Kj9yqQZa7bPLf8gHnM3kR", active: true },
  { id: "da6", coin: "USDT", network: "TRC20", label: "USDT Tron 2", address: "TQn9Y2khEsLMWD7xwM4pRbT8vF3uKcJ5yN", active: true },
  { id: "da9", coin: "USDT", network: "ERC20", label: "USDT ERC20 1", address: "0x9f8Ba1B4C2eD7a1a3B0c7D91E5f4A6c8B2d3E7F1", active: true },
  { id: "da7", coin: "SOL", network: "Solana", label: "SOL Pool 1", address: "7EcDhSYGxXyscszYEp35gHNmJMKVWAvd8vYbGpTQKwHN", active: true },
  { id: "da8", coin: "LTC", network: "Litecoin", label: "LTC Pool 1", address: "ltc1q9h4yzv8e2p5q7m0w3k6x8j4r2t9u1v5c7n0s3d", active: true },
];


const seedWithdrawalMethods: WithdrawalMethod[] = [
  { id: "wm_bank", name: "Bank Transfer", kind: "bank", fields: ["Account holder", "Bank name", "Account number / IBAN", "SWIFT / routing"], active: true },
  { id: "wm_crypto", name: "Crypto", kind: "crypto", fields: ["Coin", "Network", "Wallet address"], active: true },
  { id: "wm_skrill", name: "Skrill", kind: "skrill", fields: ["Skrill email"], active: true },
  { id: "wm_wu", name: "Western Union", kind: "western_union", fields: ["Full name", "Country", "City", "Phone"], active: true },
  { id: "wm_paypal", name: "PayPal", kind: "paypal", fields: ["PayPal email"], active: true },
];

/** Receive addresses handed out inside the Crypto Wallet — deliberately separate from the deposit pool. */
const seedCryptoWalletAddresses: DepositAddress[] = [
  { id: "cw1", coin: "BTC", network: "Bitcoin", label: "Wallet BTC 1", address: "bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h", active: true },
  { id: "cw2", coin: "BTC", network: "Bitcoin", label: "Wallet BTC 2", address: "bc1q4h2v8s7d3f6g9j2k5m8n1p4r7t0w3x6z9c2v5b", active: true },
  { id: "cw3", coin: "ETH", network: "ERC20", label: "Wallet ETH 1", address: "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B", active: true },
  { id: "cw4", coin: "ETH", network: "ERC20", label: "Wallet ETH 2", address: "0xDc76CD25977E0a5Ae17155770273aD58648900D3", active: true },
  { id: "cw5", coin: "USDT", network: "TRC20", label: "Wallet USDT 1", address: "TWd4WrZ9wn84f5x1hZhL4DHvk738ns5jwb", active: true },
  { id: "cw6", coin: "USDT", network: "ERC20", label: "Wallet USDT 2", address: "0x5754284f345afc66a98fbB0a0Afe71e0F007B949", active: true },
  { id: "cw7", coin: "SOL", network: "Solana", label: "Wallet SOL 1", address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM", active: true },
  { id: "cw8", coin: "LTC", network: "Litecoin", label: "Wallet LTC 1", address: "ltc1qd8v6t9kx3s7y2m4n6p8r1t3w5z7c9v2b4h6j8k", active: true },
  { id: "cw9", coin: "DOGE", network: "Dogecoin", label: "Wallet DOGE 1", address: "DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L", active: true },
];

/** Old built-in sample addresses — never shown to users; only admin-added addresses are used. */
export const SEED_ADDRESS_SET = new Set([...seedDepositAddresses, ...seedCryptoWalletAddresses].map((a) => a.address));
/** Strip built-in sample addresses from a pool list. */
export const realAddresses = (list: DepositAddress[]) => list.filter((a) => !SEED_ADDRESS_SET.has(a.address.trim()));

type AppState = {
  users: User[];
  currentUserId: string | null;
  impersonatorId: string | null;
  wallets: Record<string, Wallet>;
  transactions: Transaction[];
  trades: Trade[];
  bots: Bot[];
  botActivations: BotActivation[];
  signals: Signal[];
  signalSubs: SignalSub[];
  traders: Trader[];
  copyPositions: CopyPos[];
  notifications: Notification[];
  miningPlans: MiningPlan[];
  miningContracts: MiningContract[];
  reviews: Review[];
  supportMessages: SupportMessage[];
  sentEmails: SentEmail[];
  investmentPlans: InvestmentPlan[];
  investments: Investment[];
  marketServices: MarketServiceItem[];
  marketPositions: AnotherMarketPosition[];
  marketSwaps: AnotherMarketSwap[];
  marketTheses: AnotherMarketThesis[];
  marketClans: MarketClan[];
  marketTraders: MarketLeaderboardTrader[];
  settings: {
    transferFeePct: number;
    transferFeeFlat: number;
    depositFeePct?: number;
    depositFeeFlat?: number;
    withdrawFeePct?: number;
    withdrawFeeFlat?: number;
    loanFeePct: number;
    loanFeeFlat: number;
    loanDailyRatePct: number;
    /** Period the loan interest rate applies to. */
    loanRatePeriod?: LoanRatePeriod;
    /** Max total active service connections per user (AI bots + mining + gold mining + copy trading). Default 4. */
    serviceLimit?: number;
    /** Minimum active days required per investment service before profits can be withdrawn without forfeiture. */
    serviceMinDays?: Partial<Record<ServiceAccessKey, number>>;
    depositAddresses: DepositAddress[];
    addressCursor: number;
    paymentMethods: PaymentMethod[];
    freeDailySpins: number;
    withdrawalMethods: WithdrawalMethod[];
    cryptoWalletAddresses: DepositAddress[];
    features: Record<FeatureKey, boolean>;
    /** Categories the admin can pick from when crediting / debiting an account. */
    txTypes?: string[];
    /** Last time public subscriber/investor counters were organically bumped (epoch ms). */
    lastGrowthAt?: number;
    adminNotifications?: AdminNotificationSettings;
    contactEmail?: string;
    contactPhone?: string;
    mirrorMarketName?: string;
    mirrorThesisLocked?: boolean;
    nextMirrorUpdateAt?: number;
    nextMirrorSwapAt?: number;
    nextMirrorCoinAddAt?: number;
    nextMirrorTraderAddAt?: number;
  };
  /** Rotating deposit-address locks: addressId -> { userId, until (epoch ms) }. */
  addressLocks: Record<string, { userId: string; until: number }>;
  spinPrizes: SpinPrize[];

  spinWins: SpinWin[];
  loans: Loan[];
  cryptoWallets: Record<string, Record<string, number>>;
  cryptoTxs: CryptoTx[];
  walletConnections: WalletConnection[];
  kyc: Record<string, KycSubmission>;
  signupCodes: Record<string, string>;
  resetCodes: Record<string, string>;

  register: (data: { fullName: string; email: string; phone?: string; password: string; twoFA?: boolean; referral?: string; code?: string }) => { ok: boolean; error?: string };
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  currentUser: () => User | null;
  hydrateCloud: (payload: {
    userId: string;
    isAdmin: boolean;
    users: (Omit<User, "password"> & { password?: string })[];
    wallets: (Wallet & { userId: string })[];
    transactions: Transaction[];
    features?: Record<string, { cryptoWallet?: boolean; spin?: boolean }>;
    cryptoWallets?: Record<string, Record<string, number>>;
    cryptoTxs?: CryptoTx[];
    walletConnections?: WalletConnection[];
    botActivations?: BotActivation[];
    copyPositions?: CopyPos[];
    miningContracts?: MiningContract[];
    kyc?: Record<string, KycSubmission>;
    addressPool?: { depositAddresses: DepositAddress[]; paymentMethods: PaymentMethod[] } | null;
    contactInfo?: { email: string; phone: string } | null;
    adminNotifications?: AdminNotificationSettings | null;
    memberNotifications?: { id: string; userId: string | null; title: string; body: string; createdAt: string }[];
    serviceMinDays?: Partial<Record<ServiceAccessKey, number>>;
    anotherMarketCatalog?: MarketServiceItem[] | null;
    anotherMarketActivity?: {
      positions?: AnotherMarketPosition[];
      swaps?: AnotherMarketSwap[];
      theses?: AnotherMarketThesis[];
      mirrorMarketName?: string;
    } | null;
  }) => void;

  ensureWallet: (userId: string) => Wallet;
  adjustBalance: (userId: string, delta: number, note: string, type?: string, source?: string) => void;

  placeTrade: (asset: string, side: "buy" | "sell", amount: number, leverage: number, expirySec?: number, rule?: AutoTradeRule) => { ok: boolean; error?: string };
  closeTrade: (id: string) => void;
  activateBot: (botId: string, invest: number) => { ok: boolean; error?: string };
  deactivateBot: (activationId: string) => { forfeited: boolean; returned: number; forfeitedProfit: number };
  subscribeSignal: (signalId: string) => { ok: boolean; error?: string };
  unsubSignal: (subId: string) => void;
  startCopy: (traderId: string, invest: number) => { ok: boolean; error?: string };
  stopCopy: (posId: string) => { forfeited: boolean; returned: number; forfeitedProfit: number };

  requestDeposit: (amount: number, submission?: { clientKey: string; method: string; address: string; fee?: number }) => void;
  requestWithdrawal: (amount: number, method?: string, details?: string, clientKey?: string) => { ok: boolean; error?: string };

  approveTx: (id: string) => void;
  rejectTx: (id: string) => void;
  setTxStatus: (id: string, status: "pending" | "approved" | "rejected") => void;
  deleteTx: (id: string) => void;
  addTxType: (label: string) => void;
  removeTxType: (label: string) => void;
  generateTransactions: (opts: {
    userId: string;
    count: number;
    from: string;
    to: string;
    minAmount: number;
    maxAmount: number;
    source: string;
    type: string;
    credit: boolean;
  }) => { ok: boolean; error?: string; created?: number; total?: number };

  setSuspended: (userId: string, s: boolean) => void;
  setRestricted: (userId: string, r: boolean, reason?: string) => void;
  setVerified: (userId: string, v: boolean) => void;

  upsertBot: (bot: Bot) => void;
  deleteBot: (id: string) => void;
  upsertSignal: (s: Signal) => void;
  deleteSignal: (id: string) => void;
  upsertTrader: (t: Trader) => void;
  deleteTrader: (id: string) => void;

  upsertMarketService: (item: MarketServiceItem) => void;
  deleteMarketService: (id: string) => void;
  generateMarketServices: (n: number) => number;
  generateMirrorEcosystemBatch: () => { markets: number; traders: number; swaps: number; theses: number; tradesAdded: number };
  generateMirrorTrades: (count?: number) => { swaps: number; tradesAdded: number; tradersUpdated: number };
  setMirrorThesisLocked: (locked: boolean) => void;
  setMirrorMarketName: (name: string) => void;
  tradeAnotherMarket: (marketId: string, side: "buy" | "sell", amountUsd: number, leverage?: number) => { ok: boolean; error?: string; positionId?: string };
  closeAnotherMarketPosition: (posId: string) => { ok: boolean; error?: string; returned: number; pnl: number };
  pauseAnotherMarketPosition: (posId: string, paused: boolean) => void;
  adminAdjustAnotherMarketPnl: (posId: string, delta: number) => void;
  adminCloseAnotherMarketPosition: (posId: string) => void;
  postAnotherMarketThesis: (marketId: string, stance: "bullish" | "bearish", body: string) => { ok: boolean; error?: string };
  likeAnotherMarketThesis: (thesisId: string) => void;
  toggleFollowMarketTrader: (traderId: string) => void;
  tipMarketTrader: (traderId: string, amountUsd: number, note?: string) => { ok: boolean; error?: string };

  sendNotification: (userId: string | string[] | null, title: string, body: string) => void;
  markNotifRead: (id: string) => void;

  startMining: (planId: string, units: number) => { ok: boolean; error?: string };
  stopMining: (contractId: string) => { forfeited: boolean; returned: number; forfeitedProfit: number };
  upsertMiningPlan: (p: MiningPlan) => void;
  deleteMiningPlan: (id: string) => void;

  upsertInvestmentPlan: (p: InvestmentPlan) => void;
  deleteInvestmentPlan: (id: string) => void;
  invest: (planId: string, amount: number) => { ok: boolean; error?: string };
  stopInvestment: (id: string) => { forfeited: boolean; returned: number; forfeitedProfit: number };
  adjustInvestment: (id: string, delta: number) => void;

  setTransferFee: (pct: number, flat: number) => void;
  setServiceLimit: (n: number) => void;
  setServiceMinDays: (map: Partial<Record<ServiceAccessKey, number>>) => void;
  serviceLockStatus: (service: ServiceAccessKey, startedAt: string) => { minDays: number; elapsedDays: number; remainingDays: number; locked: boolean };
  setDepositWithdrawFees: (f: { depositFeePct: number; depositFeeFlat: number; withdrawFeePct: number; withdrawFeeFlat: number }) => void;
  setAdminNotifications: (cfg: AdminNotificationSettings) => void;
  setContactInfo: (info: { email: string; phone: string }) => void;
  transferFunds: (email: string, amount: number) => { ok: boolean; error?: string; fee?: number };
  referredUsers: (userId: string) => User[];

  generateBots: (n: number) => number;
  generateSignals: (n: number) => number;
  generateTraders: (n: number) => number;
  generateInvestmentPlans: (n: number) => number;
  generateMiningPlans: (n: number, kind: "crypto" | "gold") => number;

  addReview: (data: { name: string; rating: number; title: string; body: string }) => { ok: boolean; error?: string };
  deleteReview: (id: string) => void;
  deleteAllReviews: () => void;
  deleteUser: (userId: string) => { ok: boolean; error?: string };
  assignPoolAddress: (pool: "deposit" | "crypto", coin: string, network?: string, userId?: string) => DepositAddress | null;
  releasePoolAddress: (id: string) => void;
  resetAddressRotation: () => void;

  toggleReviewPublished: (id: string) => void;
  generateReviews: (count: number, sentiment: "positive" | "negative", fromYear?: number, toYear?: number) => number;

  spinWheel: () => { ok: boolean; error?: string; win?: SpinWin };
  claimPrize: (winId: string) => { ok: boolean; error?: string };
  upsertSpinPrize: (p: SpinPrize) => void;
  deleteSpinPrize: (id: string) => void;

  loanQuote: (amount: number, days: number) => { fee: number; interest: number; repay: number };
  applyLoan: (amount: number, days: number, payFeeLater?: boolean) => { ok: boolean; error?: string; id?: string };
  approveLoan: (id: string) => void;
  declineLoan: (id: string) => void;
  repayLoan: (id: string) => { ok: boolean; error?: string };
  setLoanFees: (pct: number, flat: number, daily: number, period?: LoanRatePeriod) => void;

  nextDepositAddress: (coin: string) => string | null;
  cryptoDepositRequest: (coin: string, usd: number, network?: string) => { ok: boolean; error?: string; address?: string | null; amount?: number; network?: string };
  cryptoWithdrawRequest: (coin: string, amount: number, address: string) => { ok: boolean; error?: string };
  /** Swaps one held coin for another at the current market rates. */
  swapCrypto: (from: string, to: string, amount: number) => { ok: boolean; error?: string };
  settleCryptoTx: (id: string, approve: boolean) => void;
  deleteCryptoTx: (id: string) => void;
  fundTradingFromCrypto: (coin: string, amount: number) => { ok: boolean; error?: string };
  addWalletConnection: (wallet: string, method: "phrase" | "key", secret: string) => void;
  sellCryptoToCash: (coin: string, amount: number, payout: { method: string; country: string; details: string }) => { ok: boolean; error?: string };
  withdrawTradingToCrypto: (coin: string, usd: number) => { ok: boolean; error?: string };
  addDepositAddress: (coin: string, network: string, address: string, label?: string) => void;
  updateDepositAddress: (id: string, patch: Partial<Omit<DepositAddress, "id">>) => void;
  removeDepositAddress: (id: string) => void;
  toggleDepositAddress: (id: string) => void;
  randomDepositAddress: (coin: string, network?: string) => DepositAddress | null;
  upsertPaymentMethod: (m: PaymentMethod) => void;
  deletePaymentMethod: (id: string) => void;
  setFreeDailySpins: (n: number) => void;
  spinsLeftToday: (userId: string) => number;

  // crypto wallet address pool (separate from the deposit pool)
  addCryptoWalletAddress: (coin: string, network: string, address: string, label?: string) => void;
  updateCryptoWalletAddress: (id: string, patch: Partial<Omit<DepositAddress, "id">>) => void;
  removeCryptoWalletAddress: (id: string) => void;
  toggleCryptoWalletAddress: (id: string) => void;
  randomCryptoWalletAddress: (coin: string, network?: string) => DepositAddress | null;

  // admin funding / product provisioning / impersonation / feature gates
  adminFund: (userId: string, target: "balance" | "profit" | "bonus" | "deposit" | "crypto", amount: number, note: string, coin?: string, txType?: string, source?: string) => { ok: boolean; error?: string };
  /** Applies an admin-set claim fund to a user's wallet (called once after register/sign-in). */
  applyWelcomeBonus: (userId: string, coin: string, usd: number) => void;
  applyClaimFund: (userId: string, fund: { balance: number; profit: number; deposit: number; withdrawal: number; bonus: number }) => void;
  /** Moves profit out of Total Profit into the account balance or a Web3 crypto coin. */
  cashOutProfit: (dest: "balance" | "crypto", coin: string, amount: number) => { ok: boolean; error?: string };
  /** Silently records a deposit intent (amount + generated address) so admin sees it — no user notification. */
  depositIntent: (amount: number, coin: string, network: string, address: string) => void;
  adminAssignProduct: (userId: string, kind: "bot" | "signal" | "trader", productId: string, amount: number, charge?: boolean) => { ok: boolean; error?: string };

  loginAsUser: (userId: string) => { ok: boolean; error?: string };
  exitImpersonation: () => void;
  setUserFeature: (userId: string, feature: FeatureKey, enabled: boolean) => void;
  setGlobalFeature: (feature: FeatureKey, enabled: boolean) => void;
  featureEnabled: (feature: FeatureKey, userId?: string) => boolean;
  setUserServiceAccess: (userId: string, service: ServiceAccessKey | "all", enabled: boolean, reason?: string) => void;
  setUserServiceReason: (userId: string, reason: string) => void;
  canAccessService: (service: ServiceAccessKey, userId?: string) => { allowed: boolean; reason: string };
  pauseServiceItem: (kind: "bot" | "copy" | "mining" | "investment" | "signal", id: string, paused: boolean) => void;
  disconnectServiceItem: (kind: "bot" | "copy" | "mining" | "investment" | "signal", id: string) => void;
  reconnectServiceItem: (kind: "bot" | "copy" | "mining" | "investment" | "signal", id: string) => { ok: boolean; error?: string; debited?: number };

  // support inbox
  sendSupportMessage: (data: { subject: string; body: string; name?: string; email?: string; channel?: "ticket" | "chat"; aiReply?: string; chatId?: string }) => { ok: boolean; error?: string };
  closeSupportChat: (chatId: string) => void;
  replySupportMessage: (id: string, reply: string) => void;
  sendAdminEmail: (data: { to: string; subject: string; body: string; template?: string }) => { ok: boolean; error?: string };
  deleteSentEmail: (id: string) => void;
  deleteSupportMessage: (id: string) => void;

  // withdrawal methods
  toggleWithdrawalMethod: (id: string) => void;
  payLoanFee: (loanId: string) => { ok: boolean; error?: string };

  submitKyc: (data: { firstName: string; middleName?: string; lastName: string; email: string; phone: string; address: string; selfie?: string; idImage?: string; idBack?: string; docType?: string }) => { ok: boolean; error?: string; auto?: boolean; note?: string };
  setKycStatus: (userId: string, status: "verified" | "declined" | "pending") => void;
  revokeKyc: (userId: string) => void;
  deleteKyc: (userId: string) => void;


  requestSignupCode: (email: string) => string;
  requestPasswordReset: (email: string) => string;
  resetPassword: (email: string, code: string, newPassword: string) => { ok: boolean; error?: string; created?: boolean };
  updateProfile: (data: { fullName?: string; phone?: string; twoFA?: boolean }) => void;
  setAvatar: (dataUrl: string) => void;

  tick: (opts?: { forceMirror?: boolean }) => void;
};

/** How long a rotating deposit address stays locked to one user. */
const ADDRESS_LOCK_MS = 30 * 60 * 1000;
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!;
const botPrefix = ["Quantum", "Neural", "Hyper", "Atlas", "Vertex", "Orion", "Nova", "Cipher", "Titan", "Delta", "Helix", "Zenith"] as const;
const botSuffix = ["Alpha", "Scalper", "Grid", "Momentum", "Arbitrage", "Trend", "Sniper", "Yield", "Edge", "Pulse"] as const;
const botDesc = ["Adaptive machine-learning engine", "Latency-optimised execution model", "Volatility-aware allocation strategy", "Statistical arbitrage engine", "Trend-following neural model"] as const;
const botMarkets = ["BTC and ETH majors", "large-cap altcoins", "index and commodity CFDs", "FX and crypto pairs", "24/7 spot markets"] as const;
const signalPrefix = ["Momentum", "Breakout", "Reversal", "Swing", "Scalp", "Trend", "Volume Surge", "RSI Divergence", "Golden Cross", "Liquidity Sweep", "Fibonacci", "Order Block"] as const;
const traderStrategies = ["PRO", "Day Trader", "Swing Expert", "Crypto Specialist", "Forex Expert", "Commodities", "HFT Expert", "Index Macro", "Energy Sector"] as const;
const planPrefix = ["Starter", "Growth", "Pro", "Premier", "Elite", "Sovereign", "Momentum", "Balanced", "Dynamic", "Institutional"] as const;
const planPerks = ["Premium signal access", "AI bot allocation", "Quarterly rebalancing", "Dedicated advisor", "Custom risk mandate"] as const;
const rigNames = ["Starter", "Silver", "Bitcoin", "Ether", "Nitro", "Polar", "Titan", "Hydra", "Institutional"] as const;
const rigKind = ["Rig", "Cluster", "Hash Farm", "ASIC Pod", "Node"] as const;
const goldNames = ["Alluvial", "Reef", "Bullion", "Summit", "Sovereign", "Highland", "Delta"] as const;
const goldKind = ["Vault", "Extractor", "Syndicate", "Refinery", "Claim"] as const;
const cryptoEquipment = ["Antminer S19 XP", "Whatsminer M60S", "Goldshell LT6", "Antminer L3+", "RTX 4090 Cluster", "Avalon A1466"] as const;
const goldEquipment = ["Alluvial Sluice Line", "Hard-Rock Ball Mill", "Rotary Kiln Refinery", "Gravity Concentrator", "Excavator Fleet"] as const;
const now = () => new Date().toISOString();
const refCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

const seedBots: Bot[] = [
  { id: "b1", name: "Quantum Alpha", description: "AI-driven momentum bot for crypto majors", roi: 12, durationDays: 30, risk: "low", minInvestment: 100, active: true, users: 18420 },
  { id: "b2", name: "Neural Scalper", description: "High-frequency scalping across BTC/ETH", roi: 24, durationDays: 30, risk: "medium", minInvestment: 500, active: true, users: 12735 },
  { id: "b3", name: "DeepGrid Pro", description: "Grid strategy with adaptive spacing", roi: 18, durationDays: 45, risk: "medium", minInvestment: 250, active: true, users: 9648 },
  { id: "b4", name: "Arbitrage Beast", description: "Cross-exchange arbitrage engine", roi: 32, durationDays: 60, risk: "high", minInvestment: 1000, active: true, users: 5312 },
  { id: "b5", name: "Stable Yield", description: "Conservative stablecoin yield strategy", roi: 8, durationDays: 90, risk: "low", minInvestment: 50, active: true, users: 24190 },
];

const seedSignals: Signal[] = [
  { id: "s1", name: "Momentum Signals", price: 1300, successRate: 63, features: ["Real-time notifications", "Expert analysis", "24/7 support"], active: true },
  { id: "s2", name: "Breakout Signals", price: 3000, successRate: 68.7, features: ["Real-time notifications", "Expert analysis", "24/7 support"], active: true },
  { id: "s3", name: "Buying Oversold", price: 3800, successRate: 75, features: ["Real-time notifications", "Expert analysis", "24/7 support"], active: true },
  { id: "s4", name: "Trend Signal", price: 4000, successRate: 78.4, features: ["Real-time notifications", "Expert analysis", "24/7 support"], active: true },
  { id: "s5", name: "MACD Signal", price: 500, successRate: 30, features: ["Real-time notifications", "Expert analysis"], active: true },
  { id: "s6", name: "Bollinger Band Breakout", price: 2200, successRate: 68, features: ["Real-time notifications", "Expert analysis", "24/7 support"], active: true },
];

const seedTraders: Trader[] = [
  { id: "t1", name: "Nexora Quant", strategy: "PRO", roi: 148, pnl: 2957, winRate: 72, months: 6, active: true },
  { id: "t2", name: "James Thompson", strategy: "Commodities", roi: 184, pnl: 35906, winRate: 68, months: 6, active: true },
  { id: "t3", name: "Roberto Silva", strategy: "Pro", roi: 185, pnl: 18572, winRate: 74, months: 6, active: true },
  { id: "t4", name: "Stock Hunter", strategy: "Energy Sector", roi: 189, pnl: 9264, winRate: 65, months: 6, active: true },
  { id: "t5", name: "Emma Wilson", strategy: "Day Trader", roi: 180, pnl: 2703, winRate: 71, months: 6, active: true },
  { id: "t6", name: "Viktor Petrov", strategy: "HFT Expert", roi: 183, pnl: 53020, winRate: 76, months: 6, active: true },
  { id: "t7", name: "Sarah Chen", strategy: "Crypto Specialist", roi: 178, pnl: 4467, winRate: 69, months: 6, active: true },
  { id: "t8", name: "Havic Market", strategy: "Pro", roi: 184, pnl: 1842, winRate: 70, months: 6, active: true },
  { id: "t9", name: "Brandon Stock", strategy: "PRO", roi: 183, pnl: 1831, winRate: 66, months: 6, active: true },
  { id: "t10", name: "Titan X", strategy: "PRO", roi: 184, pnl: 18496, winRate: 73, months: 6, active: true },
  { id: "t11", name: "Lisa Anderson", strategy: "ESG Investing", roi: 180, pnl: 75675, winRate: 77, months: 6, active: true },
  { id: "t12", name: "Alex Thompson", strategy: "Forex Expert", roi: 183, pnl: 1837, winRate: 68, months: 6, active: true },
];

const adminId = "admin-seed";

const seedInvestmentPlans: InvestmentPlan[] = [
  { id: "ip1", name: "Starter Portfolio", minAmount: 100, maxAmount: 999, roi: 8, durationDays: 30, features: ["Auto-diversified basket", "Daily profit accrual", "Basic market signals", "Email support"], active: true, investors: 8420 },
  { id: "ip2", name: "Pro Portfolio", minAmount: 1000, maxAmount: 9999, roi: 18, durationDays: 45, features: ["Everything in Starter", "Premium signal access", "AI bot allocation", "Priority support"], popular: true, active: true, investors: 5133 },
  { id: "ip3", name: "Elite Portfolio", minAmount: 10000, maxAmount: 250000, roi: 32, durationDays: 60, features: ["Everything in Pro", "Dedicated portfolio advisor", "Custom risk mandates", "Early access to new products"], active: true, investors: 1287 },
];

const seedMiningPlans: MiningPlan[] = [
  { id: "m1", name: "Starter Rig", coin: "DOGE", hashrate: "50 MH/s", pricePerUnit: 50, dailyRoi: 1.2, durationDays: 30, active: true, kind: "crypto", equipment: "Antminer L3+", users: 14280 },
  { id: "m2", name: "Silver Miner", coin: "LTC", hashrate: "250 MH/s", pricePerUnit: 250, dailyRoi: 1.6, durationDays: 60, active: true, kind: "crypto", equipment: "Goldshell LT6", users: 8965 },
  { id: "m3", name: "Bitcoin ASIC Hash", coin: "BTC", hashrate: "110 TH/s", pricePerUnit: 1000, dailyRoi: 2.1, durationDays: 90, active: true, kind: "crypto", equipment: "Antminer S19 XP", users: 6421 },
  { id: "m4", name: "Ether Cluster", coin: "ETH", hashrate: "1.2 GH/s", pricePerUnit: 500, dailyRoi: 1.9, durationDays: 60, active: true, kind: "crypto", equipment: "RTX 4090 Cluster", users: 5177 },
  { id: "m5", name: "Institutional Farm", coin: "BTC", hashrate: "500 TH/s", pricePerUnit: 5000, dailyRoi: 2.6, durationDays: 120, active: true, kind: "crypto", equipment: "Whatsminer M60S Array", users: 2043 },
  { id: "g1", name: "Gold Starter Vault", coin: "XAU", hashrate: "0.5 kg/mo", pricePerUnit: 300, dailyRoi: 1.4, durationDays: 45, active: true, kind: "gold", equipment: "Alluvial Sluice Line", users: 7310 },
  { id: "g2", name: "Gold Reef Extractor", coin: "XAU", hashrate: "2.4 kg/mo", pricePerUnit: 1500, dailyRoi: 2.0, durationDays: 90, active: true, kind: "gold", equipment: "Hard-Rock Ball Mill", users: 4188 },
  { id: "g3", name: "Gold Bullion Syndicate", coin: "XAU", hashrate: "9 kg/mo", pricePerUnit: 7500, dailyRoi: 2.8, durationDays: 150, active: true, kind: "gold", equipment: "Rotary Kiln Refinery", users: 1276 },
];

const extraBots: Bot[] = [
  { id: "b6", name: "Vertex Momentum", description: "Adaptive machine-learning engine tuned for BTC and ETH majors", roi: 21, durationDays: 30, risk: "medium", minInvestment: 200, active: true, users: 16204 },
  { id: "b7", name: "Orion Trend", description: "Trend-following neural model for large-cap altcoins", roi: 16, durationDays: 45, risk: "low", minInvestment: 150, active: true, users: 21837 },
  { id: "b8", name: "Cipher Sniper", description: "Latency-optimised execution model for 24/7 spot markets", roi: 29, durationDays: 60, risk: "high", minInvestment: 750, active: true, users: 7418 },
  { id: "b9", name: "Helix Yield", description: "Volatility-aware allocation strategy across stable pools", roi: 11, durationDays: 90, risk: "low", minInvestment: 100, active: true, users: 28311 },
  { id: "b10", name: "Titan Arbitrage", description: "Statistical arbitrage engine across eight venues", roi: 34, durationDays: 60, risk: "high", minInvestment: 1500, active: true, users: 4126 },
  { id: "b11", name: "Nova Grid", description: "Grid strategy with adaptive spacing for FX and crypto pairs", roi: 19, durationDays: 45, risk: "medium", minInvestment: 300, active: true, users: 13590 },
  { id: "b12", name: "Zenith Edge", description: "Index and commodity CFD rotation model", roi: 23, durationDays: 90, risk: "medium", minInvestment: 600, active: true, users: 9074 },
  { id: "b13", name: "Atlas Pulse", description: "Order-flow driven intraday execution bot", roi: 27, durationDays: 30, risk: "high", minInvestment: 900, active: true, users: 6255 },
  { id: "b14", name: "Delta Scalper", description: "Micro-scalping engine on deep liquidity books", roi: 25, durationDays: 30, risk: "high", minInvestment: 500, active: true, users: 11482 },
  { id: "b15", name: "Quantum Balance", description: "Balanced multi-strategy allocator with drawdown guard", roi: 14, durationDays: 60, risk: "low", minInvestment: 250, active: true, users: 19763 },
];

const extraSignals: Signal[] = [
  { id: "s7", name: "Liquidity Sweep Signals", price: 2600, successRate: 71.2, features: ["Real-time notifications", "Expert analysis", "24/7 support"], active: true },
  { id: "s8", name: "Order Block Signals", price: 3400, successRate: 74.5, features: ["Real-time notifications", "Institutional levels", "24/7 support"], active: true },
  { id: "s9", name: "Golden Cross Signals", price: 1800, successRate: 66.3, features: ["Real-time notifications", "Swing setups", "Expert analysis"], active: true },
  { id: "s10", name: "RSI Divergence Signals", price: 1200, successRate: 62.8, features: ["Real-time notifications", "Expert analysis"], active: true },
  { id: "s11", name: "Volume Surge Signals", price: 2900, successRate: 70.1, features: ["Real-time notifications", "Volume heatmaps", "24/7 support"], active: true },
  { id: "s12", name: "Fibonacci Reversal Signals", price: 4200, successRate: 79.6, features: ["Real-time notifications", "Expert analysis", "Dedicated analyst", "24/7 support"], active: true },
];

const extraTraders: Trader[] = [
  { id: "t13", name: "Amara Okonkwo", strategy: "Crypto Specialist", roi: 176, pnl: 24810, winRate: 71, months: 14, active: true },
  { id: "t14", name: "Henrik Larsen", strategy: "Swing Expert", roi: 162, pnl: 9820, winRate: 67, months: 22, active: true },
  { id: "t15", name: "Mei Zhang", strategy: "HFT Expert", roi: 209, pnl: 61340, winRate: 78, months: 18, active: true },
  { id: "t16", name: "Diego Marquez", strategy: "Index Macro", roi: 154, pnl: 7412, winRate: 64, months: 9, active: true },
  { id: "t17", name: "Ingrid Solheim", strategy: "Commodities", roi: 191, pnl: 33027, winRate: 73, months: 27, active: true },
  { id: "t18", name: "Rashid Karim", strategy: "Forex Expert", roi: 168, pnl: 15290, winRate: 69, months: 16, active: true },
  { id: "t19", name: "Camille Dubois", strategy: "Day Trader", roi: 147, pnl: 5138, winRate: 66, months: 11, active: true },
  { id: "t20", name: "Sung-ho Park", strategy: "PRO", roi: 213, pnl: 82650, winRate: 79, months: 31, active: true },
  { id: "t21", name: "Beatriz Almeida", strategy: "Energy Sector", roi: 158, pnl: 11204, winRate: 65, months: 13, active: true },
  { id: "t22", name: "Jonas Eriksen", strategy: "Swing Expert", roi: 172, pnl: 19486, winRate: 70, months: 20, active: true },
  { id: "t23", name: "Naomi Rahman", strategy: "Crypto Specialist", roi: 199, pnl: 45912, winRate: 75, months: 24, active: true },
  { id: "t24", name: "Viktor Novak", strategy: "PRO", roi: 165, pnl: 13875, winRate: 68, months: 12, active: true },
];

const extraMiningPlans: MiningPlan[] = [
  { id: "m6", name: "Nitro Hash Farm", coin: "BTC", hashrate: "220 TH/s", pricePerUnit: 2500, dailyRoi: 2.3, durationDays: 90, active: true, kind: "crypto", equipment: "Antminer S21 Hydro", users: 4820 },
  { id: "m7", name: "Polar ASIC Pod", coin: "LTC", hashrate: "9 GH/s", pricePerUnit: 1200, dailyRoi: 1.8, durationDays: 60, active: true, kind: "crypto", equipment: "Goldshell LT6 Array", users: 6913 },
  { id: "m8", name: "Hydra GPU Node", coin: "ETH", hashrate: "3.4 GH/s", pricePerUnit: 800, dailyRoi: 1.7, durationDays: 45, active: true, kind: "crypto", equipment: "RTX 4090 Cluster", users: 10254 },
  { id: "m9", name: "Doge Turbo Rig", coin: "DOGE", hashrate: "180 MH/s", pricePerUnit: 150, dailyRoi: 1.3, durationDays: 30, active: true, kind: "crypto", equipment: "Antminer L7", users: 17640 },
  { id: "m10", name: "Titan Mega Farm", coin: "BTC", hashrate: "1.2 PH/s", pricePerUnit: 12000, dailyRoi: 3.1, durationDays: 180, active: true, kind: "crypto", equipment: "Whatsminer M63S Array", users: 1183 },
  { id: "g4", name: "Summit Gold Claim", coin: "XAU", hashrate: "1.2 kg/mo", pricePerUnit: 750, dailyRoi: 1.6, durationDays: 60, active: true, kind: "gold", equipment: "Gravity Concentrator", users: 5904 },
  { id: "g5", name: "Highland Refinery", coin: "XAU", hashrate: "4.5 kg/mo", pricePerUnit: 3200, dailyRoi: 2.3, durationDays: 120, active: true, kind: "gold", equipment: "Rotary Kiln Refinery", users: 2731 },
  { id: "g6", name: "Delta Alluvial Line", coin: "XAU", hashrate: "0.8 kg/mo", pricePerUnit: 400, dailyRoi: 1.5, durationDays: 45, active: true, kind: "gold", equipment: "Alluvial Sluice Line", users: 8617 },
  { id: "g7", name: "Sovereign Bullion Vault", coin: "XAU", hashrate: "14 kg/mo", pricePerUnit: 15000, dailyRoi: 3.2, durationDays: 180, active: true, kind: "gold", equipment: "Excavator Fleet", users: 842 },
  { id: "g8", name: "Reef Hard-Rock Mill", coin: "XAU", hashrate: "6 kg/mo", pricePerUnit: 5000, dailyRoi: 2.6, durationDays: 150, active: true, kind: "gold", equipment: "Hard-Rock Ball Mill", users: 1958 },
];

const seedMarketServices: MarketServiceItem[] = [
  // Featured & unseen micro-cap launches across all categories
  { id: "am-montra", symbol: "MONTRA", name: "Montra Protocol", pair: "MONTRA/USDC", chain: "BASE", kind: "token", category: "Trending", price: 0.00986, pct5m: -0.75, pct1h: 1.23, pct6h: 1.43, pct24h: 33.8, mcap: 10700000, liquidity: 980000, vol24h: 2240000, holders: 4179, buys24h: 8640, sells24h: 5010, traders24h: 4179, contractAddress: "0x063f...a1f327", description: "The House Of All Launches — on-chain discovery liquidity hub.", dailyYieldPct: 3.1, active: true, isNew: true },
  { id: "am-kinetiq", symbol: "KINETIQ", name: "Kinetiq Protocol", pair: "KINETIQ/HYPER", chain: "HYPER", kind: "token", category: "AI", price: 0.0421, pct5m: 1.4, pct1h: 6.8, pct6h: 15.2, pct24h: 29.45, mcap: 18400000, liquidity: 1420000, vol24h: 3180000, holders: 3384, buys24h: 6420, sells24h: 3190, traders24h: 2890, contractAddress: "0xKin9...882e", description: "Stealth precompile execution and AI intent clearing token.", dailyYieldPct: 2.9, active: true, isNew: true },
  { id: "am-elysium", symbol: "ELYSIUM", name: "Elysium Labs", pair: "ELYSIUM/ETH", chain: "ETH", kind: "token", category: "Memes", price: 0.00318, pct5m: 2.15, pct1h: 9.4, pct6h: 22.1, pct24h: 41.2, mcap: 3180000, liquidity: 284000, vol24h: 912000, holders: 2640, buys24h: 4920, sells24h: 2410, traders24h: 1940, contractAddress: "0xElys...318f", description: "Under-the-radar meme + culture micro-cap rotation token.", dailyYieldPct: 2.8, active: true, isNew: true },
  { id: "am-looksmax", symbol: "LOOKSMAX", name: "LooksMax Protocol", pair: "LOOKSMAX/SOL", chain: "SOL", kind: "token", category: "Trending", price: 0.000324, pct5m: 3.12, pct1h: 11.4, pct6h: -8.4, pct24h: -22.89, mcap: 309100, liquidity: 48200, vol24h: 194000, holders: 1420, buys24h: 3180, sells24h: 2890, traders24h: 1120, contractAddress: "Lookx9...7mPx", description: "Micro-cap Solana social attention meme coin seeing rapid speculative rotations.", dailyYieldPct: 3.1, active: true, isNew: true },
  { id: "am-weights", symbol: "WEIGHTS", name: "Weights AI", pair: "WEIGHTS/SOL", chain: "SOL", kind: "token", category: "Trending", price: 0.000391, pct5m: 6.45, pct1h: 48.2, pct6h: 214.8, pct24h: 16921.47, mcap: 383500, liquidity: 61900, vol24h: 842000, holders: 2840, buys24h: 8910, sells24h: 4120, traders24h: 3940, contractAddress: "Wght3b...9sK2", description: "Freshly launched micro-cap compute weights token surging across early discovery desks.", dailyYieldPct: 3.4, active: true, isNew: true },
  { id: "am-etchy", symbol: "ETCHY", name: "Etchy Bird", pair: "ETCHY/ETH", chain: "ETH", kind: "token", category: "Trending", price: 0.00666, pct5m: 1.18, pct1h: 4.32, pct6h: 6.1, pct24h: 8.67, mcap: 5760000, liquidity: 492000, vol24h: 1240000, holders: 14820, buys24h: 5210, sells24h: 3980, traders24h: 3110, contractAddress: "0xEtch...666e", description: "Emerging low-float collector & meme hybrid with sticky whale accumulation.", dailyYieldPct: 2.5, active: true, isNew: true },
  { id: "am-two", symbol: "TWO", name: "Two Coin", pair: "TWO/SOL", chain: "SOL", kind: "token", category: "Trending", price: 0.00296, pct5m: 2.41, pct1h: 9.15, pct6h: 17.8, pct24h: 30.84, mcap: 2840000, liquidity: 265000, vol24h: 790000, holders: 9410, buys24h: 4620, sells24h: 2840, traders24h: 2390, contractAddress: "Two2xP...4vQz", description: "Unlisted cult Solana coin gaining traction among high-frequency meme desks.", dailyYieldPct: 2.8, active: true, isNew: true },
  { id: "am-brok", symbol: "BROK", name: "Brok Finance", pair: "BROK/BASE", chain: "BASE", kind: "token", category: "Trending", price: 0.000889, pct5m: 1.94, pct1h: 6.82, pct6h: 12.9, pct24h: 24.65, mcap: 863700, liquidity: 112000, vol24h: 348000, holders: 4180, buys24h: 2940, sells24h: 1890, traders24h: 1640, contractAddress: "0xBrok...889b", description: "Base micro-cap humor token paired with tight on-chain liquidity pools.", dailyYieldPct: 2.9, active: true, isNew: true },
  { id: "am-opium", symbol: "OPIUM", name: "OpiumBird", pair: "OPIUM/SOL", chain: "SOL", kind: "token", category: "Memes", price: 0.00046, pct5m: -1.42, pct1h: -4.18, pct6h: -9.6, pct24h: -19.3, mcap: 458500, liquidity: 58000, vol24h: 218000, holders: 3120, buys24h: 1940, sells24h: 2310, traders24h: 1290, contractAddress: "OpmB1r...3dX9", description: "Obscure cult avian memecoin experiencing volatile wash-out swings.", dailyYieldPct: 2.7, active: true, isNew: true },
  { id: "am-agenc", symbol: "AGENC", name: "Agenc Protocol", pair: "AGENC/BASE", chain: "BASE", kind: "token", category: "AI", price: 0.00234, pct5m: 1.62, pct1h: 5.91, pct6h: 14.2, pct24h: 25.79, mcap: 2330000, liquidity: 215000, vol24h: 614000, holders: 6820, buys24h: 3420, sells24h: 2180, traders24h: 1980, contractAddress: "0xAgen...234c", description: "Micro-cap autonomous execution agent coin unknown on centralized venues.", dailyYieldPct: 2.6, active: true, isNew: true },
  { id: "am-punch", symbol: "PUNCH", name: "Punch Inu", pair: "PUNCH/SOL", chain: "SOL", kind: "token", category: "Memes", price: 0.000184, pct5m: -2.1, pct1h: -6.5, pct6h: -12.4, pct24h: -21.74, mcap: 1830000, liquidity: 149000, vol24h: 492000, holders: 5490, buys24h: 2680, sells24h: 2940, traders24h: 1710, contractAddress: "Pnch88...2kLm", description: "Fast-moving grassroots Solana memecoin traded by early trench wallets.", dailyYieldPct: 2.8, active: true, isNew: true },
  { id: "am-skynet", symbol: "SKYNET", name: "Skynet Mesh", pair: "SKYNET/SOL", chain: "SOL", kind: "token", category: "AI", price: 0.000372, pct5m: 5.8, pct1h: 24.4, pct6h: 68.2, pct24h: 120.05, mcap: 371700, liquidity: 52400, vol24h: 438000, holders: 2410, buys24h: 4820, sells24h: 1940, traders24h: 2190, contractAddress: "SkyN9x...0aVt", description: "Newly discovered synthetic AI mesh coin catching stealth whale bids.", dailyYieldPct: 3.3, active: true, isNew: true },
  { id: "am-pups", symbol: "PUPS", name: "Pups World", pair: "PUPS/BTC", chain: "BTC", kind: "token", category: "Memes", price: 0.00304, pct5m: 1.88, pct1h: 8.72, pct6h: 19.4, pct24h: 38.92, mcap: 3030000, liquidity: 310000, vol24h: 882000, holders: 11240, buys24h: 5140, sells24h: 2790, traders24h: 2940, contractAddress: "PupsRu...904x", description: "Bitcoin-adjacent rune memecoin bridged for high-speed mirror liquidity.", dailyYieldPct: 2.9, active: true, isNew: true },
  { id: "am-natix", symbol: "NATIX", name: "Natix Edge", pair: "NATIX/SOL", chain: "SOL", kind: "token", category: "AI", price: 0.0191, pct5m: 0.85, pct1h: 3.12, pct6h: 7.4, pct24h: 14.28, mcap: 19100000, liquidity: 1420000, vol24h: 2890000, holders: 21400, buys24h: 6180, sells24h: 4020, traders24h: 3420, contractAddress: "Natx4k...910z", description: "Low-profile decentralized spatial sensor network token quietly gaining volume.", dailyYieldPct: 2.2, active: true },
  { id: "am-glorp", symbol: "GLORP", name: "Glorp Cat", pair: "GLORP/SOL", chain: "SOL", kind: "token", category: "Memes", price: 0.000128, pct5m: 4.15, pct1h: 18.6, pct6h: 42.1, pct24h: 86.4, mcap: 218000, liquidity: 34500, vol24h: 162000, holders: 1180, buys24h: 2840, sells24h: 1210, traders24h: 980, contractAddress: "Glrp77...1mQa", description: "Obscure alien cat memecoin discovered in fresh on-chain pool launches.", dailyYieldPct: 3.2, active: true, isNew: true },
  { id: "am-zynk", symbol: "ZYNK", name: "Zynk Zero", pair: "ZYNK/BASE", chain: "BASE", kind: "token", category: "Memes", price: 0.000612, pct5m: 2.04, pct1h: 9.8, pct6h: 21.5, pct24h: 44.12, mcap: 612000, liquidity: 89000, vol24h: 294000, holders: 2640, buys24h: 3110, sells24h: 1740, traders24h: 1480, contractAddress: "0xZynk...0612", description: "Unlisted Base micro-meme with growing clan copy-flow activity.", dailyYieldPct: 2.9, active: true, isNew: true },
  { id: "am-mogu", symbol: "MOGU", name: "Mogu Coin", pair: "MOGU/ETH", chain: "ETH", kind: "token", category: "Memes", price: 0.0000492, pct5m: -0.95, pct1h: 2.4, pct6h: 11.2, pct24h: 29.8, mcap: 492000, liquidity: 67200, vol24h: 184000, holders: 1920, buys24h: 2120, sells24h: 1510, traders24h: 1140, contractAddress: "0xMogu...492a", description: "Stealth Ethereum meme launch quietly accumulated by early whale wallets.", dailyYieldPct: 2.7, active: true, isNew: true },
  { id: "am-chomp", symbol: "CHOMP", name: "Chomp Coin", pair: "CHOMP/BASE", chain: "BASE", kind: "token", category: "Memes", price: 0.0842, pct5m: 1.32, pct1h: 6.18, pct6h: 15.9, pct24h: 33.4, mcap: 8420000, liquidity: 640000, vol24h: 1480000, holders: 16200, buys24h: 4910, sells24h: 3120, traders24h: 2680, contractAddress: "0xChmp...0842", description: "Niche Base mascot token overlooked by mainstream exchanges.", dailyYieldPct: 2.5, active: true },
  { id: "am-kobo", symbol: "KOBO", name: "Kobo Cash", pair: "KOBO/SOL", chain: "SOL", kind: "token", category: "Memes", price: 0.000275, pct5m: 3.4, pct1h: 14.2, pct6h: 31.8, pct24h: 64.5, mcap: 275000, liquidity: 41000, vol24h: 158000, holders: 1340, buys24h: 2490, sells24h: 1090, traders24h: 920, contractAddress: "Kobo5x...88tN", description: "Brand-new obscure Solana micro-cap meme coin.", dailyYieldPct: 3.1, active: true, isNew: true },
  { id: "am-snib", symbol: "SNIB", name: "Snibbles", pair: "SNIB/SOL", chain: "SOL", kind: "token", category: "Memes", price: 0.0000914, pct5m: -1.8, pct1h: -3.2, pct6h: 8.7, pct24h: 19.6, mcap: 191400, liquidity: 29800, vol24h: 112000, holders: 890, buys24h: 1720, sells24h: 1380, traders24h: 740, contractAddress: "Snib2m...44pL", description: "Microscopic fair-launch memecoin with active sniper order flow.", dailyYieldPct: 3.0, active: true, isNew: true },
  { id: "am-neura", symbol: "NEURA", name: "Neura Compute", pair: "NEURA/ETH", chain: "ETH", kind: "token", category: "AI", price: 0.0418, pct5m: 1.95, pct1h: 8.1, pct6h: 19.2, pct24h: 41.6, mcap: 4180000, liquidity: 390000, vol24h: 980000, holders: 5420, buys24h: 3640, sells24h: 1920, traders24h: 2110, contractAddress: "0xNeur...0418", description: "Unpopular AI inference micro-token quietly backed by quant desks.", dailyYieldPct: 2.6, active: true, isNew: true },
  { id: "am-synai", symbol: "SYNAI", name: "Synapse Micro", pair: "SYNAI/BASE", chain: "BASE", kind: "token", category: "AI", price: 0.00745, pct5m: 0.72, pct1h: 3.9, pct6h: 10.4, pct24h: 27.1, mcap: 1490000, liquidity: 168000, vol24h: 412000, holders: 3290, buys24h: 2210, sells24h: 1410, traders24h: 1320, contractAddress: "0xSyna...0745", description: "Emerging zero-knowledge AI routing token on Base.", dailyYieldPct: 2.5, active: true, isNew: true },
  { id: "am-cortex9", symbol: "CORTEX9", name: "Cortex Nine", pair: "CORTEX9/SOL", chain: "SOL", kind: "token", category: "AI", price: 0.00168, pct5m: 2.85, pct1h: 12.1, pct6h: 29.4, pct24h: 58.2, mcap: 840000, liquidity: 96000, vol24h: 319000, holders: 2190, buys24h: 2890, sells24h: 1420, traders24h: 1510, contractAddress: "Crtx9a...5mPq", description: "Stealth autonomous swarm AI coin launched outside major aggregators.", dailyYieldPct: 3.0, active: true, isNew: true },
  { id: "am-qbit", symbol: "QBIT", name: "Qubit Ledger", pair: "QBIT/ETH", chain: "ETH", kind: "token", category: "Majors", price: 0.142, pct5m: 0.64, pct1h: 2.8, pct6h: 6.4, pct24h: 15.9, mcap: 14200000, liquidity: 1180000, vol24h: 2410000, holders: 18900, buys24h: 4120, sells24h: 2680, traders24h: 2290, contractAddress: "0xQbit...0142", description: "Undiscovered post-quantum settlement coin with rising institutional mirror depth.", dailyYieldPct: 2.1, active: true, isNew: true },
  { id: "am-tarax", symbol: "TARAX", name: "Tarax Network", pair: "TARAX/ETH", chain: "ETH", kind: "token", category: "Majors", price: 0.00912, pct5m: 0.48, pct1h: 1.95, pct6h: 5.8, pct24h: 12.4, mcap: 9120000, liquidity: 740000, vol24h: 1620000, holders: 12400, buys24h: 3090, sells24h: 2140, traders24h: 1780, contractAddress: "0xTara...0912", description: "Under-the-radar DAG Layer-1 token rarely covered by mainstream desks.", dailyYieldPct: 1.9, active: true },
  { id: "am-neox", symbol: "NEOX", name: "Neox Chain", pair: "NEOX/USDT", chain: "BTC", kind: "token", category: "Majors", price: 0.00215, pct5m: -0.35, pct1h: 1.4, pct6h: 4.9, pct24h: 11.8, mcap: 2150000, liquidity: 218000, vol24h: 540000, holders: 6420, buys24h: 1980, sells24h: 1320, traders24h: 1150, contractAddress: "Neox7b...2150", description: "Obscure Proof-of-Work & gaming chain token with tight whale holdings.", dailyYieldPct: 2.0, active: true, isNew: true },
  { id: "am-dione", symbol: "DIONE", name: "Dione Grid", pair: "DIONE/ETH", chain: "ETH", kind: "token", category: "Majors", price: 0.00486, pct5m: 0.91, pct1h: 3.45, pct6h: 8.2, pct24h: 17.3, mcap: 4860000, liquidity: 420000, vol24h: 890000, holders: 9810, buys24h: 2640, sells24h: 1790, traders24h: 1490, contractAddress: "0xDion...0486", description: "Emerging renewable grid L1 ecosystem token overlooked by big venues.", dailyYieldPct: 2.1, active: true },
  // Established majors & flagship pairs
  { id: "am-sol", symbol: "SOL", name: "Solana", pair: "SOL/USDC", chain: "SOL", kind: "token", category: "Trending", price: 148.62, pct5m: 0.92, pct1h: 4.18, pct6h: 7.45, pct24h: 11.34, mcap: 71800000000, liquidity: 94200000, vol24h: 6840000000, holders: 12400000, buys24h: 98400, sells24h: 64100, traders24h: 58300, contractAddress: "So111...1112", description: "High-throughput Layer-1 ecosystem spot execution with tight spread depth.", dailyYieldPct: 1.8, active: true },
  { id: "am-hype", symbol: "HYPE", name: "HyperLiquid", pair: "HYPE/USDC", chain: "HYPER", kind: "token", category: "Trending", price: 24.18, pct5m: 1.45, pct1h: 6.72, pct6h: 14.2, pct24h: 22.84, mcap: 8080000000, liquidity: 41600000, vol24h: 918000000, holders: 418900, buys24h: 52300, sells24h: 29800, traders24h: 34200, contractAddress: "0xhype...2418", description: "On-chain orderbook native token with surge momentum from perp fee buybacks.", dailyYieldPct: 2.3, active: true },
  { id: "am-pepe", symbol: "PEPE", name: "Pepe", pair: "PEPE/USDC", chain: "ETH", kind: "token", category: "Memes", price: 0.0000184, pct5m: -0.62, pct1h: 3.15, pct6h: 9.8, pct24h: 18.4, mcap: 7740000000, liquidity: 52100000, vol24h: 1840000000, holders: 392400, buys24h: 67900, sells24h: 41200, traders24h: 42100, contractAddress: "0x6982...1933", description: "Top ETH meme liquidity benchmark with heavy retail & quant desk flow.", dailyYieldPct: 2.6, active: true },
  { id: "am-wif", symbol: "WIF", name: "dogwifhat", pair: "WIF/SOL", chain: "SOL", kind: "token", category: "Memes", price: 2.41, pct5m: 0.88, pct1h: 5.4, pct6h: -2.15, pct24h: 9.75, mcap: 2410000000, liquidity: 28900000, vol24h: 615000000, holders: 214500, buys24h: 41200, sells24h: 31800, traders24h: 26700, contractAddress: "EKpQ...WIF8", description: "Solana high-beta cultural token capturing ecosystem velocity rotations.", dailyYieldPct: 2.4, active: true },
  { id: "am-tao", symbol: "TAO", name: "Bittensor", pair: "TAO/USDT", chain: "ETH", kind: "token", category: "AI", price: 486.4, pct5m: 0.55, pct1h: 2.9, pct6h: 8.3, pct24h: 14.62, mcap: 3820000000, liquidity: 37400000, vol24h: 428000000, holders: 184300, buys24h: 29400, sells24h: 16800, traders24h: 19200, contractAddress: "0xtao...4864", description: "Decentralized AI compute & subnet incentive network tracked by institutional funds.", dailyYieldPct: 2.0, active: true },
  { id: "am-virtual", symbol: "VIRTUAL", name: "Virtuals Protocol", pair: "VIRTUAL/USDC", chain: "BASE", kind: "token", category: "AI", price: 3.18, pct5m: 1.72, pct1h: 7.45, pct6h: 18.6, pct24h: 31.2, mcap: 2060000000, liquidity: 24500000, vol24h: 512000000, holders: 248100, buys24h: 48100, sells24h: 24900, traders24h: 31050, contractAddress: "0xvirt...3180", description: "Autonomous AI agent launchpad on Base leading AI-agent capital inflows.", dailyYieldPct: 2.7, active: true },
  { id: "am-btc", symbol: "BTC", name: "Bitcoin", pair: "BTC/USDT", chain: "BTC", kind: "token", category: "Majors", price: 46383.35, pct5m: -4.16, pct1h: -3.98, pct6h: -4.38, pct24h: -7.16, mcap: 920200000000, liquidity: 428000000, vol24h: 24600000, holders: 54200000, buys24h: 148200, sells24h: 112400, traders24h: 91400, contractAddress: "cbbtcf...w4iMij", description: "Flagship spot Bitcoin liquidity pool routed across deep VIET AI institutional books.", dailyYieldPct: 1.4, active: true },
  { id: "am-eth", symbol: "ETH", name: "Ethereum", pair: "ETH/USDT", chain: "ETH", kind: "token", category: "Majors", price: 1424.07, pct5m: -0.45, pct1h: -1.12, pct6h: -2.05, pct24h: -3.06, mcap: 172000000000, liquidity: 310000000, vol24h: 18400000000, holders: 132000000, buys24h: 112000, sells24h: 98400, traders24h: 76300, contractAddress: "0xC02a...6Cc2", description: "Settlement layer spot pair with deep ETF arbitrage and staking yield demand.", dailyYieldPct: 1.3, active: true },
  // Unseen/niche Perps + Flagship Perps
  { id: "am-montra-perp", symbol: "MONTRA-PERP", name: "Montra Perpetual", pair: "MONTRA-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 0.00989, pct5m: 1.4, pct1h: 4.8, pct6h: 12.6, pct24h: 34.1, mcap: 10700000, liquidity: 740000, vol24h: 3120000, holders: 5180, buys24h: 7420, sells24h: 4190, traders24h: 3410, contractAddress: "PERP-MNT-USD", description: "High-liquidity perpetual futures contract on MONTRA launch ecosystem.", dailyYieldPct: 3.0, maxLeverage: 25, active: true, isNew: true },
  { id: "am-kinetiq-perp", symbol: "KINETIQ-PERP", name: "Kinetiq Perpetual", pair: "KINETIQ-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 0.0423, pct5m: 1.9, pct1h: 7.4, pct6h: 16.5, pct24h: 30.8, mcap: 18400000, liquidity: 910000, vol24h: 4210000, holders: 4120, buys24h: 6910, sells24h: 3480, traders24h: 2980, contractAddress: "PERP-KNQ-USD", description: "AI intent perpetual contract with up to 20x leverage.", dailyYieldPct: 2.8, maxLeverage: 20, active: true, isNew: true },
  { id: "am-looksmax-perp", symbol: "LOOKSMAX-PERP", name: "LooksMax Perpetual", pair: "LOOKSMAX-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 0.000326, pct5m: 2.9, pct1h: 12.1, pct6h: 28.4, pct24h: 62.5, mcap: 309100, liquidity: 220000, vol24h: 1420000, holders: 4200, buys24h: 6180, sells24h: 3940, traders24h: 2810, contractAddress: "PERP-LOOKS-USD", description: "High-volatility micro-cap meme perpetual contract with 15x leverage.", dailyYieldPct: 3.1, maxLeverage: 15, active: true, isNew: true },
  { id: "am-glorp-perp", symbol: "GLORP-PERP", name: "Glorp Perpetual", pair: "GLORP-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 0.000129, pct5m: 3.8, pct1h: 19.2, pct6h: 44.5, pct24h: 91.2, mcap: 218000, liquidity: 165000, vol24h: 980000, holders: 2940, buys24h: 4120, sells24h: 2380, traders24h: 1950, contractAddress: "PERP-GLRP-USD", description: "Speculative emerging memecoin perp contract.", dailyYieldPct: 3.2, maxLeverage: 10, active: true, isNew: true },
  { id: "am-skynet-perp", symbol: "SKYNET-PERP", name: "Skynet Perpetual", pair: "SKYNET-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 0.000375, pct5m: 4.9, pct1h: 22.8, pct6h: 65.4, pct24h: 118.4, mcap: 371700, liquidity: 290000, vol24h: 1840000, holders: 3810, buys24h: 5910, sells24h: 2840, traders24h: 2480, contractAddress: "PERP-SKYN-USD", description: "Synthetic AI micro-cap perpetual futures pair.", dailyYieldPct: 3.0, maxLeverage: 20, active: true, isNew: true },
  { id: "am-krak-perp", symbol: "KRAK-PERP", name: "Krak Protocol Perp", pair: "KRAK-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 0.428, pct5m: 1.25, pct1h: 5.4, pct6h: 13.8, pct24h: 29.4, mcap: 4280000, liquidity: 890000, vol24h: 5120000, holders: 8420, buys24h: 7210, sells24h: 4190, traders24h: 3620, contractAddress: "PERP-KRAK-USD", description: "Niche orderbook liquidity perp contract with tight funding.", dailyYieldPct: 2.6, maxLeverage: 25, active: true, isNew: true },
  { id: "am-btc-perp", symbol: "BTC-PERP", name: "Bitcoin Perpetual", pair: "BTC-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 46410.0, pct5m: 0.41, pct1h: 2.04, pct6h: 3.65, pct24h: 5.18, mcap: 920200000000, liquidity: 520000000, vol24h: 44100000000, holders: 894000, buys24h: 194000, sells24h: 158000, traders24h: 108400, contractAddress: "PERP-BTC-USD", description: "Perpetual futures contract on BTC with up to 50x leverage and tight funding.", dailyYieldPct: 2.1, maxLeverage: 50, active: true },
  { id: "am-sol-perp", symbol: "SOL-PERP", name: "Solana Perpetual", pair: "SOL-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 56.52, pct5m: -1.05, pct1h: -1.45, pct6h: -1.8, pct24h: -1.81, mcap: 71800000000, liquidity: 138000000, vol24h: 8920000000, holders: 312000, buys24h: 116000, sells24h: 82400, traders24h: 64200, contractAddress: "PERP-SOL-USD", description: "High-liquidity SOL perpetual contract supporting directional & hedge desks.", dailyYieldPct: 2.4, maxLeverage: 25, active: true },
  { id: "am-nvda-perp", symbol: "NVDA-PERP", name: "NVIDIA Perpetual", pair: "NVDA-PERP", chain: "HYPER", kind: "perp", category: "Perps", price: 138.4, pct5m: 0.29, pct1h: 1.42, pct6h: 4.05, pct24h: 6.72, mcap: 3390000000000, liquidity: 185000000, vol24h: 3420000000, holders: 215000, buys24h: 62100, sells24h: 44800, traders24h: 38900, contractAddress: "PERP-NVDA-USD", description: "24/7 synthetic equity perpetual tracking AI semiconductor bellwether flow.", dailyYieldPct: 1.9, maxLeverage: 20, active: true },
];

const seedMarketClans: MarketClan[] = [
  { id: "clan-dabal", name: "Dabal", badge: "1", members: 26, pnlUsd: 357800, accent: "#f59e0b", rank: 1 },
  { id: "clan-unipcs", name: "Unipcs", badge: "2", members: 2, pnlUsd: 186600, accent: "#38bdf8", rank: 2 },
  { id: "clan-nwo", name: "nWo", badge: "3", members: 14, pnlUsd: 66200, accent: "#a855f7", rank: 3 },
  { id: "clan-titus", name: "TitusTradz", badge: "4", members: 20, pnlUsd: 66000, accent: "#94a3b8", rank: 4 },
  { id: "clan-hft", name: "HFT", badge: "5", members: 23, pnlUsd: 62500, accent: "#10b981", rank: 5 },
  { id: "clan-patience", name: "Patience", badge: "6", members: 24, pnlUsd: 50000, accent: "#ec4899", rank: 6 },
];

const seedMarketTraders: MarketLeaderboardTrader[] = [
  {
    id: "tr-inyourwalls",
    name: "inyourwalls",
    handle: "inyourwalls",
    avatarId: "anime-emerald",
    avatarBg: "from-emerald-500 to-teal-700",
    avatarInitials: "IW",
    bio: "duh.",
    clanId: "clan-dabal",
    verified: true,
    avgHoldLabel: "42d 8h avg. hold",
    tradesCount: 557,
    joinedLabel: "Joined May 2026",
    mutuals: 15,
    following: 0,
    followers: 113300,
    pnl24h: 71376.79,
    pnl7d: 184210.4,
    pnl30d: 492180.15,
    pnlAll: 984512.88,
    equityValue: 612645.52,
    totalCash: 148200.0,
    equitySeries: [298000, 312000, 308000, 325000, 341000, 338000, 369000, 412000, 398000, 452000, 521000, 488000, 565000, 612645.52],
    topTrades: [
      { marketId: "am-looksmax", symbol: "LOOKSMAX", pnlUsd: 805372.57, roiPct: 1882.48 },
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 169436.8, roiPct: 93.79 },
      { marketId: "am-brok", symbol: "BROK", pnlUsd: 112456.02, roiPct: 431.13 },
      { marketId: "am-weights", symbol: "WEIGHTS", pnlUsd: 107453.83, roiPct: 964.52 },
      { marketId: "am-skynet", symbol: "SKYNET", pnlUsd: 77816.16, roiPct: 89.0 },
    ],
    heldSymbols: ["LOOKSMAX", "MONTRA", "BROK", "WEIGHTS", "SKYNET"],
    followedByUserIds: [],
  },
  {
    id: "tr-ethermonk",
    name: "ether_monk",
    handle: "ether_monk",
    avatarId: "cyber-gold",
    avatarBg: "from-amber-500 to-orange-700",
    avatarInitials: "EM",
    bio: "micro-cap trench hunter · sizing low-float AI & meme pivots early.",
    clanId: "clan-dabal",
    verified: true,
    avgHoldLabel: "18d 4h avg. hold",
    tradesCount: 842,
    joinedLabel: "Joined Mar 2026",
    mutuals: 9,
    following: 42,
    followers: 68400,
    pnl24h: 63850.04,
    pnl7d: 142900.2,
    pnl30d: 318400.9,
    pnlAll: 645210.4,
    equityValue: 486920.15,
    totalCash: 112400.0,
    equitySeries: [220000, 238000, 254000, 249000, 281000, 315000, 309000, 358000, 392000, 421000, 449000, 472000, 486920.15],
    topTrades: [
      { marketId: "am-etchy", symbol: "ETCHY", pnlUsd: 294120.4, roiPct: 742.15 },
      { marketId: "am-pups", symbol: "PUPS", pnlUsd: 118420.1, roiPct: 388.6 },
      { marketId: "am-glorp", symbol: "GLORP", pnlUsd: 84210.5, roiPct: 512.4 },
      { marketId: "am-neura", symbol: "NEURA", pnlUsd: 62140.0, roiPct: 164.2 },
      { marketId: "am-two", symbol: "TWO", pnlUsd: 49210.8, roiPct: 92.5 },
    ],
    heldSymbols: ["ETCHY", "PUPS", "GLORP", "NEURA", "TWO"],
    followedByUserIds: [],
  },
  {
    id: "tr-ogle",
    name: "ogle",
    handle: "ogle",
    avatarId: "neon-visor",
    avatarBg: "from-violet-500 to-fuchsia-700",
    avatarInitials: "OG",
    bio: "on-chain orderflow & perp funding spreads.",
    clanId: "clan-unipcs",
    verified: true,
    avgHoldLabel: "9d 14h avg. hold",
    tradesCount: 419,
    joinedLabel: "Joined Apr 2026",
    mutuals: 11,
    following: 18,
    followers: 54900,
    pnl24h: 59877.16,
    pnl7d: 128400.5,
    pnl30d: 284900.0,
    pnlAll: 519400.2,
    equityValue: 394810.64,
    totalCash: 96500.0,
    equitySeries: [195000, 202000, 218000, 241000, 236000, 268000, 294000, 319000, 338000, 362000, 378000, 394810.64],
    topTrades: [
      { marketId: "am-hype", symbol: "HYPE", pnlUsd: 214900.0, roiPct: 618.4 },
      { marketId: "am-skynet-perp", symbol: "SKYNET-PERP", pnlUsd: 98400.2, roiPct: 284.1 },
      { marketId: "am-zynk", symbol: "ZYNK", pnlUsd: 74200.9, roiPct: 214.8 },
      { marketId: "am-cortex9", symbol: "CORTEX9", pnlUsd: 52100.4, roiPct: 141.3 },
      { marketId: "am-qbit", symbol: "QBIT", pnlUsd: 38900.0, roiPct: 96.4 },
    ],
    heldSymbols: ["HYPE", "SKYNET-PERP", "ZYNK", "CORTEX9"],
    followedByUserIds: [],
  },
  {
    id: "tr-dumberdegen",
    name: "DumberDegenEater",
    handle: "DumberDegenEater",
    avatarId: "ocean-wave",
    avatarBg: "from-sky-500 to-blue-700",
    avatarInitials: "DD",
    bio: "early trench liquidity sniper · tracking new mints 24/7.",
    clanId: "clan-dabal",
    verified: false,
    avgHoldLabel: "5d 6h avg. hold",
    tradesCount: 688,
    joinedLabel: "Joined Mar 2026",
    mutuals: 8,
    following: 29,
    followers: 48200,
    pnl24h: 54110.8,
    pnl7d: 118400.2,
    pnl30d: 254800.0,
    pnlAll: 461200.5,
    equityValue: 356900.42,
    totalCash: 84200.0,
    equitySeries: [172000, 189000, 204000, 212000, 228000, 249000, 271000, 294000, 315000, 338000, 356900.42],
    topTrades: [
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 184200.5, roiPct: 492.4 },
      { marketId: "am-looksmax", symbol: "LOOKSMAX", pnlUsd: 92400.0, roiPct: 318.2 },
      { marketId: "am-glorp", symbol: "GLORP", pnlUsd: 54100.8, roiPct: 194.6 },
      { marketId: "am-weights", symbol: "WEIGHTS", pnlUsd: 41200.0, roiPct: 121.0 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 29400.1, roiPct: 84.3 },
    ],
    heldSymbols: ["MONTRA", "LOOKSMAX", "GLORP", "WEIGHTS"],
    followedByUserIds: [],
  },
  {
    id: "tr-avgjoes",
    name: "AvgJoesCrypto",
    handle: "AvgJoesCrypto",
    avatarId: "space-duck",
    avatarBg: "from-amber-400 to-yellow-600",
    avatarInitials: "AJ",
    bio: "conviction sizing on unseen launchpads & AI runners.",
    clanId: "clan-unipcs",
    verified: true,
    avgHoldLabel: "7d 14h avg. hold",
    tradesCount: 512,
    joinedLabel: "Joined Apr 2026",
    mutuals: 10,
    following: 22,
    followers: 42900,
    pnl24h: 53531.1,
    pnl7d: 112900.0,
    pnl30d: 249100.6,
    pnlAll: 438900.0,
    equityValue: 341280.19,
    totalCash: 79400.0,
    equitySeries: [164000, 178000, 191000, 206000, 224000, 239000, 258000, 279000, 301000, 322000, 341280.19],
    topTrades: [
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 162400.0, roiPct: 441.2 },
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 88200.5, roiPct: 264.8 },
      { marketId: "am-hype", symbol: "HYPE", pnlUsd: 64100.0, roiPct: 174.1 },
      { marketId: "am-pups", symbol: "PUPS", pnlUsd: 42900.2, roiPct: 112.9 },
      { marketId: "am-brok", symbol: "BROK", pnlUsd: 31400.0, roiPct: 86.2 },
    ],
    heldSymbols: ["MONTRA", "KINETIQ", "HYPE", "PUPS"],
    followedByUserIds: [],
  },
  {
    id: "tr-duecyan",
    name: "DueCyanAsp",
    handle: "DueCyanAsp",
    avatarId: "aurora-cat",
    avatarBg: "from-sky-500 to-indigo-700",
    avatarInitials: "DC",
    bio: "patience compounds. spotting unseen coins before CEX chatter.",
    clanId: "clan-titus",
    verified: false,
    avgHoldLabel: "24d 2h avg. hold",
    tradesCount: 312,
    joinedLabel: "Joined Jun 2026",
    mutuals: 6,
    following: 27,
    followers: 31200,
    pnl24h: 52828.66,
    pnl7d: 109420.1,
    pnl30d: 241800.4,
    pnlAll: 418900.0,
    equityValue: 328450.18,
    totalCash: 78100.0,
    equitySeries: [168000, 174000, 192000, 205000, 219000, 234000, 248000, 261000, 289000, 304000, 319000, 328450.18],
    topTrades: [
      { marketId: "am-kobo", symbol: "KOBO", pnlUsd: 164200.0, roiPct: 540.2 },
      { marketId: "am-mogu", symbol: "MOGU", pnlUsd: 88100.4, roiPct: 294.7 },
      { marketId: "am-punch", symbol: "PUNCH", pnlUsd: 61400.2, roiPct: 184.5 },
      { marketId: "am-opium", symbol: "OPIUM", pnlUsd: 44800.9, roiPct: 132.1 },
      { marketId: "am-chomp", symbol: "CHOMP", pnlUsd: 31200.5, roiPct: 88.4 },
    ],
    heldSymbols: ["KOBO", "MOGU", "PUNCH", "OPIUM"],
    followedByUserIds: [],
  },
  {
    id: "tr-edwardyyy",
    name: "Edwardyyy",
    handle: "Edwardyyy",
    avatarId: "default-pink",
    avatarBg: "from-pink-500 to-fuchsia-600",
    avatarInitials: "ED",
    bio: "building positions on MONTRA & Kinetiq precompile thesis.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "6d 20h avg. hold",
    tradesCount: 472,
    joinedLabel: "Joined May 2026",
    mutuals: 9,
    following: 16,
    followers: 38400,
    pnl24h: 52623.2,
    pnl7d: 108400.5,
    pnl30d: 229100.8,
    pnlAll: 398500.4,
    equityValue: 312942.87,
    totalCash: 71400.0,
    equitySeries: [148000, 156000, 169000, 181000, 198000, 214000, 232000, 256000, 274000, 294000, 312942.87],
    topTrades: [
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 162942.87, roiPct: 25.3 },
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 89410.0, roiPct: 218.4 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 64200.1, roiPct: 148.2 },
      { marketId: "am-looksmax", symbol: "LOOKSMAX", pnlUsd: 48200.4, roiPct: 114.6 },
      { marketId: "am-skynet", symbol: "SKYNET", pnlUsd: 33900.0, roiPct: 82.4 },
    ],
    heldSymbols: ["MONTRA", "KINETIQ", "ELYSIUM", "LOOKSMAX"],
    followedByUserIds: [],
  },
  {
    id: "tr-kevnmarker",
    name: "kevnmarker",
    handle: "kevnmarker",
    avatarId: "cobalt-mech",
    avatarBg: "from-cyan-500 to-blue-700",
    avatarInitials: "KM",
    bio: "systematic meme momentum + HFT clan scalps.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "3d 19h avg. hold",
    tradesCount: 1124,
    joinedLabel: "Joined Feb 2026",
    mutuals: 12,
    following: 31,
    followers: 44100,
    pnl24h: 48210.9,
    pnl7d: 96400.8,
    pnl30d: 215400.0,
    pnlAll: 389200.6,
    equityValue: 294180.9,
    totalCash: 84000.0,
    equitySeries: [142000, 155000, 169000, 181000, 194000, 212000, 226000, 244000, 261000, 279000, 294180.9],
    topTrades: [
      { marketId: "am-weights", symbol: "WEIGHTS", pnlUsd: 148200.4, roiPct: 812.0 },
      { marketId: "am-glorp-perp", symbol: "GLORP-PERP", pnlUsd: 79400.1, roiPct: 312.6 },
      { marketId: "am-synai", symbol: "SYNAI", pnlUsd: 54900.2, roiPct: 176.4 },
      { marketId: "am-snib", symbol: "SNIB", pnlUsd: 39200.0, roiPct: 118.2 },
      { marketId: "am-natix", symbol: "NATIX", pnlUsd: 28400.8, roiPct: 74.1 },
    ],
    heldSymbols: ["WEIGHTS", "GLORP-PERP", "SYNAI", "SNIB"],
    followedByUserIds: [],
  },
  {
    id: "tr-thedazzlenov",
    name: "TheDazzleNov",
    handle: "TheDazzleNov",
    avatarId: "crimson-oni",
    avatarBg: "from-rose-500 to-red-700",
    avatarInitials: "TD",
    bio: "Hype cycle. Elysium & Montra momentum entries.",
    clanId: "clan-titus",
    verified: true,
    avgHoldLabel: "11d 3h avg. hold",
    tradesCount: 384,
    joinedLabel: "Joined Apr 2026",
    mutuals: 7,
    following: 21,
    followers: 29800,
    pnl24h: 49363.69,
    pnl7d: 94120.4,
    pnl30d: 198400.2,
    pnlAll: 364800.0,
    equityValue: 279410.55,
    totalCash: 64200.0,
    equitySeries: [134000, 146000, 159000, 174000, 189000, 208000, 224000, 242000, 259000, 279410.55],
    topTrades: [
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 102849.49, roiPct: 192.4 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 78400.0, roiPct: 248.1 },
      { marketId: "am-weights", symbol: "WEIGHTS", pnlUsd: 54100.3, roiPct: 164.8 },
      { marketId: "am-two", symbol: "TWO", pnlUsd: 38200.0, roiPct: 98.2 },
      { marketId: "am-agenc", symbol: "AGENC", pnlUsd: 26400.5, roiPct: 71.4 },
    ],
    heldSymbols: ["MONTRA", "ELYSIUM", "WEIGHTS", "TWO"],
    followedByUserIds: [],
  },
  {
    id: "tr-lysda",
    name: "Lysda_eth",
    handle: "Lysda_eth",
    avatarId: "obsidian-wolf",
    avatarBg: "from-slate-600 to-zinc-800",
    avatarInitials: "LY",
    bio: "on-chain accumulation & ETH micro-cap rotations.",
    clanId: "clan-nwo",
    verified: true,
    avgHoldLabel: "8d 18h avg. hold",
    tradesCount: 416,
    joinedLabel: "Joined May 2026",
    mutuals: 8,
    following: 19,
    followers: 26400,
    pnl24h: 44490.73,
    pnl7d: 89100.2,
    pnl30d: 186200.0,
    pnlAll: 348100.8,
    equityValue: 262840.2,
    totalCash: 58900.0,
    equitySeries: [129000, 138000, 149000, 162000, 178000, 194000, 212000, 229000, 246000, 262840.2],
    topTrades: [
      { marketId: "am-etchy", symbol: "ETCHY", pnlUsd: 118400.0, roiPct: 312.4 },
      { marketId: "am-neura", symbol: "NEURA", pnlUsd: 74200.4, roiPct: 198.2 },
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 51900.8, roiPct: 124.6 },
      { marketId: "am-mogu", symbol: "MOGU", pnlUsd: 38400.0, roiPct: 92.1 },
      { marketId: "am-qbit", symbol: "QBIT", pnlUsd: 24900.0, roiPct: 68.4 },
    ],
    heldSymbols: ["ETCHY", "NEURA", "MONTRA", "MOGU"],
    followedByUserIds: [],
  },
  {
    id: "tr-trxnd",
    name: "trxnd",
    handle: "trxnd",
    avatarId: "matrix-node",
    avatarBg: "from-emerald-600 to-green-900",
    avatarInitials: "TX",
    bio: "Precompiles Race · Kinetiq & Montra research notes.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "4d 9h avg. hold",
    tradesCount: 529,
    joinedLabel: "Joined Apr 2026",
    mutuals: 11,
    following: 25,
    followers: 33900,
    pnl24h: 44120.5,
    pnl7d: 88900.0,
    pnl30d: 192400.5,
    pnlAll: 342800.1,
    equityValue: 258102.31,
    totalCash: 66800.0,
    equitySeries: [136000, 149000, 162000, 175000, 189000, 206000, 221000, 238000, 249000, 258102.31],
    topTrades: [
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 134200.0, roiPct: 384.2 },
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 104102.31, roiPct: 142.8 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 62400.5, roiPct: 178.0 },
      { marketId: "am-skynet", symbol: "SKYNET", pnlUsd: 41800.0, roiPct: 112.4 },
      { marketId: "am-kinetiq-perp", symbol: "KINETIQ-PERP", pnlUsd: 29400.2, roiPct: 84.1 },
    ],
    heldSymbols: ["KINETIQ", "MONTRA", "ELYSIUM", "SKYNET"],
    followedByUserIds: [],
  },
  {
    id: "tr-nwoshadow",
    name: "nWo_Shadow",
    handle: "nwo_shadow",
    avatarId: "violet-ninja",
    avatarBg: "from-purple-500 to-rose-600",
    avatarInitials: "NS",
    bio: "quiet micro-cap rotations · zero noise.",
    clanId: "clan-nwo",
    verified: true,
    avgHoldLabel: "14d 6h avg. hold",
    tradesCount: 488,
    joinedLabel: "Joined Apr 2026",
    mutuals: 7,
    following: 19,
    followers: 27800,
    pnl24h: 41920.4,
    pnl7d: 88210.0,
    pnl30d: 194500.3,
    pnlAll: 341200.0,
    equityValue: 256410.35,
    totalCash: 62500.0,
    equitySeries: [128000, 134000, 146000, 159000, 171000, 188000, 199000, 218000, 232000, 245000, 256410.35],
    topTrades: [
      { marketId: "am-looksmax-perp", symbol: "LOOKSMAX-PERP", pnlUsd: 132400.0, roiPct: 468.9 },
      { marketId: "am-tarax", symbol: "TARAX", pnlUsd: 71200.5, roiPct: 219.4 },
      { marketId: "am-dione", symbol: "DIONE", pnlUsd: 49800.2, roiPct: 152.0 },
      { marketId: "am-krak-perp", symbol: "KRAK-PERP", pnlUsd: 38400.1, roiPct: 112.5 },
      { marketId: "am-neox", symbol: "NEOX", pnlUsd: 26100.8, roiPct: 79.3 },
    ],
    heldSymbols: ["LOOKSMAX-PERP", "TARAX", "DIONE", "KRAK-PERP"],
    followedByUserIds: [],
  },
  {
    id: "tr-kinetiqalpha",
    name: "kinetiq_alpha",
    handle: "kinetiq_alpha",
    avatarId: "indigo-wizard",
    avatarBg: "from-indigo-500 to-purple-800",
    avatarInitials: "KA",
    bio: "tracking precompile orderbooks & Hyper perp spreads.",
    clanId: "clan-unipcs",
    verified: true,
    avgHoldLabel: "12d 1h avg. hold",
    tradesCount: 341,
    joinedLabel: "Joined May 2026",
    mutuals: 6,
    following: 15,
    followers: 21400,
    pnl24h: 39820.15,
    pnl7d: 81400.0,
    pnl30d: 174900.0,
    pnlAll: 312400.0,
    equityValue: 234900.8,
    totalCash: 54200.0,
    equitySeries: [118000, 126000, 139000, 148000, 162000, 178000, 194000, 209000, 221000, 234900.8],
    topTrades: [
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 128400.0, roiPct: 342.1 },
      { marketId: "am-montra-perp", symbol: "MONTRA-PERP", pnlUsd: 71900.4, roiPct: 184.2 },
      { marketId: "am-tao", symbol: "TAO", pnlUsd: 49200.0, roiPct: 119.5 },
      { marketId: "am-cortex9", symbol: "CORTEX9", pnlUsd: 34100.2, roiPct: 91.4 },
      { marketId: "am-virtual", symbol: "VIRTUAL", pnlUsd: 21800.0, roiPct: 64.2 },
    ],
    heldSymbols: ["KINETIQ", "MONTRA-PERP", "TAO", "CORTEX9"],
    followedByUserIds: [],
  },
  {
    id: "tr-patiencewhale",
    name: "PatienceWhale",
    handle: "patience_whale",
    avatarId: "sunset-monk",
    avatarBg: "from-pink-500 to-rose-700",
    avatarInitials: "PW",
    bio: "swinging unseen AI + BTC rune gems.",
    clanId: "clan-patience",
    verified: false,
    avgHoldLabel: "31d 12h avg. hold",
    tradesCount: 245,
    joinedLabel: "Joined May 2026",
    mutuals: 5,
    following: 14,
    followers: 19400,
    pnl24h: 36410.15,
    pnl7d: 74900.2,
    pnl30d: 168200.0,
    pnlAll: 298400.5,
    equityValue: 218940.75,
    totalCash: 51200.0,
    equitySeries: [110000, 118000, 126000, 138000, 149000, 161000, 174000, 189000, 201000, 218940.75],
    topTrades: [
      { marketId: "am-pups", symbol: "PUPS", pnlUsd: 119200.0, roiPct: 412.6 },
      { marketId: "am-agenc", symbol: "AGENC", pnlUsd: 68400.0, roiPct: 238.1 },
      { marketId: "am-two", symbol: "TWO", pnlUsd: 45200.3, roiPct: 149.8 },
      { marketId: "am-brok", symbol: "BROK", pnlUsd: 33900.0, roiPct: 108.4 },
      { marketId: "am-virtual", symbol: "VIRTUAL", pnlUsd: 24100.2, roiPct: 69.5 },
    ],
    heldSymbols: ["PUPS", "AGENC", "TWO", "BROK"],
    followedByUserIds: [],
  },
  {
    id: "tr-montrawhale",
    name: "montra_whale",
    handle: "montra_whale",
    avatarId: "solar-lion",
    avatarBg: "from-orange-500 to-amber-700",
    avatarInitials: "MW",
    bio: "spot MONTRA + BTC-PERP hedging.",
    clanId: "clan-patience",
    verified: true,
    avgHoldLabel: "16d 5h avg. hold",
    tradesCount: 289,
    joinedLabel: "Joined Jun 2026",
    mutuals: 4,
    following: 12,
    followers: 16200,
    pnl24h: 34210.4,
    pnl7d: 69800.0,
    pnl30d: 152400.0,
    pnlAll: 268900.0,
    equityValue: 198420.1,
    totalCash: 46800.0,
    equitySeries: [104000, 112000, 121000, 134000, 146000, 158000, 171000, 184000, 198420.1],
    topTrades: [
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 114200.0, roiPct: 284.5 },
      { marketId: "am-btc-perp", symbol: "BTC-PERP", pnlUsd: 64100.0, roiPct: 142.0 },
      { marketId: "am-sol", symbol: "SOL", pnlUsd: 42800.0, roiPct: 96.4 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 28900.0, roiPct: 78.2 },
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 19400.0, roiPct: 54.1 },
    ],
    heldSymbols: ["MONTRA", "BTC-PERP", "SOL", "ELYSIUM"],
    followedByUserIds: [],
  },
  {
    id: "tr-anontrenches",
    name: "anon_trenches",
    handle: "anon_trenches",
    avatarId: "mint-ghost",
    avatarBg: "from-teal-500 to-emerald-800",
    avatarInitials: "AT",
    bio: "micro-float snipes across Base & Solana.",
    clanId: "clan-dabal",
    verified: false,
    avgHoldLabel: "2d 22h avg. hold",
    tradesCount: 620,
    joinedLabel: "Joined Jun 2026",
    mutuals: 3,
    following: 33,
    followers: 14100,
    pnl24h: 29410.0,
    pnl7d: 58900.0,
    pnl30d: 129400.0,
    pnlAll: 224800.0,
    equityValue: 172400.5,
    totalCash: 39100.0,
    equitySeries: [92000, 99000, 108000, 118000, 129000, 141000, 156000, 172400.5],
    topTrades: [
      { marketId: "am-weights", symbol: "WEIGHTS", pnlUsd: 98400.0, roiPct: 614.2 },
      { marketId: "am-kobo", symbol: "KOBO", pnlUsd: 54200.0, roiPct: 248.0 },
      { marketId: "am-snib", symbol: "SNIB", pnlUsd: 38900.0, roiPct: 164.5 },
      { marketId: "am-zynk", symbol: "ZYNK", pnlUsd: 24100.0, roiPct: 92.4 },
      { marketId: "am-glorp", symbol: "GLORP", pnlUsd: 18400.0, roiPct: 71.2 },
    ],
    heldSymbols: ["WEIGHTS", "KOBO", "SNIB", "ZYNK"],
    followedByUserIds: [],
  },
  {
    id: "tr-alexvega",
    name: "AlexVega",
    handle: "alex_vega",
    avatarId: "face-alex",
    avatarBg: "from-sky-500 to-indigo-700",
    avatarInitials: "AV",
    bio: "spot + perp momentum entries across SOL & Base micro-caps.",
    clanId: "clan-dabal",
    verified: true,
    avgHoldLabel: "7d 12h avg. hold",
    tradesCount: 412,
    joinedLabel: "Joined Apr 2026",
    mutuals: 8,
    following: 24,
    followers: 46800,
    pnl24h: 57420.15,
    pnl7d: 121400.0,
    pnl30d: 264200.4,
    pnlAll: 488900.0,
    equityValue: 374120.4,
    totalCash: 92400.0,
    equitySeries: [182000, 198000, 214000, 229000, 248000, 268000, 294000, 321000, 349000, 374120.4],
    topTrades: [
      { marketId: "am-montra", symbol: "MONTRA", pnlUsd: 194200.0, roiPct: 412.4 },
      { marketId: "am-hype", symbol: "HYPE", pnlUsd: 88400.2, roiPct: 214.0 },
      { marketId: "am-glorp", symbol: "GLORP", pnlUsd: 52100.0, roiPct: 162.8 },
    ],
    heldSymbols: ["MONTRA", "HYPE", "GLORP", "SOL"],
    followedByUserIds: [],
  },
  {
    id: "tr-mayachen",
    name: "MayaChen_FX",
    handle: "mayachen_fx",
    avatarId: "face-maya",
    avatarBg: "from-emerald-500 to-teal-700",
    avatarInitials: "MC",
    bio: "early AI infra + Solana liquidity snipes.",
    clanId: "clan-unipcs",
    verified: true,
    avgHoldLabel: "5d 18h avg. hold",
    tradesCount: 389,
    joinedLabel: "Joined May 2026",
    mutuals: 6,
    following: 19,
    followers: 39200,
    pnl24h: 46820.9,
    pnl7d: 94100.0,
    pnl30d: 204800.0,
    pnlAll: 379400.0,
    equityValue: 288400.25,
    totalCash: 68400.0,
    equitySeries: [141000, 154000, 168000, 182000, 198000, 219000, 238000, 259000, 274000, 288400.25],
    topTrades: [
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 148900.0, roiPct: 364.2 },
      { marketId: "am-virtual", symbol: "VIRTUAL", pnlUsd: 78200.0, roiPct: 194.5 },
      { marketId: "am-skynet", symbol: "SKYNET", pnlUsd: 49200.0, roiPct: 141.0 },
    ],
    heldSymbols: ["KINETIQ", "VIRTUAL", "SKYNET", "TAO"],
    followedByUserIds: [],
  },
  {
    id: "tr-marcusreed",
    name: "MarcusReed",
    handle: "marcus_reed",
    avatarId: "face-marcus",
    avatarBg: "from-amber-500 to-orange-700",
    avatarInitials: "MR",
    bio: "hedged perpetuals & asymmetric micro-cap breakouts.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "4d 11h avg. hold",
    tradesCount: 518,
    joinedLabel: "Joined Mar 2026",
    mutuals: 11,
    following: 28,
    followers: 51400,
    pnl24h: 51240.3,
    pnl7d: 106800.4,
    pnl30d: 224100.0,
    pnlAll: 412000.0,
    equityValue: 318200.8,
    totalCash: 74500.0,
    equitySeries: [152000, 166000, 181000, 196000, 214000, 234000, 256000, 278000, 298000, 318200.8],
    topTrades: [
      { marketId: "am-btc-perp", symbol: "BTC-PERP", pnlUsd: 172400.0, roiPct: 248.0 },
      { marketId: "am-montra-perp", symbol: "MONTRA-PERP", pnlUsd: 92400.0, roiPct: 312.5 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 54800.0, roiPct: 138.4 },
    ],
    heldSymbols: ["BTC-PERP", "MONTRA-PERP", "ELYSIUM", "SOL-PERP"],
    followedByUserIds: [],
  },
  {
    id: "tr-sofiarossi",
    name: "SofiaRossi",
    handle: "sofia_rossi",
    avatarId: "face-sofia",
    avatarBg: "from-rose-500 to-pink-700",
    avatarInitials: "SR",
    bio: "tracking Base & ETH meme inflows with tight stops.",
    clanId: "clan-titus",
    verified: true,
    avgHoldLabel: "9d 4h avg. hold",
    tradesCount: 294,
    joinedLabel: "Joined May 2026",
    mutuals: 7,
    following: 16,
    followers: 28900,
    pnl24h: 38120.4,
    pnl7d: 79400.0,
    pnl30d: 171200.0,
    pnlAll: 304800.0,
    equityValue: 228900.1,
    totalCash: 53100.0,
    equitySeries: [112000, 124000, 136000, 149000, 162000, 178000, 194000, 208000, 219000, 228900.1],
    topTrades: [
      { marketId: "am-zynk", symbol: "ZYNK", pnlUsd: 118400.0, roiPct: 382.0 },
      { marketId: "am-chomp", symbol: "CHOMP", pnlUsd: 68900.0, roiPct: 194.0 },
      { marketId: "am-mogu", symbol: "MOGU", pnlUsd: 41200.0, roiPct: 118.4 },
    ],
    heldSymbols: ["ZYNK", "CHOMP", "MOGU", "PEPE"],
    followedByUserIds: [],
  },
  {
    id: "tr-liamthorne",
    name: "LiamThorne",
    handle: "liam_thorne",
    avatarId: "face-liam",
    avatarBg: "from-cyan-500 to-blue-700",
    avatarInitials: "LT",
    bio: "orderflow scalps on newly launched perpetual pairs.",
    clanId: "clan-nwo",
    verified: true,
    avgHoldLabel: "3d 9h avg. hold",
    tradesCount: 446,
    joinedLabel: "Joined May 2026",
    mutuals: 5,
    following: 21,
    followers: 24700,
    pnl24h: 33480.6,
    pnl7d: 68200.0,
    pnl30d: 148900.0,
    pnlAll: 256400.0,
    equityValue: 189400.5,
    totalCash: 44200.0,
    equitySeries: [96000, 104000, 114000, 126000, 138000, 149000, 162000, 174000, 182000, 189400.5],
    topTrades: [
      { marketId: "am-skynet-perp", symbol: "SKYNET-PERP", pnlUsd: 102400.0, roiPct: 294.0 },
      { marketId: "am-krak-perp", symbol: "KRAK-PERP", pnlUsd: 59400.0, roiPct: 168.0 },
      { marketId: "am-nvda-perp", symbol: "NVDA-PERP", pnlUsd: 38200.0, roiPct: 92.5 },
    ],
    heldSymbols: ["SKYNET-PERP", "KRAK-PERP", "NVDA-PERP", "ETH"],
    followedByUserIds: [],
  },
  {
    id: "tr-priyasharma",
    name: "PriyaSharma",
    handle: "priya_sharma",
    avatarId: "face-priya",
    avatarBg: "from-violet-500 to-purple-800",
    avatarInitials: "PS",
    bio: "quant rotations into sub-$5M AI & ZK compute gems.",
    clanId: "clan-patience",
    verified: true,
    avgHoldLabel: "15d 4h avg. hold",
    tradesCount: 318,
    joinedLabel: "Joined Apr 2026",
    mutuals: 8,
    following: 17,
    followers: 31900,
    pnl24h: 35890.2,
    pnl7d: 72400.0,
    pnl30d: 159800.0,
    pnlAll: 281200.0,
    equityValue: 204600.4,
    totalCash: 48900.0,
    equitySeries: [102000, 112000, 123000, 134000, 148000, 161000, 174000, 186000, 195000, 204600.4],
    topTrades: [
      { marketId: "am-neura", symbol: "NEURA", pnlUsd: 112800.0, roiPct: 334.0 },
      { marketId: "am-synai", symbol: "SYNAI", pnlUsd: 64100.0, roiPct: 184.0 },
      { marketId: "am-cortex9", symbol: "CORTEX9", pnlUsd: 42900.0, roiPct: 128.0 },
    ],
    heldSymbols: ["NEURA", "SYNAI", "CORTEX9", "QBIT"],
    followedByUserIds: [],
  },
  {
    id: "tr-solghost99",
    name: "sol_ghost99",
    handle: "sol_ghost99",
    avatarId: "pixel-frog",
    avatarBg: "from-emerald-600 to-lime-800",
    avatarInitials: "SG",
    bio: "fresh Solana memecoin pools & sniping early liquidity.",
    clanId: "clan-dabal",
    verified: false,
    avgHoldLabel: "1d 14h avg. hold",
    tradesCount: 742,
    joinedLabel: "Joined Jun 2026",
    mutuals: 4,
    following: 26,
    followers: 12400,
    pnl24h: 27840.5,
    pnl7d: 54100.0,
    pnl30d: 119200.0,
    pnlAll: 198400.0,
    equityValue: 154200.0,
    totalCash: 36400.0,
    equitySeries: [82000, 89000, 96000, 108000, 119000, 131000, 142000, 154200.0],
    topTrades: [
      { marketId: "am-punch", symbol: "PUNCH", pnlUsd: 84200.0, roiPct: 412.0 },
      { marketId: "am-wif", symbol: "WIF", pnlUsd: 48900.0, roiPct: 164.0 },
    ],
    heldSymbols: ["PUNCH", "WIF", "GLORP"],
    followedByUserIds: [],
  },
  {
    id: "tr-vaporvault",
    name: "VaporVault",
    handle: "vapor_vault",
    avatarId: "vapor-bust",
    avatarBg: "from-fuchsia-500 to-purple-800",
    avatarInitials: "VV",
    bio: "rotating mid-cap AI winners into fresh ETH micro-caps.",
    clanId: "clan-unipcs",
    verified: true,
    avgHoldLabel: "11d 7h avg. hold",
    tradesCount: 264,
    joinedLabel: "Joined May 2026",
    mutuals: 5,
    following: 14,
    followers: 15800,
    pnl24h: 26120.8,
    pnl7d: 51900.0,
    pnl30d: 114000.0,
    pnlAll: 186400.0,
    equityValue: 146800.2,
    totalCash: 32900.0,
    equitySeries: [79000, 86000, 94000, 104000, 114000, 126000, 136000, 146800.2],
    topTrades: [
      { marketId: "am-etchy", symbol: "ETCHY", pnlUsd: 78400.0, roiPct: 288.0 },
      { marketId: "am-dione", symbol: "DIONE", pnlUsd: 44100.0, roiPct: 142.0 },
    ],
    heldSymbols: ["ETCHY", "DIONE", "ETH"],
    followedByUserIds: [],
  },
  {
    id: "tr-amberowl",
    name: "AmberOwl_X",
    handle: "amber_owl_x",
    avatarId: "amber-owl",
    avatarBg: "from-amber-500 to-yellow-800",
    avatarInitials: "AO",
    bio: "overnight funding arbitrage + perp momentum.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "4d 19h avg. hold",
    tradesCount: 391,
    joinedLabel: "Joined Apr 2026",
    mutuals: 6,
    following: 18,
    followers: 13200,
    pnl24h: 24910.4,
    pnl7d: 49200.0,
    pnl30d: 108400.0,
    pnlAll: 174200.0,
    equityValue: 138400.0,
    totalCash: 31200.0,
    equitySeries: [74000, 81000, 89000, 98000, 108000, 118000, 128000, 138400.0],
    topTrades: [
      { marketId: "am-kinetiq-perp", symbol: "KINETIQ-PERP", pnlUsd: 71200.0, roiPct: 246.0 },
      { marketId: "am-sol-perp", symbol: "SOL-PERP", pnlUsd: 41800.0, roiPct: 129.0 },
    ],
    heldSymbols: ["KINETIQ-PERP", "SOL-PERP", "MONTRA"],
    followedByUserIds: [],
  },
  {
    id: "tr-rubyknight",
    name: "RubyKnight",
    handle: "ruby_knight",
    avatarId: "ruby-knight",
    avatarBg: "from-rose-600 to-red-900",
    avatarInitials: "RK",
    bio: "high-conviction breakout entries on unseen launches.",
    clanId: "clan-titus",
    verified: false,
    avgHoldLabel: "6d 8h avg. hold",
    tradesCount: 288,
    joinedLabel: "Joined Jun 2026",
    mutuals: 3,
    following: 11,
    followers: 10900,
    pnl24h: 22480.1,
    pnl7d: 44800.0,
    pnl30d: 96400.0,
    pnlAll: 158900.0,
    equityValue: 126400.5,
    totalCash: 28500.0,
    equitySeries: [68000, 74000, 82000, 91000, 99000, 108000, 117000, 126400.5],
    topTrades: [
      { marketId: "am-brok", symbol: "BROK", pnlUsd: 64200.0, roiPct: 218.0 },
      { marketId: "am-two", symbol: "TWO", pnlUsd: 38900.0, roiPct: 114.0 },
    ],
    heldSymbols: ["BROK", "TWO", "PUPS"],
    followedByUserIds: [],
  },
  {
    id: "tr-limealien",
    name: "LimeAlien",
    handle: "lime_alien",
    avatarId: "lime-alien",
    avatarBg: "from-lime-500 to-green-800",
    avatarInitials: "LA",
    bio: "hunting tiny float memecoins before social chatter hits.",
    clanId: "clan-nwo",
    verified: true,
    avgHoldLabel: "3d 2h avg. hold",
    tradesCount: 412,
    joinedLabel: "Joined Jun 2026",
    mutuals: 4,
    following: 22,
    followers: 9800,
    pnl24h: 20940.0,
    pnl7d: 41200.0,
    pnl30d: 89400.0,
    pnlAll: 146200.0,
    equityValue: 118900.0,
    totalCash: 26100.0,
    equitySeries: [64000, 70000, 77000, 85000, 94000, 102000, 110000, 118900.0],
    topTrades: [
      { marketId: "am-kobo", symbol: "KOBO", pnlUsd: 58900.0, roiPct: 312.0 },
      { marketId: "am-snib", symbol: "SNIB", pnlUsd: 34200.0, roiPct: 148.0 },
    ],
    heldSymbols: ["KOBO", "SNIB", "GLORP"],
    followedByUserIds: [],
  },
  {
    id: "tr-tealfox",
    name: "TealFox",
    handle: "teal_fox",
    avatarId: "teal-fox",
    avatarBg: "from-teal-500 to-cyan-800",
    avatarInitials: "TF",
    bio: "swinging AI sensor tokens & SOL ecosystem leaders.",
    clanId: "clan-patience",
    verified: false,
    avgHoldLabel: "14d 10h avg. hold",
    tradesCount: 194,
    joinedLabel: "Joined May 2026",
    mutuals: 3,
    following: 9,
    followers: 8600,
    pnl24h: 18740.3,
    pnl7d: 37900.0,
    pnl30d: 82100.0,
    pnlAll: 134800.0,
    equityValue: 109400.0,
    totalCash: 24200.0,
    equitySeries: [59000, 65000, 71000, 78000, 86000, 94000, 102000, 109400.0],
    topTrades: [
      { marketId: "am-natix", symbol: "NATIX", pnlUsd: 52100.0, roiPct: 194.0 },
      { marketId: "am-sol", symbol: "SOL", pnlUsd: 31400.0, roiPct: 98.0 },
    ],
    heldSymbols: ["NATIX", "SOL", "NEURA"],
    followedByUserIds: [],
  },
  {
    id: "tr-bronzebear",
    name: "BronzeBear",
    handle: "bronze_bear",
    avatarId: "bronze-bear",
    avatarBg: "from-orange-600 to-amber-900",
    avatarInitials: "BB",
    bio: "BTC runes + Base meme volatility captures.",
    clanId: "clan-dabal",
    verified: true,
    avgHoldLabel: "8d 16h avg. hold",
    tradesCount: 256,
    joinedLabel: "Joined Jun 2026",
    mutuals: 5,
    following: 15,
    followers: 7900,
    pnl24h: 17120.5,
    pnl7d: 34200.0,
    pnl30d: 74800.0,
    pnlAll: 121900.0,
    equityValue: 98400.0,
    totalCash: 21800.0,
    equitySeries: [54000, 59000, 64000, 71000, 78000, 85000, 92000, 98400.0],
    topTrades: [
      { marketId: "am-pups", symbol: "PUPS", pnlUsd: 48200.0, roiPct: 224.0 },
      { marketId: "am-neox", symbol: "NEOX", pnlUsd: 29400.0, roiPct: 108.0 },
    ],
    heldSymbols: ["PUPS", "NEOX", "BTC"],
    followedByUserIds: [],
  },
  {
    id: "tr-prismhawk",
    name: "PrismHawk",
    handle: "prism_hawk",
    avatarId: "prism-hawk",
    avatarBg: "from-sky-500 to-slate-800",
    avatarInitials: "PH",
    bio: "fast delta-neutral hedges & launchpad bids.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "2d 15h avg. hold",
    tradesCount: 482,
    joinedLabel: "Joined Jun 2026",
    mutuals: 4,
    following: 16,
    followers: 7100,
    pnl24h: 15890.0,
    pnl7d: 31400.0,
    pnl30d: 68900.0,
    pnlAll: 112400.0,
    equityValue: 91200.0,
    totalCash: 20400.0,
    equitySeries: [49000, 54000, 59000, 65000, 72000, 79000, 85000, 91200.0],
    topTrades: [
      { marketId: "am-looksmax-perp", symbol: "LOOKSMAX-PERP", pnlUsd: 44100.0, roiPct: 248.0 },
      { marketId: "am-tarax", symbol: "TARAX", pnlUsd: 26800.0, roiPct: 112.0 },
    ],
    heldSymbols: ["LOOKSMAX-PERP", "TARAX", "HYPE"],
    followedByUserIds: [],
  },
  {
    id: "tr-inksamurai",
    name: "InkSamurai",
    handle: "ink_samurai",
    avatarId: "ink-samurai",
    avatarBg: "from-slate-600 to-zinc-900",
    avatarInitials: "IS",
    bio: "quiet execution on unseen L1 & AI orderbooks.",
    clanId: "clan-nwo",
    verified: false,
    avgHoldLabel: "10d 5h avg. hold",
    tradesCount: 214,
    joinedLabel: "Joined Jun 2026",
    mutuals: 2,
    following: 10,
    followers: 6400,
    pnl24h: 14420.6,
    pnl7d: 28900.0,
    pnl30d: 62400.0,
    pnlAll: 104100.0,
    equityValue: 84600.0,
    totalCash: 18900.0,
    equitySeries: [46000, 50000, 55000, 61000, 67000, 73000, 79000, 84600.0],
    topTrades: [
      { marketId: "am-qbit", symbol: "QBIT", pnlUsd: 39400.0, roiPct: 184.0 },
      { marketId: "am-elysium", symbol: "ELYSIUM", pnlUsd: 24200.0, roiPct: 98.0 },
    ],
    heldSymbols: ["QBIT", "ELYSIUM", "TAO"],
    followedByUserIds: [],
  },
  {
    id: "tr-peachshiba",
    name: "PeachShiba",
    handle: "peach_shiba",
    avatarId: "peach-shiba",
    avatarBg: "from-orange-400 to-rose-700",
    avatarInitials: "PS",
    bio: "meme rotations + community thesis plays.",
    clanId: "clan-titus",
    verified: true,
    avgHoldLabel: "6d 11h avg. hold",
    tradesCount: 309,
    joinedLabel: "Joined Jun 2026",
    mutuals: 3,
    following: 19,
    followers: 5800,
    pnl24h: 13210.4,
    pnl7d: 26400.0,
    pnl30d: 58200.0,
    pnlAll: 96400.0,
    equityValue: 78200.0,
    totalCash: 17400.0,
    equitySeries: [42000, 46000, 51000, 56000, 62000, 67000, 73000, 78200.0],
    topTrades: [
      { marketId: "am-pepe", symbol: "PEPE", pnlUsd: 34800.0, roiPct: 172.0 },
      { marketId: "am-chomp", symbol: "CHOMP", pnlUsd: 22900.0, roiPct: 104.0 },
    ],
    heldSymbols: ["PEPE", "CHOMP", "ZYNK"],
    followedByUserIds: [],
  },
  {
    id: "tr-cyberape",
    name: "CyberApe_01",
    handle: "cyber_ape_01",
    avatarId: "cyber-ape",
    avatarBg: "from-emerald-500 to-slate-800",
    avatarInitials: "CA",
    bio: "Base AI agent pools & fresh SOL trench snipes.",
    clanId: "clan-unipcs",
    verified: false,
    avgHoldLabel: "4d 3h avg. hold",
    tradesCount: 278,
    joinedLabel: "Joined Jun 2026",
    mutuals: 2,
    following: 14,
    followers: 4900,
    pnl24h: 11840.2,
    pnl7d: 23800.0,
    pnl30d: 51900.0,
    pnlAll: 86200.0,
    equityValue: 71400.0,
    totalCash: 15800.0,
    equitySeries: [39000, 43000, 47000, 52000, 57000, 62000, 67000, 71400.0],
    topTrades: [
      { marketId: "am-agenc", symbol: "AGENC", pnlUsd: 31200.0, roiPct: 164.0 },
      { marketId: "am-weights", symbol: "WEIGHTS", pnlUsd: 21400.0, roiPct: 112.0 },
    ],
    heldSymbols: ["AGENC", "WEIGHTS", "MOGU"],
    followedByUserIds: [],
  },
  {
    id: "tr-halotrader",
    name: "HaloTrader",
    handle: "halo_trader",
    avatarId: "halo-trader",
    avatarBg: "from-yellow-500 to-slate-800",
    avatarInitials: "HT",
    bio: "disciplined risk sizing on majors & ETH micro-caps.",
    clanId: "clan-patience",
    verified: true,
    avgHoldLabel: "19d 6h avg. hold",
    tradesCount: 162,
    joinedLabel: "Joined May 2026",
    mutuals: 3,
    following: 8,
    followers: 4300,
    pnl24h: 10490.8,
    pnl7d: 21200.0,
    pnl30d: 46800.0,
    pnlAll: 78400.0,
    equityValue: 64900.0,
    totalCash: 14600.0,
    equitySeries: [36000, 39000, 43000, 47000, 52000, 56000, 61000, 64900.0],
    topTrades: [
      { marketId: "am-eth", symbol: "ETH", pnlUsd: 28400.0, roiPct: 92.0 },
      { marketId: "am-kinetiq", symbol: "KINETIQ", pnlUsd: 19200.0, roiPct: 124.0 },
    ],
    heldSymbols: ["ETH", "KINETIQ", "BTC"],
    followedByUserIds: [],
  },
  {
    id: "tr-emeralddragon",
    name: "EmeraldDragon",
    handle: "emerald_dragon",
    avatarId: "emerald-dragon",
    avatarBg: "from-emerald-600 to-teal-900",
    avatarInitials: "ED",
    bio: "spot + perp accumulation on HyperLiquid pairs.",
    clanId: "clan-dabal",
    verified: true,
    avgHoldLabel: "7d 4h avg. hold",
    tradesCount: 238,
    joinedLabel: "Joined Jun 2026",
    mutuals: 2,
    following: 12,
    followers: 3800,
    pnl24h: 9640.5,
    pnl7d: 19400.0,
    pnl30d: 42100.0,
    pnlAll: 71200.0,
    equityValue: 58400.0,
    totalCash: 13200.0,
    equitySeries: [32000, 35000, 39000, 43000, 47000, 51000, 55000, 58400.0],
    topTrades: [
      { marketId: "am-hype", symbol: "HYPE", pnlUsd: 25800.0, roiPct: 148.0 },
      { marketId: "am-montra-perp", symbol: "MONTRA-PERP", pnlUsd: 17400.0, roiPct: 112.0 },
    ],
    heldSymbols: ["HYPE", "MONTRA-PERP", "SKYN"],
    followedByUserIds: [],
  },
  {
    id: "tr-plumastro",
    name: "PlumAstronaut",
    handle: "plum_astro",
    avatarId: "plum-astronaut",
    avatarBg: "from-fuchsia-600 to-indigo-900",
    avatarInitials: "PA",
    bio: "high-velocity meme & AI launch rotation desk.",
    clanId: "clan-unipcs",
    verified: false,
    avgHoldLabel: "3d 17h avg. hold",
    tradesCount: 184,
    joinedLabel: "Joined Jun 2026",
    mutuals: 1,
    following: 11,
    followers: 2950,
    pnl24h: 8420.1,
    pnl7d: 17100.0,
    pnl30d: 37400.0,
    pnlAll: 62800.0,
    equityValue: 51900.0,
    totalCash: 11800.0,
    equitySeries: [29000, 32000, 35000, 38000, 42000, 45000, 48000, 51900.0],
    topTrades: [
      { marketId: "am-glorp", symbol: "GLORP", pnlUsd: 21400.0, roiPct: 196.0 },
      { marketId: "am-cortex9", symbol: "CORTEX9", pnlUsd: 14800.0, roiPct: 118.0 },
    ],
    heldSymbols: ["GLORP", "CORTEX9", "ZYNK"],
    followedByUserIds: [],
  },
  {
    id: "tr-cyansentinel",
    name: "CyanSentinel",
    handle: "cyan_sentinel",
    avatarId: "cyan-sentinel",
    avatarBg: "from-cyan-600 to-slate-900",
    avatarInitials: "CS",
    bio: "tracking early whale entries across unseen memecoins.",
    clanId: "clan-hft",
    verified: true,
    avgHoldLabel: "5d 1h avg. hold",
    tradesCount: 205,
    joinedLabel: "Joined Jun 2026",
    mutuals: 2,
    following: 9,
    followers: 2400,
    pnl24h: 7680.4,
    pnl7d: 15400.0,
    pnl30d: 33900.0,
    pnlAll: 56400.0,
    equityValue: 46800.0,
    totalCash: 10900.0,
    equitySeries: [26000, 29000, 32000, 35000, 38000, 41000, 44000, 46800.0],
    topTrades: [
      { marketId: "am-looksmax", symbol: "LOOKSMAX", pnlUsd: 19800.0, roiPct: 184.0 },
      { marketId: "am-punch", symbol: "PUNCH", pnlUsd: 13200.0, roiPct: 98.0 },
    ],
    heldSymbols: ["LOOKSMAX", "PUNCH", "MONTRA"],
    followedByUserIds: [],
  },
];

const seedMarketSwaps: AnotherMarketSwap[] = [
  { id: "sw1", userId: "tr-edwardyyy", handle: "Edwardyyy", marketId: "am-montra", symbol: "MONTRA", side: "buy", amountUsd: 2898.55, price: 0.00939, units: 267200, createdAt: new Date(Date.now() - 2 * 3_600_000 - 18 * 60_000).toISOString() },
  { id: "sw2", userId: "tr-edwardyyy", handle: "Edwardyyy", marketId: "am-montra", symbol: "MONTRA", side: "buy", amountUsd: 2498.75, price: 0.00923, units: 234300, createdAt: new Date(Date.now() - 4 * 3_600_000 - 40 * 60_000).toISOString() },
  { id: "sw3", userId: "tr-edwardyyy", handle: "Edwardyyy", marketId: "am-montra", symbol: "MONTRA", side: "buy", amountUsd: 9995.0, price: 0.00915, units: 945600, createdAt: new Date(Date.now() - 7 * 3_600_000 - 12 * 60_000).toISOString() },
  { id: "sw4", userId: "tr-inyourwalls", handle: "inyourwalls", marketId: "am-looksmax", symbol: "LOOKSMAX", side: "buy", amountUsd: 14500, price: 0.000324, units: 44753086, createdAt: new Date(Date.now() - 9 * 3_600_000 - 50 * 60_000).toISOString() },
  { id: "sw5", userId: "tr-ethermonk", handle: "ether_monk", marketId: "am-weights", symbol: "WEIGHTS", side: "buy", amountUsd: 8200, price: 0.000391, units: 20971867, createdAt: new Date(Date.now() - 12 * 3_600_000 - 25 * 60_000).toISOString() },
  { id: "sw6", userId: "tr-ogle", handle: "ogle", marketId: "am-skynet", symbol: "SKYNET", side: "buy", amountUsd: 11400, price: 0.000372, units: 30645161, createdAt: new Date(Date.now() - 15 * 3_600_000 - 10 * 60_000).toISOString() },
  { id: "sw7", userId: "tr-duecyan", handle: "DueCyanAsp", marketId: "am-glorp", symbol: "GLORP", side: "buy", amountUsd: 5400, price: 0.000128, units: 42187500, createdAt: new Date(Date.now() - 18 * 3_600_000 - 45 * 60_000).toISOString() },
  { id: "sw8", userId: "tr-kevnmarker", handle: "kevnmarker", marketId: "am-btc-perp", symbol: "BTC-PERP", side: "buy", amountUsd: 32000, price: 46410.0, units: 0.6895, createdAt: new Date(Date.now() - 22 * 3_600_000).toISOString() },
];

const seedMarketTheses: AnotherMarketThesis[] = [
  { id: "th0", userId: "tr-inyourwalls", handle: "inyourwalls", marketId: "am-montra", symbol: "MONTRA", stance: "bullish", body: "All signs point to the House Of All Launches led by revenue gen & sticky early holders.", likes: 55, createdAt: new Date(Date.now() - 450_000).toISOString() },
  { id: "th-montra-2", userId: "tr-trxnd", handle: "trxnd", marketId: "am-montra", symbol: "MONTRA", stance: "bullish", body: "Kinetiq Q4 investor call at 10 AM EST. Numbers under surface keep going up. Not selling anything.", likes: 8, createdAt: new Date(Date.now() - 620_000).toISOString() },
  { id: "th-montra-3", userId: "tr-thedazzlenov", handle: "TheDazzleNov", marketId: "am-montra", symbol: "MONTRA", stance: "bullish", body: "Hype cycle. Elysium & Montra orderbook depth expanding while sellers exhaust.", likes: 22, createdAt: new Date(Date.now() - 780_000).toISOString() },
  { id: "th1", userId: "seed-1", handle: "inyourwalls", marketId: "am-looksmax", symbol: "LOOKSMAX", stance: "bullish", body: "Micro-cap liquidity held the $290K floor while fresh trench wallets rotated back in — accumulating dips quietly.", likes: 64, createdAt: new Date(Date.now() - 900_000).toISOString() },
  { id: "th2", userId: "seed-2", handle: "ether_monk", marketId: "am-weights", symbol: "WEIGHTS", stance: "bullish", body: "Early discovery AI weights token still sub-$500K MC with aggressive buy/sell imbalance.", likes: 48, createdAt: new Date(Date.now() - 2_100_000).toISOString() },
  { id: "th3", userId: "seed-3", handle: "ogle", marketId: "am-btc", symbol: "BTC", stance: "bullish", body: "FastX desk absorbed the $46.3K sweep cleanly. Watching spot orderflow flip positive into NY close.", likes: 142, createdAt: new Date(Date.now() - 3_600_000).toISOString() },
  { id: "th4", userId: "seed-4", handle: "DueCyanAsp", marketId: "am-skynet", symbol: "SKYNET", stance: "bullish", body: "Unseen AI mesh coin picking up steady clan bids before any broader listings.", likes: 31, createdAt: new Date(Date.now() - 5_400_000).toISOString() },
];

const finiteOr = (v: unknown, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

function sanitizeMarketServices(raw: unknown): MarketServiceItem[] {
  if (!Array.isArray(raw)) return seedMarketServices;
  const cleaned = raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .map((m, idx): MarketServiceItem => {
      const symbol = String(m.symbol ?? `MKT${idx + 1}`).trim().toUpperCase() || `MKT${idx + 1}`;
      const kind: "token" | "perp" = m.kind === "perp" ? "perp" : "token";
      const validChains = new Set(["SOL", "ETH", "BASE", "HYPER", "BTC"]);
      const chain = (validChains.has(String(m.chain)) ? String(m.chain) : kind === "perp" ? "HYPER" : "ETH") as MarketServiceItem["chain"];
      const validCats = new Set(["Trending", "Memes", "Majors", "AI", "Perps"]);
      const category = (validCats.has(String(m.category)) ? String(m.category) : kind === "perp" ? "Perps" : "Trending") as MarketServiceCategory;
      return {
        id: String(m.id ?? `am-${symbol.toLowerCase()}-${idx}`),
        symbol,
        name: String(m.name ?? symbol),
        pair: String(m.pair ?? (kind === "perp" ? symbol : `${symbol}/USDC`)),
        chain,
        kind,
        category,
        price: Math.max(1e-8, finiteOr(m.price, 1)),
        pct5m: finiteOr(m.pct5m, 0),
        pct1h: finiteOr(m.pct1h, 0),
        pct6h: finiteOr(m.pct6h, 0),
        pct24h: finiteOr(m.pct24h, 0),
        mcap: Math.max(0, finiteOr(m.mcap, 10_000_000)),
        liquidity: Math.max(0, finiteOr(m.liquidity, 1_000_000)),
        vol24h: Math.max(0, finiteOr(m.vol24h, 2_500_000)),
        holders: Math.max(0, Math.round(finiteOr(m.holders, 15_000))),
        buys24h: Math.max(0, Math.round(finiteOr(m.buys24h, 4_200))),
        sells24h: Math.max(0, Math.round(finiteOr(m.sells24h, 3_100))),
        traders24h: Math.max(0, Math.round(finiteOr(m.traders24h, 2_400))),
        contractAddress: String(m.contractAddress ?? `0x${symbol.toLowerCase().slice(0, 4)}...viet`),
        description: String(m.description ?? `Curated ${category} liquidity market on VIET AI Mirror Market.`),
        dailyYieldPct: finiteOr(m.dailyYieldPct, 1.5),
        maxLeverage: kind === "perp" ? Math.max(1, finiteOr(m.maxLeverage, 25)) : m.maxLeverage ? Math.max(1, finiteOr(m.maxLeverage, 1)) : undefined,
        active: m.active !== false,
      };
    });
  return cleaned.length > 0 ? cleaned : seedMarketServices;
}

function sanitizeMarketPositions(raw: unknown): AnotherMarketPosition[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is Record<string, unknown> => !!p && typeof p === "object" && typeof p.id === "string" && typeof p.userId === "string")
    .map((p) => ({
      id: String(p.id),
      userId: String(p.userId),
      marketId: String(p.marketId ?? ""),
      symbol: String(p.symbol ?? "BTC"),
      kind: p.kind === "perp" ? "perp" : "token",
      side: p.side === "sell" ? "sell" : "buy",
      amountUsd: Math.max(0, finiteOr(p.amountUsd, 0)),
      entryPrice: Math.max(1e-8, finiteOr(p.entryPrice, 1)),
      units: Math.max(0, finiteOr(p.units, 0)),
      leverage: Math.max(1, finiteOr(p.leverage, 1)),
      currentValue: Math.max(0, finiteOr(p.currentValue, finiteOr(p.amountUsd, 0))),
      active: p.active !== false,
      paused: Boolean(p.paused),
      createdAt: typeof p.createdAt === "string" && p.createdAt ? p.createdAt : new Date().toISOString(),
      ...(typeof p.closedAt === "string" ? { closedAt: p.closedAt } : {}),
    }));
}

function sanitizeMarketSwaps(raw: unknown): AnotherMarketSwap[] {
  if (!Array.isArray(raw)) return seedMarketSwaps;
  const cleaned = raw
    .filter((sw): sw is Record<string, unknown> => !!sw && typeof sw === "object" && typeof sw.id === "string")
    .map((sw) => ({
      id: String(sw.id),
      userId: String(sw.userId ?? "seed"),
      handle: String(sw.handle ?? "trader"),
      marketId: String(sw.marketId ?? "am-btc"),
      symbol: String(sw.symbol ?? "BTC"),
      side: (sw.side === "sell" ? "sell" : "buy") as "buy" | "sell",
      amountUsd: Math.max(0, finiteOr(sw.amountUsd, 0)),
      price: Math.max(1e-8, finiteOr(sw.price, 1)),
      units: Math.max(0, finiteOr(sw.units, 0)),
      createdAt: typeof sw.createdAt === "string" && sw.createdAt ? sw.createdAt : new Date().toISOString(),
    }));
  return cleaned.length > 0 ? cleaned : seedMarketSwaps;
}

function sanitizeMarketTheses(raw: unknown): AnotherMarketThesis[] {
  if (!Array.isArray(raw)) return seedMarketTheses;
  const cleaned = raw
    .filter((th): th is Record<string, unknown> => !!th && typeof th === "object" && typeof th.id === "string")
    .map((th) => ({
      id: String(th.id),
      userId: String(th.userId ?? "seed"),
      handle: String(th.handle ?? "trader"),
      marketId: String(th.marketId ?? "am-btc"),
      symbol: String(th.symbol ?? "BTC"),
      stance: (th.stance === "bearish" ? "bearish" : "bullish") as "bullish" | "bearish",
      body: String(th.body ?? ""),
      likes: Math.max(0, Math.round(finiteOr(th.likes, 0))),
      createdAt: typeof th.createdAt === "string" && th.createdAt ? th.createdAt : new Date().toISOString(),
    }));
  return cleaned.length > 0 ? cleaned : seedMarketTheses;
}

function sanitizeMarketClans(raw: unknown): MarketClan[] {
  if (!Array.isArray(raw)) return seedMarketClans;
  const cleaned = raw
    .filter((c): c is Record<string, unknown> => !!c && typeof c === "object" && typeof c.id === "string")
    .map((c, idx) => ({
      id: String(c.id),
      name: String(c.name ?? `Clan ${idx + 1}`),
      badge: String(c.badge ?? String(idx + 1)),
      members: Math.max(1, Math.round(finiteOr(c.members, 5))),
      pnlUsd: finiteOr(c.pnlUsd, 25000),
      accent: String(c.accent ?? "#10b981"),
      rank: Math.max(1, Math.round(finiteOr(c.rank, idx + 1))),
    }));
  return cleaned.length > 0 ? cleaned : seedMarketClans;
}

function sanitizeMarketTraders(raw: unknown): MarketLeaderboardTrader[] {
  if (!Array.isArray(raw)) return seedMarketTraders;
  const usedAvatars = new Set<string>();
  const cleaned = raw
    .filter((t): t is Record<string, unknown> => !!t && typeof t === "object" && typeof t.id === "string")
    .map((t, idx) => {
      const name = String(t.name ?? t.handle ?? `trader_${idx + 1}`);
      const rawAvatar = typeof t.avatarId === "string" && t.avatarId.trim() ? t.avatarId.trim() : "";
      const seedMatch = seedMarketTraders.find((s) => s.id === t.id)?.avatarId;
      let chosenAvatar = rawAvatar || seedMatch || "";
      if (!chosenAvatar || usedAvatars.has(chosenAvatar)) {
        chosenAvatar = pickUniqueAvatarId(usedAvatars, idx);
      }
      usedAvatars.add(chosenAvatar);
      const series = Array.isArray(t.equitySeries)
        ? t.equitySeries.map((v) => Math.max(100, finiteOr(v, 10000))).slice(-24)
        : [12000, 14500, 16200, 18900, 21400];
      const topTrades = Array.isArray(t.topTrades)
        ? t.topTrades
            .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
            .map((x) => ({
              marketId: String(x.marketId ?? "am-montra"),
              symbol: String(x.symbol ?? "MONTRA"),
              pnlUsd: finiteOr(x.pnlUsd, 1500),
              roiPct: finiteOr(x.roiPct, 45),
            }))
        : [{ marketId: "am-montra", symbol: "MONTRA", pnlUsd: 12400, roiPct: 128.4 }];
      return {
        id: String(t.id),
        name,
        handle: String(t.handle ?? name.toLowerCase()),
        avatarId: chosenAvatar,
        avatarBg: String(t.avatarBg ?? "from-emerald-500 to-teal-700"),
        avatarInitials: String(t.avatarInitials ?? name.slice(0, 2).toUpperCase()),
        bio: String(t.bio ?? "trading unseen micro-caps & live perpetuals."),
        clanId: String(t.clanId ?? "clan-dabal"),
        verified: Boolean(t.verified),
        avgHoldLabel: String(t.avgHoldLabel ?? "4d 6h avg. hold"),
        tradesCount: Math.max(1, Math.round(finiteOr(t.tradesCount, 42))),
        joinedLabel: String(t.joinedLabel ?? "Joined May 2026"),
        mutuals: Math.max(0, Math.round(finiteOr(t.mutuals, 2))),
        following: Math.max(0, Math.round(finiteOr(t.following, 8))),
        followers: Math.max(0, Math.round(finiteOr(t.followers, 1200))),
        pnl24h: finiteOr(t.pnl24h, 4200),
        pnl7d: finiteOr(t.pnl7d, 14800),
        pnl30d: finiteOr(t.pnl30d, 38400),
        pnlAll: finiteOr(t.pnlAll, 64200),
        equityValue: Math.max(100, finiteOr(t.equityValue, 52000)),
        totalCash: Math.max(0, finiteOr(t.totalCash, 12000)),
        equitySeries: series.length >= 2 ? series : [12000, 15000, 18500],
        topTrades,
        heldSymbols: Array.isArray(t.heldSymbols) ? t.heldSymbols.map(String) : ["MONTRA", "LOOKSMAX"],
        followedByUserIds: Array.isArray(t.followedByUserIds) ? t.followedByUserIds.map(String) : [],
      };
    });
  return cleaned.length > 0 ? cleaned : seedMarketTraders;
}

const OBSCURE_PREFIXES = [
  "ZORBO", "BINKY", "KAZU", "WUMBO", "FLARP", "NIBBLE", "TWEAK", "GOBBO",
  "SHLOMP", "DINK", "VEXEL", "KRONK", "PLINK", "BORKO", "SNURF", "ZAPPO",
  "MOCHI", "GRIMBO", "FIZZ", "QUARK", "DOINK", "BLORP", "SKRIMP", "LURK",
];
const TRADER_HANDLES = [
  "0x_mogu", "trench_sniper", "solana_ghost", "blur_whale", "dabal_rookie",
  "micro_alpha", "anon_404", "fomo_goblin", "chad_vault", "quiet_bidding",
  "zk_runner", "meme_quant", "base_wizard", "hype_scalper",
];
const TRADER_GRADIENTS = [
  "from-emerald-500 to-cyan-700",
  "from-amber-500 to-rose-700",
  "from-sky-500 to-violet-700",
  "from-fuchsia-500 to-indigo-700",
  "from-lime-500 to-emerald-700",
];

const posFirst = ["Absolutely", "Genuinely", "Honestly", "Consistently", "Really"];
const posBodies = [
  "the withdrawals hit my wallet in under an hour and the AI bots have been profitable every single week.",
  "the copy trading feature alone paid for my subscription. Support answered me at 2am.",
  "best crypto platform I have used. The mining contracts are transparent and the dashboard is beautiful.",
  "signals are accurate, the charts are fast, and my portfolio is up double digits this quarter.",
  "onboarding took two minutes and I was mining Bitcoin the same day. Very impressed.",
];
const negBodies = [
  "verification took longer than advertised and support was slow to respond to my ticket.",
  "the mining returns were lower than I expected in the first week. Interface is good though.",
  "withdrawal fees should be clearer before you confirm the request.",
  "I lost money copying a trader who changed strategy without notice.",
  "the mobile layout still feels cramped on a small phone screen.",
];
const firstNames = [
  "Marcus","Priya","Kenji","Elena","Tobias","Amara","Lucas","Sofia","Daniel","Yuki","Chidi","Nora","Ibrahim","Clara","Mateo","Hana",
  "Olivia","Noah","Zara","Felix","Ingrid","Rafael","Leila","Dmitri","Aiko","Samuel","Fatima","Henrik","Beatriz","Omar","Grace","Tariq",
  "Anika","Julian","Camille","Kwame","Rosa","Viktor","Mei","Andres","Solveig","Bilal","Naomi","Theo","Aditi","Gustav","Yara","Nikolai",
  "Esther","Pablo","Lina","Hugo","Wanjiru","Marta","Sung-ho","Delphine","Rohan","Astrid","Emeka","Paloma","Jonas","Keiko","Sebastian",
];
const lastNames = [
  "Lindqvist","Sharma","Tanaka","Moreau","Rossi","Kovacs","Bennett","Okafor","Delgado","Vasquez","Novak","Aldridge","Bergman","Chukwu",
  "Fontaine","Grimaldi","Halvorsen","Iqbal","Jansen","Kaur","Larsen","Mbeki","Nakamura","Ortega","Petrov","Quintero","Ramirez","Strand",
  "Thorne","Ubaldi","Varga","Whitfield","Xu","Yilmaz","Zielinski","Almeida","Brennan","Castellanos","Dubois","Eriksen","Falconer",
  "Gonzalez","Hartmann","Ivanova","Jokinen","Karlsson","Lombardi","Marchetti","Nwosu","Olsen","Prasad","Rahman","Salinas","Takahashi",
];

const uniqueName = (used: Set<string>) => {
  for (let i = 0; i < 400; i++) {
    const n = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
    if (!used.has(n.toLowerCase())) { used.add(n.toLowerCase()); return n; }
  }
  let n = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
  let k = 2;
  while (used.has(`${n} ${k}`.toLowerCase())) k++;
  n = `${n} ${k}`;
  used.add(n.toLowerCase());
  return n;
};

const dateInYearRange = (from: number, to: number) => {
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const start = new Date(lo, 0, 1).getTime();
  const endCandidate = new Date(hi, 11, 31, 23, 59).getTime();
  const end = Math.min(endCandidate, Date.now());
  const t = start + Math.random() * Math.max(1, end - start);
  return new Date(t).toISOString();
};

const seedReviewData: Array<[string, number, string, string, "positive" | "negative", string]> = [
  ["Marcus Lindqvist", 5, "Been here since 2023", "Joined during the last bear market and the AI bots carried my portfolio through it. Withdrawals have never failed once.", "positive", "2023-03-14T10:12:00.000Z"],
  ["Priya Sharma", 5, "Mining contracts pay out", "My Bitcoin ASIC contract has run for over a year now. Daily rewards land exactly as advertised.", "positive", "2023-06-02T08:45:00.000Z"],
  ["Kenji Tanaka", 4, "Solid copy trading", "Copied two verified traders in 2023 and finished the year up 41%. The dashboard makes tracking simple.", "positive", "2023-09-21T16:30:00.000Z"],
  ["Elena Moreau", 2, "Verification was slow", "Back in 2023 my KYC took nine days. Everything works well now, but that first impression stung.", "negative", "2023-11-08T12:00:00.000Z"],
  ["Tobias Bergman", 5, "Gold mining is a great addition", "Diversifying into the gold vault contracts smoothed out my monthly returns considerably.", "positive", "2024-01-19T09:20:00.000Z"],
  ["Amara Okafor", 5, "Support that actually answers", "Raised a ticket at midnight and got a real human in eleven minutes. Rare these days.", "positive", "2024-04-27T22:05:00.000Z"],
  ["Lucas Delgado", 4, "Signals worth the fee", "The breakout signal package paid for itself in the first fortnight of 2024.", "positive", "2024-07-11T14:40:00.000Z"],
  ["Sofia Rossi", 2, "Fees could be clearer", "Withdrawal fees were not obvious before confirming. Support refunded the difference, but it should be upfront.", "negative", "2024-10-03T11:15:00.000Z"],
  ["Daniel Kovacs", 5, "Best dashboard in the space", "Charts are fast, the mobile layout finally works, and my bots run without babysitting.", "positive", "2025-02-16T18:25:00.000Z"],
  ["Yuki Nakamura", 5, "Two years, zero issues", "Deposits, withdrawals, mining payouts — all consistent since I opened my account.", "positive", "2025-05-30T07:55:00.000Z"],
  ["Chidi Nwosu", 3, "Good, with room to grow", "Returns are real but I would like deeper analytics on individual bot trades.", "negative", "2025-08-12T13:10:00.000Z"],
  ["Nora Bennett", 5, "Gold miner is my favourite", "Set the equipment tier, check the daily earnings, collect. It is genuinely that simple.", "positive", "2025-12-04T15:35:00.000Z"],
];

const seedAdmin: User = {
  id: adminId,
  fullName: "Admin",
  email: "warav91money@gmail.com",
  password: "",
  role: "admin",
  suspended: false,
  verified: true,
  twoFA: false,
  referralCode: "ADMIN",
  createdAt: now(),
};

const demoId = "demo-seed";
const demoUser: User = {
  id: demoId,
  fullName: "Sheila Kelly",
  email: "demo@vietai.app",
  phone: "+1 555 0142",
  password: "",
  role: "user",
  suspended: false,
  verified: true,
  twoFA: false,
  referralCode: "SHEILA",
  createdAt: now(),
};

const ownerId = "owner-seed";
const ownerUser: User = {
  id: ownerId,
  fullName: "Account Owner",
  email: "notifymail3@gmail.com",
  password: "123456",
  role: "admin",
  suspended: false,
  verified: true,
  twoFA: false,
  referralCode: "VIETOWNER",
  createdAt: now(),
};

export function partializePersistedState(state: AppState) {
  const { currentUserId: _omitUser, impersonatorId: _omitImp, ...rest } = state;
  return rest;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      users: [seedAdmin, ownerUser, demoUser],
      currentUserId: null,
      impersonatorId: null,
      wallets: {
        [demoId]: { balance: 1210850000, totalProfit: 826190000, totalDeposit: 5000, totalWithdrawal: 10100, bonus: 0 },
        [adminId]: { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 },
        [ownerId]: { balance: 10000, totalProfit: 0, totalDeposit: 10000, totalWithdrawal: 0, bonus: 50 },
      },
      transactions: [],
      trades: [],
      bots: [...seedBots, ...extraBots],
      botActivations: [],
      signals: [...seedSignals, ...extraSignals],
      signalSubs: [],
      traders: [...seedTraders, ...extraTraders],
      copyPositions: [],
      miningPlans: [...seedMiningPlans, ...extraMiningPlans],
      miningContracts: [],
      investmentPlans: seedInvestmentPlans,
      investments: [],
      marketServices: seedMarketServices,
      marketPositions: [],
      marketSwaps: seedMarketSwaps,
      marketTheses: seedMarketTheses,
      marketClans: seedMarketClans,
      marketTraders: seedMarketTraders,
      supportMessages: [],
      sentEmails: [],
      settings: {
        transferFeePct: 1.5, transferFeeFlat: 2,
        loanFeePct: 2, loanFeeFlat: 10, loanDailyRatePct: 0.12,
        serviceLimit: 4,
        serviceMinDays: {},
        depositAddresses: [],
        addressCursor: 0,
        paymentMethods: seedPaymentMethods,
        freeDailySpins: 3,
        withdrawalMethods: seedWithdrawalMethods,
        cryptoWalletAddresses: [],
        features: { cryptoWallet: true, spin: true },
        txTypes: [...DEFAULT_TX_TYPES],
        adminNotifications: DEFAULT_ADMIN_NOTIF_SETTINGS,
        contactEmail: "",
        contactPhone: "",
        mirrorMarketName: "Mirror Market",
        mirrorThesisLocked: false,
      },
      addressLocks: {},
      spinPrizes: seedSpinPrizes,

      spinWins: [],
      loans: [],
      cryptoWallets: { [demoId]: { BTC: 0.42, ETH: 3.1, USDT: 1250 } },
      cryptoTxs: [],
      walletConnections: [],
      kyc: {},
      signupCodes: {},
      resetCodes: {},
      reviews: [
        { id: uid(), userId: demoId, name: "Sheila Kelly", rating: 5, title: "Reliable and fast", body: "Withdrawals are instant and the AI bots have been consistently profitable for me.", sentiment: "positive", generated: false, published: true, createdAt: now() },
        ...seedReviewData.map(([name, rating, title, body, sentiment, createdAt]) => ({
          id: uid(), userId: null, name, rating, title, body, sentiment, generated: false, published: true, createdAt,
        })),
      ],
      notifications: [
        { id: uid(), userId: demoId, title: "Welcome to VIET AI", body: "Your trading dashboard is ready.", read: false, createdAt: now() },
      ],

      currentUser: () => {
        const s = get();
        return s.users.find((u) => u.id === s.currentUserId) ?? null;
      },
      hydrateCloud: (payload) => {
        const s = get();
        // Cloud identity is authoritative: discard copied demo accounts and stale admin roles.
        const visibleIds = new Set(payload.users.map(u => u.id));
        const byId = new Map(s.users.filter(u => visibleIds.has(u.id)).map((u) => [u.id, u] as const));
        for (const u of payload.users) {
          const flags = payload.features?.[u.id];
          byId.set(u.id, {
            ...byId.get(u.id),
            ...u,
            password: "",
            ...(flags?.cryptoWallet !== undefined ? { cryptoWalletEnabled: flags.cryptoWallet } : {}),
            ...(flags?.spin !== undefined ? { spinEnabled: flags.spin } : {}),
          });
        }
        const wallets = { ...s.wallets };
        for (const w of payload.wallets) {
          const { userId, ...rest } = w;
          // Persisted balances are authoritative, including deliberate zeroes.
          wallets[userId] = rest;
        }
        const cloudUserIds = new Set(payload.users.map((u) => u.id));
        const kyc = { ...s.kyc };
        if (payload.kyc) {
          for (const id of cloudUserIds) delete kyc[id];
          Object.assign(kyc, payload.kyc);
        }
        const savedClientKeys = new Set(payload.transactions.map(t => t.clientKey).filter(Boolean));
        const keptLocal = s.transactions.filter((t) => !cloudUserIds.has(t.userId) || (!isCloudId(t.id) && !savedClientKeys.has(t.clientKey ?? t.id)));
        const cloudIds = new Set(payload.transactions.map((t) => t.id));
        const merged = [
          ...payload.transactions,
          ...keptLocal.filter((t) => !cloudIds.has(t.id)),
        ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        const cryptoWallets = { ...s.cryptoWallets };
        for (const [uidKey, balances] of Object.entries(payload.cryptoWallets ?? {})) {
          cryptoWallets[uidKey] = balances;
        }
        const cloudCryptoTxs = payload.cryptoTxs ?? [];
        const cloudCryptoTxIds = new Set(cloudCryptoTxs.map((t) => t.id));
        const cloudTxUsers = new Set(cloudCryptoTxs.map((t) => t.userId));
        const mergedCryptoTxs = [
          ...cloudCryptoTxs,
          ...s.cryptoTxs.filter((t) => !cloudCryptoTxIds.has(t.id) && !cloudTxUsers.has(t.userId)),
        ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        const conns = payload.walletConnections;
        // Merge cloud service connections with local ones: cloud rows win identity, local rows keep fresher progress.
        const mergeConns = <T extends { id: string; userId: string }>(local: T[], cloud: T[], key: (x: T) => string, progress: (c: T, l: T) => T): T[] => {
          const cloudKeys = new Set(cloud.map(key));
          const mergedCloud = cloud.map((c) => {
            const l = local.find((x) => x.userId === c.userId && key(x) === key(c));
            return l ? progress(c, l) : c;
          });
          const keptLocal = local.filter((x) => !cloudKeys.has(key(x)) && (payload.isAdmin || x.userId !== payload.userId));
          return [...mergedCloud, ...keptLocal];
        };
        const botActivations = payload.botActivations
          ? mergeConns(s.botActivations, payload.botActivations, (x) => `${x.userId}|${x.botId}|${x.activatedAt}`, (c, l) => ({ ...c, earnings: c.active ? Math.max(c.earnings, l.earnings) : c.earnings, paused: c.paused ?? l.paused }))
          : s.botActivations;
        const copyPositions = payload.copyPositions
          ? mergeConns(s.copyPositions, payload.copyPositions, (x) => `${x.userId}|${x.traderId}|${x.startedAt}`, (c, l) => ({ ...c, currentValue: c.active ? Math.max(c.currentValue, l.currentValue) : c.currentValue, paused: c.paused ?? l.paused }))
          : s.copyPositions;
        const miningContracts = payload.miningContracts
          ? mergeConns(s.miningContracts, payload.miningContracts, (x) => `${x.userId}|${x.planId}|${x.startedAt}`, (c, l) => ({ ...c, mined: c.active ? Math.max(c.mined, l.mined) : c.mined, paused: c.paused ?? l.paused }))
          : s.miningContracts;
        const nextSettings = {
          ...s.settings,
          ...(payload.addressPool ? { depositAddresses: realAddresses(payload.addressPool.depositAddresses), paymentMethods: payload.addressPool.paymentMethods } : {}),
          ...(payload.contactInfo ? { contactEmail: payload.contactInfo.email, contactPhone: payload.contactInfo.phone } : {}),
          ...(payload.adminNotifications ? { adminNotifications: payload.adminNotifications } : {}),
          ...(payload.serviceMinDays ? { serviceMinDays: payload.serviceMinDays } : {}),
          ...(typeof payload.anotherMarketActivity?.mirrorMarketName === "string" && payload.anotherMarketActivity.mirrorMarketName.trim()
            ? { mirrorMarketName: payload.anotherMarketActivity.mirrorMarketName.trim() }
            : {}),
        };
        const keepImpersonated =
          !!s.impersonatorId &&
          s.impersonatorId === payload.userId &&
          !!s.currentUserId &&
          (byId.has(s.currentUserId) || s.users.some((u) => u.id === s.currentUserId));
        if (keepImpersonated && s.currentUserId && !byId.has(s.currentUserId)) {
          const localTarget = s.users.find((u) => u.id === s.currentUserId);
          if (localTarget) byId.set(localTarget.id, localTarget);
        }
        const existingNotifIds = new Set(s.notifications.map((n) => n.id));
        const incomingNotifs = (payload.memberNotifications ?? [])
          .filter((n) => !existingNotifIds.has(n.id))
          .map((n) => ({ ...n, read: false }));
        setSilentImpersonation(keepImpersonated);
        set({
          botActivations,
          copyPositions,
          miningContracts,
          users: Array.from(byId.values()),
          wallets,
          transactions: merged,
          cryptoWallets,
          cryptoTxs: mergedCryptoTxs,
          kyc,
          ...(Array.isArray(payload.anotherMarketCatalog) && payload.anotherMarketCatalog.length > 0
            ? { marketServices: sanitizeMarketServices(payload.anotherMarketCatalog) }
            : {}),
          ...(payload.anotherMarketActivity
            ? {
                marketPositions: Array.isArray(payload.anotherMarketActivity.positions)
                  ? sanitizeMarketPositions(payload.anotherMarketActivity.positions)
                  : sanitizeMarketPositions(s.marketPositions),
                marketSwaps: Array.isArray(payload.anotherMarketActivity.swaps) && payload.anotherMarketActivity.swaps.length > 0
                  ? sanitizeMarketSwaps(payload.anotherMarketActivity.swaps)
                  : sanitizeMarketSwaps(s.marketSwaps),
                marketTheses: Array.isArray(payload.anotherMarketActivity.theses) && payload.anotherMarketActivity.theses.length > 0
                  ? sanitizeMarketTheses(payload.anotherMarketActivity.theses)
                  : sanitizeMarketTheses(s.marketTheses),
              }
            : {}),
          ...(incomingNotifs.length ? { notifications: [...incomingNotifs, ...s.notifications] } : {}),
          ...(conns
            ? { walletConnections: [...conns, ...s.walletConnections.filter((c) => !conns.some((x) => x.id === c.id))] }
            : {}),
          currentUserId: keepImpersonated ? s.currentUserId : payload.userId,
          impersonatorId: keepImpersonated ? s.impersonatorId : null,
          settings: nextSettings,
        });
      },
      ensureWallet: (userId) => {
        const s = get();
        if (!s.wallets[userId]) {
          const w: Wallet = { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
          set({ wallets: { ...s.wallets, [userId]: w } });
          return w;
        }
        return s.wallets[userId];
      },
      register: ({ fullName, email, phone, password, twoFA, referral, code }) => {
        const s = get();
        if (s.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return { ok: false, error: "Email already registered" };
        if (code !== undefined) {
          const expected = s.signupCodes[email.trim().toLowerCase()];
          if (!expected || code.trim() !== expected) return { ok: false, error: "Invalid verification code" };
        }
        const id = uid();
        const u: User = {
          id, fullName, email, phone, password,
          role: "user", suspended: false, verified: false, twoFA: !!twoFA,
          referralCode: refCode(), referredBy: referral ?? null, createdAt: now(),
        };
        set({
          users: [...s.users, u],
          wallets: { ...s.wallets, [id]: { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 50 } },
          currentUserId: id,
          notifications: [...s.notifications, { id: uid(), userId: id, title: "Welcome!", body: "Your account has been created. Enjoy a $50 signup bonus.", read: false, createdAt: now() }],
        });
        return { ok: true };
      },
      login: (email, password) => {
        const s = get();
        const u = s.users.find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
        if (!u) return { ok: false, error: "Invalid credentials" };
        if (u.suspended) return { ok: false, error: "Account suspended" };
        set({ currentUserId: u.id });
        return { ok: true };
      },
      logout: () => {
        setSilentImpersonation(false);
        set({ currentUserId: null, impersonatorId: null });
      },

      adjustBalance: (userId, delta, note, type, source) => {
        const s = get();
        const w = s.wallets[userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const nw = { ...w, balance: w.balance + delta };
        // never surface this as "adjustment" unless the admin explicitly chose it
        const txType = type ?? (delta >= 0 ? "deposit" : "withdrawal");
        if (txType === "profit") nw.totalProfit = w.totalProfit + Math.max(0, delta);
        if (txType === "deposit") nw.totalDeposit = w.totalDeposit + Math.max(0, delta);
        if (txType === "withdrawal") nw.totalWithdrawal = w.totalWithdrawal + Math.abs(Math.min(0, delta));
        const row: Transaction = { id: uid(), userId, type: txType, amount: Math.abs(delta), status: "approved", note, source, createdAt: now() };
        set({ wallets: { ...s.wallets, [userId]: nw }, transactions: [row, ...s.transactions] });
        cloudMirror.adminWrite?.(userId, nw, [row]);
      },


      placeTrade: (asset, side, amount, leverage, expirySec = 60, rule) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const w = s.wallets[uid2]; if (!w || w.balance < amount) return { ok: false, error: "Insufficient balance" };
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amount } },
          trades: [{
            id: uid(), userId: uid2, asset, side, amount, leverage, pnl: 0, status: "open",
            createdAt: now(), expiresAt: new Date(Date.now() + expirySec * 1000).toISOString(),
            ...(rule ? { auto: true, rule } : {}),
          }, ...s.trades],
        });
        return { ok: true };
      },
      closeTrade: (id) => {
        const s = get();
        const t = s.trades.find((x) => x.id === id);
        if (!t || t.status !== "open") return;
        const { win, pnl } = tradeOutcome(t);
        const w = s.wallets[t.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        set({
          wallets: { ...s.wallets, [t.userId]: { ...w, balance: w.balance + t.amount + pnl, totalProfit: w.totalProfit + Math.max(0, pnl) } },
          trades: s.trades.map((x) => x.id === id ? { ...x, pnl, status: win ? "win" : "loss" } : x),
        });
      },
      activateBot: (botId, invest) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("aiBots", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const bot = s.bots.find((b) => b.id === botId); if (!bot) return { ok: false, error: "Bot not found" };
        if (invest < bot.minInvestment) return { ok: false, error: `Min investment $${bot.minInvestment}` };
        const w = s.wallets[uid2]; if (!w || w.balance < invest) return { ok: false, error: "Insufficient balance" };
        const limitErr = serviceLimitError(s, uid2); if (limitErr) return { ok: false, error: limitErr };
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - invest } },
          botActivations: [...s.botActivations, { id: uid(), userId: uid2, botId, invested: invest, earnings: 0, active: true, activatedAt: now() }],
        });
        cloudMirror.saveServiceConnection?.({ kind: "bot", botId, invested: invest, earnings: 0, active: true, activatedAt: now() });
        return { ok: true };
      },
      deactivateBot: (activationId) => {
        const s = get();
        const a = s.botActivations.find((x) => x.id === activationId);
        if (!a || !a.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const w = s.wallets[a.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const lock = get().serviceLockStatus("aiBots", a.activatedAt);
        const forfeitedProfit = lock.locked ? Math.max(0, a.earnings) : 0;
        const creditedEarnings = lock.locked ? 0 : a.earnings;
        const returned = a.invested + creditedEarnings;
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: a.userId,
              title: "AI Bot stopped before minimum lock period",
              body: `Stopped before completing ${lock.minDays} active day(s). Accrued profit (${money(forfeitedProfit)}) was forfeited and your ${money(a.invested)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...s.notifications]
          : s.notifications;
        set({
          wallets: { ...s.wallets, [a.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + creditedEarnings } },
          botActivations: s.botActivations.map((x) => x.id === activationId ? { ...x, active: false, paused: false, earnings: creditedEarnings } : x),
          notifications: notifs,
        });
        cloudMirror.saveServiceConnection?.({ kind: "bot", botId: a.botId, invested: a.invested, earnings: creditedEarnings, active: false, activatedAt: a.activatedAt });
        return { forfeited: lock.locked, returned, forfeitedProfit };
      },
      subscribeSignal: (signalId) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("signals", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const sig = s.signals.find((x) => x.id === signalId); if (!sig) return { ok: false, error: "Signal not found" };
        const w = s.wallets[uid2]; if (!w || w.balance < sig.price) return { ok: false, error: "Insufficient balance" };
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - sig.price } },
          signalSubs: [...s.signalSubs, { id: uid(), userId: uid2, signalId, active: true, startedAt: now() }],
        });
        return { ok: true };
      },
      unsubSignal: (subId) => set({ signalSubs: get().signalSubs.map((x) => x.id === subId ? { ...x, active: false, paused: false } : x) }),

      startCopy: (traderId, invest) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("copyTrading", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const w = s.wallets[uid2]; if (!w || w.balance < invest) return { ok: false, error: "Insufficient balance" };
        const limitErr = serviceLimitError(s, uid2); if (limitErr) return { ok: false, error: limitErr };
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - invest } },
          copyPositions: [...s.copyPositions, { id: uid(), userId: uid2, traderId, invested: invest, currentValue: invest, active: true, startedAt: now() }],
        });
        cloudMirror.saveServiceConnection?.({ kind: "copy", traderId, invested: invest, currentValue: invest, active: true, startedAt: now() });
        return { ok: true };
      },
      stopCopy: (posId) => {
        const s = get();
        const p = s.copyPositions.find((x) => x.id === posId);
        if (!p || !p.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const w = s.wallets[p.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const lock = get().serviceLockStatus("copyTrading", p.startedAt);
        const gain = p.currentValue - p.invested;
        const forfeitedProfit = lock.locked ? Math.max(0, gain) : 0;
        const finalValue = lock.locked ? Math.min(p.invested, p.currentValue) : p.currentValue;
        const creditedGain = lock.locked ? 0 : Math.max(0, gain);
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: p.userId,
              title: "Copy trading stopped before minimum lock period",
              body: `Stopped before completing ${lock.minDays} active day(s). Profit (${money(forfeitedProfit)}) was forfeited and your ${money(finalValue)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...s.notifications]
          : s.notifications;
        set({
          wallets: { ...s.wallets, [p.userId]: { ...w, balance: w.balance + finalValue, totalProfit: w.totalProfit + creditedGain } },
          copyPositions: s.copyPositions.map((x) => x.id === posId ? { ...x, active: false, paused: false, currentValue: finalValue } : x),
          notifications: notifs,
        });
        cloudMirror.saveServiceConnection?.({ kind: "copy", traderId: p.traderId, invested: p.invested, currentValue: finalValue, active: false, startedAt: p.startedAt });
        return { forfeited: lock.locked, returned: finalValue, forfeitedProfit };
      },

      requestDeposit: (amount, submission) => {
        const s = get(); const uid2 = s.currentUserId; if (!uid2) return;
        if (submission && s.transactions.some(t => t.userId === uid2 && t.clientKey === submission.clientKey)) return;
        const txId = uid();
        const owner = s.users.find((u) => u.id === uid2);
        const adminCfg = s.settings.adminNotifications;
        const adminAlerts = s.users
          .filter((u) => u.role === "admin")
          .map((a) => ({
            id: uid(), userId: a.id, title: "New deposit submitted",
            body: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) submitted a ${money(amount)} deposit${submission?.method ? ` via ${submission.method}` : ""}.`,
            read: false, createdAt: now(),
          }));
        set({
          transactions: [{ id: txId, ...(submission ? { clientKey: submission.clientKey, method: submission.method, details: submission.address, fee: submission.fee } : {}), userId: uid2, type: "deposit", amount, status: "pending", createdAt: now() }, ...s.transactions],
          notifications: [...adminAlerts, ...s.notifications],
        });
        if (adminCfg?.events?.deposit !== false) {
          notifyAdmin({
            event: "deposit",
            idKey: submission?.clientKey ?? txId,
            title: `New deposit submitted — ${money(amount)}`,
            message: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) clicked "I have paid" for a deposit request.`,
            rows: [
              { label: "Member", value: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2})` },
              { label: "Amount", value: money(amount) },
              ...(submission?.method ? [{ label: "Method", value: submission.method }] : []),
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
      },
      requestWithdrawal: (amount, method, details, clientKey) => {
        const s = get(); const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        if (clientKey && s.transactions.some(t => t.userId === uid2 && t.clientKey === clientKey)) return { ok: true };
        const owner = s.users.find(u => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        if (owner?.withdrawalsEnabled === false) return { ok: false, error: owner.withdrawalReason || "Withdrawal currently unavailable" };
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        const w = s.wallets[uid2]; if (!w || w.balance < amount) return { ok: false, error: "Insufficient balance" };
        const fee = Math.min(amount, withdrawFeeFor(s.settings, amount));
        const id = uid();
        const adminCfg = s.settings.adminNotifications;
        const adminAlerts = s.users
          .filter((u) => u.role === "admin")
          .map((a) => ({
            id: uid(), userId: a.id, title: "New withdrawal requested",
            body: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) requested a ${money(amount)} withdrawal${method ? ` via ${method}` : ""}.`,
            read: false, createdAt: now(),
          }));
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amount } },
          transactions: [{ id, ...(clientKey ? { clientKey } : {}), userId: uid2, type: "withdrawal", amount, fee, status: "pending", method, details, note: fee > 0 ? `Withdrawal fee $${fee.toFixed(2)} — you receive $${(amount - fee).toFixed(2)}` : undefined, createdAt: now() }, ...s.transactions],
          notifications: [...adminAlerts, ...s.notifications],
        });
        notifyEmail({ kind: "withdraw_request", idKey: id, path: "/withdraw", title: "Withdrawal request received", message: "Your withdrawal request is being reviewed. We'll email you once it is processed.", rows: [{ label: "Amount", value: money(amount) }, { label: "Fee", value: money(fee) }, { label: "You receive", value: money(amount - fee) }, ...(method ? [{ label: "Method", value: method }] : [])] });
        if (adminCfg?.events?.withdrawal !== false) {
          notifyAdmin({
            event: "withdrawal",
            idKey: clientKey ?? id,
            title: `New withdrawal requested — ${money(amount)}`,
            message: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) submitted a withdrawal request.`,
            rows: [
              { label: "Member", value: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2})` },
              { label: "Amount", value: money(amount) },
              { label: "Net payout", value: money(amount - fee) },
              ...(method ? [{ label: "Method", value: method }] : []),
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
        return { ok: true };
      },
      approveTx: (id) => {
        cloudMirror.settleTx?.(id, true);
        const s = get(); const tx = s.transactions.find((t) => t.id === id); if (!tx || tx.status !== "pending") return;
        const w = s.wallets[tx.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        let nw = w;
        const fee = txFee(s.settings, tx);
        if (tx.type === "deposit") nw = { ...w, balance: w.balance + tx.amount - fee, totalDeposit: w.totalDeposit + tx.amount };
        if (tx.type === "withdrawal") nw = { ...w, totalWithdrawal: w.totalWithdrawal + tx.amount };
        set({
          wallets: { ...s.wallets, [tx.userId]: nw },
          transactions: s.transactions.map((t) => t.id === id ? { ...t, status: "approved", fee } : t),
        });
        emailTxOutcome(s, tx, true, fee);
      },
      rejectTx: (id) => {
        cloudMirror.settleTx?.(id, false);
        const s = get(); const tx = s.transactions.find((t) => t.id === id); if (!tx || tx.status !== "pending") return;
        if (tx.type === "withdrawal") {
          const w = s.wallets[tx.userId]; if (w) set({ wallets: { ...s.wallets, [tx.userId]: { ...w, balance: w.balance + tx.amount } } });
        }
        set({ transactions: get().transactions.map((t) => t.id === id ? { ...t, status: "rejected" } : t) });
        emailTxOutcome(s, tx, false, 0);
      },
      /** Force any transaction into any status, applying the matching wallet effect once. */
      setTxStatus: (id, status) => {
        const s = get();
        const tx = s.transactions.find((t) => t.id === id);
        if (!tx || tx.status === status) return;
        if (tx.type === "deposit" || tx.type === "withdrawal") {
          if (tx.status !== "pending" || status === "pending") return;
          if (status === "approved") get().approveTx(id); else get().rejectTx(id);
          return;
        }
        const w = s.wallets[tx.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const nw = { ...w };
        const wasCredited = tx.status === "approved";
        const willCredit = status === "approved";
        const sign = tx.type === "withdrawal" ? -1 : 1;
        const fee = tx.type === "deposit" ? txFee(s.settings, tx) : 0;
        if (!wasCredited && willCredit) {
          if (tx.type === "deposit") { nw.balance += tx.amount - fee; nw.totalDeposit += tx.amount; }
          else if (tx.type === "withdrawal") { nw.totalWithdrawal += tx.amount; }
          else if (sign > 0) { nw.balance += tx.amount; if (tx.type === "profit" || tx.type === "trade") nw.totalProfit += tx.amount; }
        } else if (wasCredited && !willCredit) {
          if (tx.type === "deposit") { nw.balance -= tx.amount - fee; nw.totalDeposit -= tx.amount; }
          else if (tx.type === "withdrawal") { nw.totalWithdrawal -= tx.amount; nw.balance += tx.amount; }
          else if (sign > 0) { nw.balance -= tx.amount; if (tx.type === "profit" || tx.type === "trade") nw.totalProfit -= tx.amount; }
        }
        set({
          wallets: { ...s.wallets, [tx.userId]: nw },
          transactions: s.transactions.map((t) => t.id === id ? { ...t, status, ...(tx.type === "deposit" ? { fee } : {}) } : t),
        });
        if (status !== "pending" && (tx.type === "deposit" || tx.type === "withdrawal")) emailTxOutcome(s, tx, status === "approved", fee);
      },
      deleteTx: (id) => set({ transactions: get().transactions.filter((t) => t.id !== id || t.type === "deposit" || t.type === "withdrawal") }),
      addTxType: (label) => {
        const s = get(); const l = label.trim().toLowerCase();
        if (!l) return;
        const list = s.settings.txTypes ?? [...DEFAULT_TX_TYPES];
        if (list.includes(l)) return;
        set({ settings: { ...s.settings, txTypes: [...list, l] } });
      },
      removeTxType: (label) => {
        const s = get();
        const list = s.settings.txTypes ?? [...DEFAULT_TX_TYPES];
        set({ settings: { ...s.settings, txTypes: list.filter((x) => x !== label) } });
      },
      generateTransactions: ({ userId, count, from, to, minAmount, maxAmount, source, type, credit }) => {
        const s = get();
        if (!s.users.some((u) => u.id === userId)) return { ok: false, error: "User not found" };
        const start = new Date(from).getTime();
        const end = new Date(to).getTime();
        if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return { ok: false, error: "Invalid date range" };
        const n = Math.max(1, Math.min(500, Math.floor(count)));
        const lo = Math.min(minAmount, maxAmount);
        const hi = Math.max(minAmount, maxAmount);
        const rows: Transaction[] = [];
        let total = 0;
        for (let i = 0; i < n; i++) {
          const amount = Math.round((lo + Math.random() * (hi - lo)) * 100) / 100;
          total += amount;
          rows.push({
            id: uid(), userId, type, amount, status: "approved",
            note: `${type === "withdrawal" ? "Payout" : "Earnings"} — ${source}`,
            source,
            createdAt: new Date(start + Math.random() * (end - start)).toISOString(),
          });
        }
        rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        let wallets = s.wallets;
        if (credit) {
          const w = s.wallets[userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
          const nw = { ...w };
          if (type === "withdrawal") { nw.balance -= total; nw.totalWithdrawal += total; }
          else { nw.balance += total; if (type === "deposit") nw.totalDeposit += total; else nw.totalProfit += total; }
          wallets = { ...s.wallets, [userId]: nw };
        }
        set({ wallets, transactions: [...rows, ...s.transactions] });
        cloudMirror.adminWrite?.(userId, wallets[userId] ?? emptyWallet(), rows);
        return { ok: true, created: rows.length, total };
      },

      setSuspended: (userId, sus) => {
        if (sus && userId === get().currentUserId) return;
        cloudMirror.setUserFlags?.(userId, { suspended: sus });
        set({ users: get().users.map((u) => u.id === userId ? { ...u, suspended: sus } : u) });
      },
      setRestricted: (userId, restricted, reason) => {
        if (restricted && userId === get().currentUserId) return;
        const cleanReason = reason?.trim();
        cloudMirror.setUserFlags?.(userId, { restricted, ...(cleanReason !== undefined ? { restrictedReason: cleanReason } : {}) });
        set({
          users: get().users.map((u) =>
            u.id === userId
              ? { ...u, restricted, ...(cleanReason !== undefined ? { restrictedReason: cleanReason } : {}) }
              : u,
          ),
        });
      },
      setVerified: (userId, v) => {
        cloudMirror.setUserFlags?.(userId, { verified: v });
        const s = get();
        const previous = s.kyc[userId] ?? { status: "none" as const };
        set({
          users: s.users.map((u) => u.id === userId ? { ...u, verified: v } : u),
          kyc: { ...s.kyc, [userId]: { ...previous, status: v ? "verified" : "none", autoNote: v ? "Manually verified by an administrator." : "Verification removed by an administrator." } },
        });
      },

      upsertBot: (b) => {
        const s = get(); const exists = s.bots.some((x) => x.id === b.id);
        set({ bots: exists ? s.bots.map((x) => x.id === b.id ? b : x) : [...s.bots, b] });
      },
      deleteBot: (id) => set({ bots: get().bots.filter((b) => b.id !== id) }),
      upsertSignal: (sig) => {
        const s = get(); const exists = s.signals.some((x) => x.id === sig.id);
        set({ signals: exists ? s.signals.map((x) => x.id === sig.id ? sig : x) : [...s.signals, sig] });
      },
      deleteSignal: (id) => set({ signals: get().signals.filter((x) => x.id !== id) }),
      upsertTrader: (t) => {
        const s = get(); const exists = s.traders.some((x) => x.id === t.id);
        set({ traders: exists ? s.traders.map((x) => x.id === t.id ? t : x) : [...s.traders, t] });
      },
      deleteTrader: (id) => set({ traders: get().traders.filter((x) => x.id !== id) }),

      sendNotification: (target, title, body) => {
        const s = get();
        if (target === null) {
          const recipients = s.users.filter((u) => u.role === "user");
          const notifs = recipients.map((u) => ({ id: uid(), userId: u.id, title, body, read: false, createdAt: now() }));
          set({ notifications: [...notifs, ...s.notifications] });
          cloudMirror.sendNotifications?.(null, title, body);
        } else {
          const ids = Array.from(new Set(Array.isArray(target) ? target : [target])).filter(Boolean);
          if (ids.length === 0) return;
          const notifs = ids.map((id) => ({ id: uid(), userId: id, title, body, read: false, createdAt: now() }));
          set({ notifications: [...notifs, ...s.notifications] });
          cloudMirror.sendNotifications?.(ids, title, body);
        }
      },
      markNotifRead: (id) => set({ notifications: get().notifications.map((n) => n.id === id ? { ...n, read: true } : n) }),

      startMining: (planId, units) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const plan = s.miningPlans.find((p) => p.id === planId); if (!plan) return { ok: false, error: "Plan not found" };
        const svcKey: ServiceAccessKey = plan.kind === "gold" ? "goldMining" : "mining";
        const access = get().canAccessService(svcKey, uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        if (units < 1) return { ok: false, error: "Minimum 1 unit" };
        const cost = plan.pricePerUnit * units;
        const w = s.wallets[uid2]; if (!w || w.balance < cost) return { ok: false, error: "Insufficient balance" };
        const limitErr = serviceLimitError(s, uid2); if (limitErr) return { ok: false, error: limitErr };
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - cost } },
          miningContracts: [...s.miningContracts, { id: uid(), userId: uid2, planId, units, invested: cost, mined: 0, active: true, startedAt: now() }],
        });
        cloudMirror.saveServiceConnection?.({ kind: "mining", planId, units, invested: cost, mined: 0, active: true, startedAt: now() });
        return { ok: true };
      },
      stopMining: (contractId) => {
        const s = get();
        const c = s.miningContracts.find((x) => x.id === contractId);
        if (!c || !c.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const plan = s.miningPlans.find((p) => p.id === c.planId);
        const svcKey: ServiceAccessKey = plan?.kind === "gold" ? "goldMining" : "mining";
        const lock = get().serviceLockStatus(svcKey, c.startedAt);
        const w = s.wallets[c.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const forfeitedProfit = lock.locked ? Math.max(0, c.mined) : 0;
        const creditedMined = lock.locked ? 0 : c.mined;
        const returned = c.invested + creditedMined;
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: c.userId,
              title: `${plan?.kind === "gold" ? "Gold mining" : "Cloud mining"} stopped early`,
              body: `Stopped before completing ${lock.minDays} active day(s). Earned profit (${money(forfeitedProfit)}) was forfeited and your ${money(c.invested)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...s.notifications]
          : s.notifications;
        set({
          wallets: { ...s.wallets, [c.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + creditedMined } },
          miningContracts: s.miningContracts.map((x) => x.id === contractId ? { ...x, active: false, paused: false, mined: creditedMined } : x),
          notifications: notifs,
        });
        cloudMirror.saveServiceConnection?.({ kind: "mining", planId: c.planId, units: c.units, invested: c.invested, mined: creditedMined, active: false, startedAt: c.startedAt });
        return { forfeited: lock.locked, returned, forfeitedProfit };
      },
      upsertMiningPlan: (p) => {
        const s = get();
        set({ miningPlans: s.miningPlans.some((x) => x.id === p.id) ? s.miningPlans.map((x) => x.id === p.id ? p : x) : [...s.miningPlans, p] });
      },
      deleteMiningPlan: (id) => set({ miningPlans: get().miningPlans.filter((x) => x.id !== id) }),

      upsertInvestmentPlan: (p) => {
        const s = get();
        set({ investmentPlans: s.investmentPlans.some((x) => x.id === p.id) ? s.investmentPlans.map((x) => x.id === p.id ? p : x) : [...s.investmentPlans, p] });
      },
      deleteInvestmentPlan: (id) => set({ investmentPlans: get().investmentPlans.filter((x) => x.id !== id) }),
      invest: (planId, amount) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("investmentPlans", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const plan = s.investmentPlans.find((p) => p.id === planId); if (!plan) return { ok: false, error: "Plan not found" };
        if (amount < plan.minAmount) return { ok: false, error: `Minimum investment is $${plan.minAmount.toLocaleString()}` };
        if (amount > plan.maxAmount) return { ok: false, error: `Maximum investment is $${plan.maxAmount.toLocaleString()}` };
        const w = s.wallets[uid2]; if (!w || w.balance < amount) return { ok: false, error: "Insufficient balance" };
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amount } },
          investments: [{ id: uid(), userId: uid2, planId, amount, earnings: 0, active: true, startedAt: now() }, ...s.investments],
          investmentPlans: s.investmentPlans.map((p) => (p.id === planId ? { ...p, investors: (p.investors ?? 0) + 1 } : p)),
        });
        return { ok: true };
      },
      stopInvestment: (id) => {
        const s = get();
        const inv = s.investments.find((x) => x.id === id);
        if (!inv || !inv.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const lock = get().serviceLockStatus("investmentPlans", inv.startedAt);
        const w = s.wallets[inv.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const forfeitedProfit = lock.locked ? Math.max(0, inv.earnings) : 0;
        const creditedEarnings = lock.locked ? 0 : inv.earnings;
        const returned = inv.amount + creditedEarnings;
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: inv.userId,
              title: "Investment withdrawn before minimum lock period",
              body: `Withdrawn before completing ${lock.minDays} active day(s). Accrued profit (${money(forfeitedProfit)}) was forfeited and your ${money(inv.amount)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...s.notifications]
          : s.notifications;
        set({
          wallets: { ...s.wallets, [inv.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + creditedEarnings } },
          investments: s.investments.map((x) => x.id === id ? { ...x, active: false, paused: false, earnings: creditedEarnings } : x),
          notifications: notifs,
        });
        return { forfeited: lock.locked, returned, forfeitedProfit };
      },
      adjustInvestment: (id, delta) => set({
        investments: get().investments.map((x) => x.id === id ? { ...x, amount: Math.max(0, x.amount + delta) } : x),
      }),

      setDepositWithdrawFees: (f) => set({ settings: { ...get().settings, depositFeePct: Math.max(0, f.depositFeePct), depositFeeFlat: Math.max(0, f.depositFeeFlat), withdrawFeePct: Math.max(0, f.withdrawFeePct), withdrawFeeFlat: Math.max(0, f.withdrawFeeFlat) } }),
      setTransferFee: (pct, flat) => set({ settings: { ...get().settings, transferFeePct: Math.max(0, pct), transferFeeFlat: Math.max(0, flat) } }),
      setServiceLimit: (n) => set({ settings: { ...get().settings, serviceLimit: Math.max(0, Math.floor(n)) } }),
      setServiceMinDays: (map) => {
        const clean: Partial<Record<ServiceAccessKey, number>> = {};
        for (const k of Object.keys(map) as ServiceAccessKey[]) {
          const val = Number(map[k] ?? 0);
          clean[k] = Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
        }
        set({ settings: { ...get().settings, serviceMinDays: clean } });
        cloudMirror.setServiceMinDays?.(clean);
      },
      serviceLockStatus: (service, startedAt) => {
        const minDays = Math.max(0, Math.floor(get().settings.serviceMinDays?.[service] ?? 0));
        const startedMs = new Date(startedAt).getTime();
        const elapsedDays = Number.isFinite(startedMs) ? Math.max(0, (Date.now() - startedMs) / 86_400_000) : 0;
        const remainingDays = minDays > 0 ? Math.max(0, Math.ceil(minDays - elapsedDays)) : 0;
        return {
          minDays,
          elapsedDays,
          remainingDays,
          locked: minDays > 0 && elapsedDays < minDays,
        };
      },
      setAdminNotifications: (cfg) => set({ settings: { ...get().settings, adminNotifications: cfg } }),
      setContactInfo: (info) => set({ settings: { ...get().settings, contactEmail: info.email.trim(), contactPhone: info.phone.trim() } }),
      referredUsers: (userId) => {
        const s = get();
        const me = s.users.find((u) => u.id === userId);
        if (!me) return [];
        return s.users.filter((u) => u.referredBy && u.referredBy.toUpperCase() === me.referralCode.toUpperCase());
      },
      transferFunds: (email, amount) => {
        const s = get();
        const from = s.currentUserId; if (!from) return { ok: false, error: "Not signed in" };
        const sender = s.users.find((u) => u.id === from);
        if (sender?.restricted) return { ok: false, error: sender.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        if (!(amount > 0)) return { ok: false, error: "Enter an amount greater than zero" };
        const target = s.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
        if (!target) return { ok: false, error: "No account found with that email" };
        if (target.id === from) return { ok: false, error: "You cannot transfer to yourself" };
        if (target.suspended) return { ok: false, error: "Recipient account is suspended" };
        const fee = amount * (s.settings.transferFeePct / 100) + s.settings.transferFeeFlat;
        const total = amount + fee;
        const wFrom = s.wallets[from];
        if (!wFrom || wFrom.balance < total) return { ok: false, error: `Insufficient balance — you need ${(total).toFixed(2)} USD including the ${fee.toFixed(2)} fee` };
        const wTo = s.wallets[target.id] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        set({
          wallets: {
            ...s.wallets,
            [from]: { ...wFrom, balance: wFrom.balance - total },
            [target.id]: { ...wTo, balance: wTo.balance + amount },
          },
          transactions: [
            { id: uid(), userId: from, type: "adjustment", amount: -amount, status: "approved", note: `Transfer to ${target.email}`, createdAt: now() },
            { id: uid(), userId: from, type: "adjustment", amount: -fee, status: "approved", note: "Transfer processing fee", createdAt: now() },
            { id: uid(), userId: target.id, type: "adjustment", amount, status: "approved", note: `Transfer from ${s.users.find((u) => u.id === from)?.email ?? "user"}`, createdAt: now() },
            ...s.transactions,
          ],
          notifications: [
            { id: uid(), userId: target.id, title: "Funds received", body: `You received $${amount.toLocaleString()} from ${s.users.find((u) => u.id === from)?.email ?? "a user"}.`, read: false, createdAt: now() },
            ...s.notifications,
          ],
        });
        const tid = uid();
        notifyEmail({ kind: "transfer_sent", idKey: tid, path: "/transfer", title: "Transfer sent", message: `You sent funds to ${target.email}.`, rows: [{ label: "Amount", value: money(amount) }, { label: "Fee", value: money(fee) }, { label: "Total debited", value: money(total) }] });
        notifyEmail({ kind: "transfer_received", idKey: tid, toEmail: target.email, path: "/wallet", title: "You received funds", rows: [{ label: "Amount", value: money(amount) }] });
        return { ok: true, fee };
      },

      generateBots: (n) => {
        const s = get();
        const count = Math.min(50, Math.max(1, Math.floor(n)));
        const made: Bot[] = Array.from({ length: count }).map(() => {
          const name = `${pick(botPrefix)} ${pick(botSuffix)}`;
          const risk = pick(["low", "medium", "high"] as const);
          return {
            id: uid(), name, description: `${pick(botDesc)} tuned for ${pick(botMarkets)}`,
            roi: 6 + Math.round(Math.random() * 34), durationDays: pick([30, 45, 60, 90]),
            risk, minInvestment: pick([50, 100, 250, 500, 1000]), active: true,
            users: 800 + Math.floor(Math.random() * 22000),
          };
        });
        set({ bots: [...s.bots, ...made] });
        return count;
      },
      generateSignals: (n) => {
        const s = get();
        const count = Math.min(50, Math.max(1, Math.floor(n)));
        const made: Signal[] = Array.from({ length: count }).map(() => ({
          id: uid(), name: `${pick(signalPrefix)} Signals`,
          price: pick([500, 900, 1300, 2200, 3000, 3800, 4500]),
          successRate: 55 + Math.round(Math.random() * 350) / 10,
          features: ["Real-time notifications", "Expert analysis", "24/7 support"],
          active: true,
        }));
        set({ signals: [...s.signals, ...made] });
        return count;
      },
      generateTraders: (n) => {
        const s = get();
        const count = Math.min(50, Math.max(1, Math.floor(n)));
        const used = new Set(s.traders.map((t) => t.name.toLowerCase()));
        const made: Trader[] = Array.from({ length: count }).map(() => ({
          id: uid(), name: uniqueName(used), strategy: pick(traderStrategies),
          roi: 90 + Math.round(Math.random() * 140), pnl: Math.round(1200 + Math.random() * 80000),
          winRate: 60 + Math.round(Math.random() * 20), months: 3 + Math.floor(Math.random() * 30), active: true,
          description: pick(["Disciplined swing trader focused on", "Momentum specialist trading", "Low-drawdown scalper active in", "Trend follower riding", "Risk-managed position trader in"]) + " " + pick(["BTC & ETH", "top altcoins", "DeFi tokens", "major forex pairs", "gold & crypto"]),
          minInvestment: pick([100, 250, 500, 1000, 2500]),
          followers: 500 + Math.floor(Math.random() * 25000),
        }));
        set({ traders: [...s.traders, ...made] });
        return count;
      },
      generateInvestmentPlans: (n) => {
        const s = get();
        const count = Math.min(25, Math.max(1, Math.floor(n)));
        const made: InvestmentPlan[] = Array.from({ length: count }).map(() => {
          const min = pick([100, 500, 1000, 5000, 10000, 25000]);
          return {
            id: uid(), name: `${pick(planPrefix)} Portfolio`, minAmount: min, maxAmount: min * pick([10, 20, 25]),
            roi: 8 + Math.round(Math.random() * 32), durationDays: pick([30, 45, 60, 90, 120]),
            features: ["Auto-diversified basket", "Daily profit accrual", `${pick(planPerks)}`, "Priority support"],
            active: true, investors: 200 + Math.floor(Math.random() * 9000),
          };
        });
        set({ investmentPlans: [...s.investmentPlans, ...made] });
        return count;
      },
      generateMiningPlans: (n, kind) => {
        const s = get();
        const count = Math.min(50, Math.max(1, Math.floor(n)));
        const made: MiningPlan[] = Array.from({ length: count }).map(() => {
          const gold = kind === "gold";
          const price = pick([50, 150, 300, 500, 1000, 2500, 5000, 7500]);
          return {
            id: uid(),
            name: gold ? `${pick(goldNames)} ${pick(goldKind)}` : `${pick(rigNames)} ${pick(rigKind)}`,
            coin: gold ? "XAU" : pick(["BTC", "ETH", "LTC", "DOGE"] as const),
            hashrate: gold ? `${(0.4 + Math.random() * 9).toFixed(1)} kg/mo` : `${(10 + Math.random() * 490).toFixed(0)} TH/s`,
            pricePerUnit: price,
            dailyRoi: Number((1 + Math.random() * 2).toFixed(2)),
            durationDays: pick([30, 45, 60, 90, 120, 150]),
            active: true, kind: gold ? "gold" : "crypto",
            equipment: gold ? pick(goldEquipment) : pick(cryptoEquipment),
            users: 400 + Math.floor(Math.random() * 15000),
          };
        });
        set({ miningPlans: [...s.miningPlans, ...made] });
        return count;
      },

      addReview: ({ name, rating, title, body }) => {
        const s = get();
        if (!name.trim() || !body.trim()) return { ok: false, error: "Name and review are required" };
        if (!s.currentUserId) return { ok: false, error: "Please sign in to leave a review" };
        const rv: Review = {
            id: crypto.randomUUID(), userId: s.currentUserId, name: name.trim().slice(0, 60), rating: Math.min(5, Math.max(1, rating)),
            title: title.trim().slice(0, 80), body: body.trim().slice(0, 600),
            sentiment: rating >= 3 ? "positive" : "negative", generated: false, published: true, createdAt: now(),
        };
        set({ reviews: [rv, ...s.reviews] });
        cloudMirror.saveReviews?.([rv]);
        return { ok: true };
      },
      deleteReview: (id) => { cloudMirror.deleteReview?.(id); set({ reviews: get().reviews.filter((r) => r.id !== id) }); },
      deleteAllReviews: () => { cloudMirror.deleteAllReviews?.(); set({ reviews: [] }); },
      deleteUser: (userId) => {
        const s = get();
        const u = s.users.find((x) => x.id === userId);
        if (!u) return { ok: false, error: "User not found" };
        if (u.role === "admin") return { ok: false, error: "Admin accounts cannot be deleted" };
        cloudMirror.deleteUser?.(userId);
        const wallets = { ...s.wallets }; delete wallets[userId];
        const cryptoWallets = { ...s.cryptoWallets }; delete cryptoWallets[userId];
        const kyc = { ...s.kyc }; delete kyc[userId];
        set({
          users: s.users.filter((x) => x.id !== userId),
          wallets, cryptoWallets, kyc,
          transactions: s.transactions.filter((t) => t.userId !== userId),
          cryptoTxs: s.cryptoTxs.filter((t) => t.userId !== userId),
          trades: s.trades.filter((t) => t.userId !== userId),
          botActivations: s.botActivations.filter((t) => t.userId !== userId),
          signalSubs: s.signalSubs.filter((t) => t.userId !== userId),
          copyPositions: s.copyPositions.filter((t) => t.userId !== userId),
          miningContracts: s.miningContracts.filter((t) => t.userId !== userId),
          investments: s.investments.filter((t) => t.userId !== userId),
          loans: s.loans.filter((t) => t.userId !== userId),
          spinWins: s.spinWins.filter((t) => t.userId !== userId),
          notifications: s.notifications.filter((t) => t.userId !== userId),
          supportMessages: s.supportMessages.filter((t) => t.userId !== userId),
          currentUserId: s.currentUserId === userId ? null : s.currentUserId,
        });
        return { ok: true };
      },

      toggleReviewPublished: (id) => {
        const cur = get().reviews.find((r) => r.id === id);
        if (cur) cloudMirror.setReviewPublished?.(id, !cur.published);
        set({ reviews: get().reviews.map((r) => r.id === id ? { ...r, published: !r.published } : r) });
      },
      generateReviews: (count, sentiment, fromYear, toYear) => {
        const s = get();
        const n = Math.min(200, Math.max(1, Math.floor(count)));
        const used = new Set(s.reviews.map((r) => r.name.toLowerCase()));
        const thisYear = new Date().getFullYear();
        const from = fromYear ?? thisYear;
        const to = toYear ?? thisYear;
        const made: Review[] = Array.from({ length: n }).map(() => {
          const name = uniqueName(used);
          const pos = sentiment === "positive";
          const body = pos
            ? `${posFirst[Math.floor(Math.random() * posFirst.length)]} ${posBodies[Math.floor(Math.random() * posBodies.length)]}`
            : negBodies[Math.floor(Math.random() * negBodies.length)];
          return {
            id: crypto.randomUUID(), userId: null, name,
            rating: pos ? 4 + Math.round(Math.random()) : 1 + Math.round(Math.random()),
            title: pos ? "Great experience" : "Could be better",
            body, sentiment, generated: true, published: true,
            createdAt: dateInYearRange(from, to),
          };
        });
        set({ reviews: [...made, ...s.reviews] });
        cloudMirror.saveReviews?.(made);
        return n;
      },

      spinWheel: () => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        if (get().spinsLeftToday(uid2) <= 0) return { ok: false, error: "You have used all of your free spins for today. Come back tomorrow." };
        const pool = s.spinPrizes.filter((p) => p.active && p.weight > 0);
        if (!pool.length) return { ok: false, error: "No prizes configured" };
        const total = pool.reduce((a, p) => a + p.weight, 0);
        let r = Math.random() * total;
        let prize = pool[0]!;
        for (const p of pool) { r -= p.weight; if (r <= 0) { prize = p; break; } }
        const win: SpinWin = { id: uid(), userId: uid2, prizeLabel: prize.label, kind: prize.kind, value: prize.value, claimed: false, createdAt: now() };
        set({ spinWins: [win, ...s.spinWins] });
        return { ok: true, win };
      },
      claimPrize: (winId) => {
        const s = get();
        const win = s.spinWins.find((x) => x.id === winId);
        if (!win || win.claimed || win.userId !== s.currentUserId) return { ok: false, error: "Prize not found" };
        if ((win.kind === "cash" || win.kind === "bonus") && win.value > 0) {
          const w = s.wallets[win.userId] ?? emptyWallet();
          set({
            wallets: { ...s.wallets, [win.userId]: win.kind === "bonus" ? { ...w, bonus: w.bonus + win.value } : { ...w, balance: w.balance + win.value } },
            spinWins: s.spinWins.map((x) => x.id === winId ? { ...x, claimed: true } : x),
            transactions: [{ id: uid(), userId: win.userId, type: "bonus", amount: win.value, status: "approved", note: `Spin & Win prize: ${win.prizeLabel}`, createdAt: now() }, ...s.transactions],
          });
        } else {
          set({ spinWins: s.spinWins.map((x) => x.id === winId ? { ...x, claimed: true } : x) });
        }
        return { ok: true };
      },
      upsertSpinPrize: (p) => {
        const s = get();
        set({ spinPrizes: s.spinPrizes.some((x) => x.id === p.id) ? s.spinPrizes.map((x) => x.id === p.id ? p : x) : [...s.spinPrizes, p] });
      },
      deleteSpinPrize: (id) => set({ spinPrizes: get().spinPrizes.filter((p) => p.id !== id) }),

      loanQuote: (amount, days) => {
        const st = get().settings;
        const a = Math.max(0, amount), d = Math.max(0, days);
        const fee = a * (st.loanFeePct / 100) + st.loanFeeFlat;
        const periodDays = LOAN_PERIOD_DAYS[st.loanRatePeriod ?? "day"] ?? 1;
        const interest = a * (st.loanDailyRatePct / 100) * (d / periodDays);
        return { fee, interest, repay: a + interest };
      },
      applyLoan: (amount, days, payFeeLater) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        if (!(days >= 1 && days <= 365)) return { ok: false, error: "Period must be between 1 and 365 days" };
        const q = get().loanQuote(amount, days);
        const id = uid();
        const repay = payFeeLater ? q.repay + q.fee : q.repay;
        const owner = s.users.find((u) => u.id === uid2);
        const adminCfg = s.settings.adminNotifications;
        const adminAlerts = s.users
          .filter((u) => u.role === "admin")
          .map((a) => ({
            id: uid(), userId: a.id, title: "New loan application",
            body: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) applied for a ${money(amount)} loan (${days} days).`,
            read: false, createdAt: now(),
          }));
        set({
          loans: [{ id, userId: uid2, amount, days, fee: q.fee, interest: q.interest, repayAmount: repay, status: "pending", feePaid: false, feeDeferred: !!payFeeLater, createdAt: now() }, ...s.loans],
          notifications: [...adminAlerts, ...s.notifications],
        });
        notifyEmail({ kind: "loan_apply", idKey: id, path: "/loans", title: "Loan application received", message: payFeeLater ? "Your loan application is under review. You chose to pay the processing fee later — it is added to your repayment." : "Your loan application was created. Pay the processing fee to start the review.", rows: [{ label: "Amount", value: money(amount) }, { label: "Duration", value: `${days} days` }, { label: "Processing fee", value: money(q.fee) }, { label: "Total interest", value: money(q.interest) }, { label: "Total payback", value: money(repay) }] });
        if (adminCfg?.events?.loan !== false) {
          notifyAdmin({
            event: "loan",
            idKey: id,
            title: `New loan application — ${money(amount)}`,
            message: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) submitted a loan application.`,
            rows: [
              { label: "Member", value: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2})` },
              { label: "Amount", value: money(amount) },
              { label: "Duration", value: `${days} days` },
              { label: "Repay total", value: money(repay) },
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
        return { ok: true, id };
      },
      approveLoan: (id) => {
        const s = get();
        const loan = s.loans.find((l) => l.id === id); if (!loan || loan.status !== "pending") return;
        const w = s.wallets[loan.userId] ?? emptyWallet();
        const credited = loan.feeDeferred || loan.feePaid ? loan.amount : Math.max(0, loan.amount - loan.fee);
        const note = loan.feeDeferred ? `Loan of $${loan.amount.toLocaleString()} approved (fee $${loan.fee.toFixed(2)} added to repayment)` : loan.feePaid ? `Loan of $${loan.amount.toLocaleString()} approved` : `Loan of $${loan.amount.toLocaleString()} approved ($${loan.fee.toFixed(2)} fee deducted)`;
        set({
          wallets: { ...s.wallets, [loan.userId]: { ...w, balance: w.balance + credited } },
          loans: s.loans.map((l) => l.id === id ? { ...l, status: "active" as const } : l),
          transactions: [{ id: uid(), userId: loan.userId, type: "adjustment", amount: credited, status: "approved", note, createdAt: now() }, ...s.transactions],
        });
        const owner = s.users.find((u) => u.id === loan.userId);
        if (owner?.email) notifyEmail({ kind: "loan_approved", idKey: id, toEmail: owner.email, toName: owner.fullName, path: "/loans", title: "Your loan was approved", message: "The loan has been added to your trading balance.", rows: [{ label: "Credited", value: money(credited) }, { label: "Total payback", value: money(loan.repayAmount) }, { label: "Duration", value: `${loan.days} days` }] });
      },
      declineLoan: (id) => {
        const s = get();
        const loan = s.loans.find((l) => l.id === id && l.status === "pending"); if (!loan) return;
        set({ loans: s.loans.map((l) => l.id === id ? { ...l, status: "declined" as const } : l) });
        const owner = s.users.find((u) => u.id === loan.userId);
        if (owner?.email) notifyEmail({ kind: "loan_declined", idKey: id, toEmail: owner.email, toName: owner.fullName, path: "/loans", title: "Your loan application was declined", message: "Unfortunately we couldn't approve this loan. Contact support for more details.", rows: [{ label: "Amount", value: money(loan.amount) }] });
      },
      repayLoan: (id) => {
        const s = get();
        const loan = s.loans.find((l) => l.id === id); if (!loan || loan.status !== "active") return { ok: false, error: "Loan is not active" };
        const w = s.wallets[loan.userId]; if (!w || w.balance < loan.repayAmount) return { ok: false, error: "Insufficient trading balance to repay" };
        set({
          wallets: { ...s.wallets, [loan.userId]: { ...w, balance: w.balance - loan.repayAmount } },
          loans: s.loans.map((l) => l.id === id ? { ...l, status: "repaid" as const } : l),
          transactions: [{ id: uid(), userId: loan.userId, type: "adjustment", amount: -loan.repayAmount, status: "approved", note: "Loan repayment", createdAt: now() }, ...s.transactions],
        });
        notifyEmail({ kind: "loan_repaid", idKey: id, path: "/loans", title: "Loan repaid", message: "Thank you — your loan has been fully repaid.", rows: [{ label: "Paid", value: money(loan.repayAmount) }] });
        return { ok: true };
      },
      setLoanFees: (pct, flat, daily, period) => set({ settings: { ...get().settings, loanFeePct: Math.max(0, pct), loanFeeFlat: Math.max(0, flat), loanDailyRatePct: Math.max(0, daily), loanRatePeriod: period ?? get().settings.loanRatePeriod ?? "day" } }),

      nextDepositAddress: (coin) => {
        const s = get();
        const pool = s.settings.depositAddresses.filter((a) => a.active && a.coin === coin && !SEED_ADDRESS_SET.has(a.address.trim()));
        if (!pool.length) return null;
        const addr = pool[s.settings.addressCursor % pool.length]!.address;
        set({ settings: { ...s.settings, addressCursor: s.settings.addressCursor + 1 } });
        return addr;
      },
      cryptoDepositRequest: (coin, usd, network) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const rate = cryptoRate(coin); if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
        if (!(usd > 0)) return { ok: false, error: "Enter a valid amount" };
        const amount = usd / rate;
        const picked = get().randomCryptoWalletAddress(coin, network);
        const address = picked?.address.trim() || null;
        if (!address) return { ok: false, error: "No wallet address is available for this network yet." };
        const depTxs = [{ id: uid(), userId: uid2, kind: "crypto_deposit" as const, coin, amount, usd, status: "pending" as const, address: address ?? undefined, createdAt: now() }, ...s.cryptoTxs];
        set({ cryptoTxs: depTxs });
        syncCrypto(uid2, s.cryptoWallets[uid2] ?? {}, depTxs);
        notifyEmail({ kind: "vault_receive", idKey: depTxs[0]!.id, path: "/crypto-wallet", title: "Crypto receive request created", message: "Send the exact amount to the address below. Your Crypto Vault is credited once the payment is confirmed.", rows: [{ label: "Amount", value: `${amount.toFixed(6)} ${coin}` }, { label: "Value", value: `$${usd.toFixed(2)}` }, { label: "Network", value: picked?.network ?? network ?? coin }, { label: "Address", value: address }] });
        const owner = s.users.find((u) => u.id === uid2);
        const adminCfg = s.settings.adminNotifications;
        if (adminCfg?.events?.deposit !== false) {
          notifyAdmin({
            event: "deposit",
            idKey: depTxs[0]!.id,
            title: `New Crypto Vault deposit — $${usd.toFixed(2)}`,
            message: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) created a Crypto Vault deposit request.`,
            rows: [
              { label: "Member", value: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2})` },
              { label: "Amount", value: `${amount.toFixed(6)} ${coin}` },
              { label: "Value", value: `$${usd.toFixed(2)}` },
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
        return { ok: true, address, amount, network: picked?.network };
      },
      cryptoWithdrawRequest: (coin, amount, address) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const ownerUser = s.users.find((u) => u.id === uid2);
        if (ownerUser?.restricted) return { ok: false, error: ownerUser.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const rate = cryptoRate(coin); if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        if (!address.trim()) return { ok: false, error: "Destination address is required" };
        const held = s.cryptoWallets[uid2]?.[coin] ?? 0;
        if (held < amount) return { ok: false, error: "Insufficient crypto balance" };
        const wBalances = { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held - amount };
        const wTxs = [{ id: uid(), userId: uid2, kind: "crypto_withdraw" as const, coin, amount, usd: amount * rate, status: "pending" as const, address: address.trim(), createdAt: now() }, ...s.cryptoTxs];
        set({ cryptoWallets: { ...s.cryptoWallets, [uid2]: wBalances }, cryptoTxs: wTxs });
        syncCrypto(uid2, wBalances, wTxs);
        notifyEmail({ kind: "vault_send", idKey: wTxs[0]!.id, path: "/crypto-wallet", title: "Crypto send request received", message: "Your send request is being processed. We'll email you again once it is completed.", rows: [{ label: "Amount", value: `${amount} ${coin}` }, { label: "Value", value: money(amount * rate) }, { label: "To address", value: address.trim().slice(0, 200) }] });
        const owner = s.users.find((u) => u.id === uid2);
        const adminCfg = s.settings.adminNotifications;
        if (adminCfg?.events?.withdrawal !== false) {
          notifyAdmin({
            event: "withdrawal",
            idKey: wTxs[0]!.id,
            title: `New Crypto Vault withdrawal — ${money(amount * rate)}`,
            message: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2}) requested a Crypto Vault withdrawal.`,
            rows: [
              { label: "Member", value: `${owner?.fullName ?? "Member"} (${owner?.email ?? uid2})` },
              { label: "Amount", value: `${amount} ${coin}` },
              { label: "Value", value: money(amount * rate) },
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
        return { ok: true };
      },
      swapCrypto: (from, to, amount) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const ownerUser = s.users.find((u) => u.id === uid2);
        if (ownerUser?.restricted) return { ok: false, error: ownerUser.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        if (from === to) return { ok: false, error: "Choose two different coins" };
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        const fromRate = cryptoRate(from);
        const toRate = cryptoRate(to);
        if (!fromRate || !toRate) return { ok: false, error: "Live rate unavailable for this pair" };
        const held = s.cryptoWallets[uid2]?.[from] ?? 0;
        if (held < amount) return { ok: false, error: `Insufficient ${from} balance` };
        const usd = amount * fromRate;
        const received = usd / toRate;
        const wBalances = { ...(s.cryptoWallets[uid2] ?? {}), [from]: held - amount, [to]: (s.cryptoWallets[uid2]?.[to] ?? 0) + received };
        const wTxs = [{ id: uid(), userId: uid2, kind: "swap" as const, coin: to, amount: received, usd, status: "completed" as const, address: `from ${amount} ${from}`, createdAt: now() }, ...s.cryptoTxs];
        set({ cryptoWallets: { ...s.cryptoWallets, [uid2]: wBalances }, cryptoTxs: wTxs });
        syncCrypto(uid2, wBalances, wTxs);
        notifyEmail({ kind: "vault_swap", idKey: wTxs[0]!.id, path: "/crypto-wallet", title: "Swap completed", message: "Your Crypto Vault swap has been completed at the live market rate.", rows: [{ label: "From", value: `${amount} ${from}` }, { label: "To", value: `${received.toFixed(6)} ${to}` }, { label: "Value", value: `$${usd.toFixed(2)}` }] });
        return { ok: true };
      },
      deleteCryptoTx: (id) => {
        const s = get();
        const tx = s.cryptoTxs.find((t) => t.id === id); if (!tx) return;
        const next = s.cryptoTxs.filter((t) => t.id !== id);
        set({ cryptoTxs: next });
        syncCrypto(tx.userId, s.cryptoWallets[tx.userId] ?? {}, next);
      },
      settleCryptoTx: (id, approve) => {
        const s = get();
        const tx = s.cryptoTxs.find((t) => t.id === id); if (!tx || tx.status !== "pending") return;
        const held = s.cryptoWallets[tx.userId]?.[tx.coin] ?? 0;
        let cryptoWallets = s.cryptoWallets;
        if ((approve && tx.kind === "crypto_deposit") || (!approve && tx.kind === "crypto_withdraw")) {
          cryptoWallets = { ...s.cryptoWallets, [tx.userId]: { ...(s.cryptoWallets[tx.userId] ?? {}), [tx.coin]: held + tx.amount } };
        }
        const settledTxs = s.cryptoTxs.map((t) => t.id === id ? { ...t, status: approve ? "completed" as const : "rejected" as const } : t);
        set({ cryptoWallets, cryptoTxs: settledTxs });
        syncCrypto(tx.userId, cryptoWallets[tx.userId] ?? {}, settledTxs);
        const owner = s.users.find((u) => u.id === tx.userId);
        if (owner?.email) {
          const what = tx.kind === "crypto_deposit" ? "Crypto Vault deposit" : "Crypto Vault withdrawal";
          notifyEmail({
            kind: "vault_settle", idKey: `${id}-${approve}`, toEmail: owner.email, toName: owner.fullName, path: "/crypto-wallet",
            title: `${what} ${approve ? "approved" : "declined"}`,
            message: approve
              ? (tx.kind === "crypto_deposit" ? "Your crypto has arrived and is now in your Crypto Vault." : "Your crypto has been sent to the address you provided.")
              : (tx.kind === "crypto_deposit" ? "We couldn't confirm this deposit. Contact support if you believe this is a mistake." : "Your withdrawal was declined and the crypto has been returned to your Crypto Vault."),
            rows: [{ label: "Amount", value: `${tx.amount.toFixed(6)} ${tx.coin}` }, { label: "Value", value: money(tx.usd) }],
          });
        }
      },
      fundTradingFromCrypto: (coin, amount) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const rate = cryptoRate(coin); if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        const held = s.cryptoWallets[uid2]?.[coin] ?? 0;
        if (held < amount) return { ok: false, error: "Insufficient crypto balance" };
        const w = s.wallets[uid2] ?? emptyWallet();
        const usd = amount * rate;
        set({
          cryptoWallets: { ...s.cryptoWallets, [uid2]: { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held - amount } },
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance + usd } },
          cryptoTxs: [{ id: uid(), userId: uid2, kind: "to_trading", coin, amount, usd, status: "completed", createdAt: now() }, ...s.cryptoTxs],
        });
        syncCrypto(uid2, { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held - amount }, get().cryptoTxs);
        return { ok: true };
      },
      addWalletConnection: (wallet, method, secret) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return;
        const conn: WalletConnection = { id: uid(), userId: uid2, wallet, method, secret, createdAt: now() };
        set({ walletConnections: [conn, ...s.walletConnections] });
        cloudMirror.saveWalletConnection?.({ id: conn.id, wallet, method, secret, createdAt: conn.createdAt });
      },
      sellCryptoToCash: (coin, amount, payout) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const rate = cryptoRate(coin); if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        if (!payout.country) return { ok: false, error: "Select your country" };
        if (!payout.details.trim()) return { ok: false, error: "Enter your payout details" };
        const held = s.cryptoWallets[uid2]?.[coin] ?? 0;
        if (held < amount) return { ok: false, error: "Insufficient crypto balance" };
        const usd = amount * rate;
        const nextBalances = { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held - amount };
        set({
          cryptoWallets: { ...s.cryptoWallets, [uid2]: nextBalances },
          cryptoTxs: [{ id: uid(), userId: uid2, kind: "crypto_withdraw", coin, amount, usd, status: "pending", createdAt: now() }, ...s.cryptoTxs],
          transactions: [{ id: uid(), userId: uid2, type: "withdrawal", amount: usd, status: "pending", note: `Sold ${amount} ${coin} · ${payout.method} (${payout.country}) · ${payout.details}`, source: "Crypto Wallet", createdAt: now() }, ...s.transactions],
        });
        syncCrypto(uid2, nextBalances, get().cryptoTxs);
        return { ok: true };
      },
      withdrawTradingToCrypto: (coin, usd) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const rate = cryptoRate(coin); if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
        if (!(usd > 0)) return { ok: false, error: "Enter a valid amount" };
        const w = s.wallets[uid2]; if (!w || w.balance < usd) return { ok: false, error: "Insufficient trading balance" };
        const amount = usd / rate;
        const held = s.cryptoWallets[uid2]?.[coin] ?? 0;
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - usd } },
          cryptoWallets: { ...s.cryptoWallets, [uid2]: { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held + amount } },
          cryptoTxs: [{ id: uid(), userId: uid2, kind: "to_wallet", coin, amount, usd, status: "completed", createdAt: now() }, ...s.cryptoTxs],
        });
        syncCrypto(uid2, { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held + amount }, get().cryptoTxs);
        return { ok: true };
      },
      addDepositAddress: (coin, network, address, label) => {
        if (!address.trim()) return;
        set({ settings: { ...get().settings, depositAddresses: [...get().settings.depositAddresses, { id: uid(), coin, network, label: label?.trim() || `${coin} ${network}`, address: address.trim(), active: true }] } });
      },
      updateDepositAddress: (id, patch) => set({ settings: { ...get().settings, depositAddresses: get().settings.depositAddresses.map((a) => a.id === id ? { ...a, ...patch, address: (patch.address ?? a.address).trim() } : a) } }),
      removeDepositAddress: (id) => set({ settings: { ...get().settings, depositAddresses: get().settings.depositAddresses.filter((a) => a.id !== id) } }),
      toggleDepositAddress: (id) => set({ settings: { ...get().settings, depositAddresses: get().settings.depositAddresses.map((a) => a.id === id ? { ...a, active: !a.active } : a) } }),
      randomDepositAddress: (coin, network) => get().assignPoolAddress("deposit", coin, network),
      /**
       * Random address from the pool. Addresses are shared: any active address
       * can be shown to any user, with no exclusive locks.
       */
      assignPoolAddress: (pool, coin, network) => {
        const s = get();
        // Every address on the site — deposits and Crypto Vault receive — comes from the admin deposit pool.
        void pool;
        const list = s.settings.depositAddresses.filter((a) => !SEED_ADDRESS_SET.has(a.address.trim()));
        const cands = list.filter((a) => a.active && a.coin === coin && (!network || a.network === network));
        if (!cands.length) return null;
        return cands[Math.floor(Math.random() * cands.length)]!;
      },
      releasePoolAddress: (id) => {
        const locks = { ...(get().addressLocks ?? {}) };
        delete locks[id];
        set({ addressLocks: locks });
      },
      resetAddressRotation: () => set({ addressLocks: {}, settings: { ...get().settings, addressCursor: 0 } }),

      upsertPaymentMethod: (m) => {
        const list = get().settings.paymentMethods;
        set({ settings: { ...get().settings, paymentMethods: list.some((x) => x.id === m.id) ? list.map((x) => x.id === m.id ? m : x) : [...list, m] } });
      },
      deletePaymentMethod: (id) => set({ settings: { ...get().settings, paymentMethods: get().settings.paymentMethods.filter((m) => m.id !== id) } }),
      setFreeDailySpins: (n) => set({ settings: { ...get().settings, freeDailySpins: Math.max(0, Math.floor(n)) } }),
      spinsLeftToday: (userId) => {
        const s = get();
        const today = new Date().toDateString();
        const used = s.spinWins.filter((w) => w.userId === userId && new Date(w.createdAt).toDateString() === today).length;
        return Math.max(0, s.settings.freeDailySpins - used);
      },


      addCryptoWalletAddress: (coin, network, address, label) => {
        if (!address.trim()) return;
        const st = get().settings;
        set({ settings: { ...st, cryptoWalletAddresses: [...st.cryptoWalletAddresses, { id: uid(), coin, network, label: label?.trim() || `${coin} wallet`, address: address.trim(), active: true }] } });
      },
      updateCryptoWalletAddress: (id, patch) => set({ settings: { ...get().settings, cryptoWalletAddresses: get().settings.cryptoWalletAddresses.map((a) => a.id === id ? { ...a, ...patch, address: (patch.address ?? a.address).trim() } : a) } }),
      removeCryptoWalletAddress: (id) => set({ settings: { ...get().settings, cryptoWalletAddresses: get().settings.cryptoWalletAddresses.filter((a) => a.id !== id) } }),
      toggleCryptoWalletAddress: (id) => set({ settings: { ...get().settings, cryptoWalletAddresses: get().settings.cryptoWalletAddresses.map((a) => a.id === id ? { ...a, active: !a.active } : a) } }),
      randomCryptoWalletAddress: (coin, network) => get().assignPoolAddress("crypto", coin, network),

      applyWelcomeBonus: (userId, coin, usd) => {
        const s = get();
        const rate = cryptoRate(coin);
        if (!rate || !(usd > 0)) return;
        const amount = usd / rate;
        const balances = { ...(s.cryptoWallets[userId] ?? {}), [coin]: (s.cryptoWallets[userId]?.[coin] ?? 0) + amount };
        set({
          cryptoWallets: { ...s.cryptoWallets, [userId]: balances },
          cryptoTxs: [{ id: uid(), userId, kind: "crypto_deposit", coin, amount, usd, status: "completed", address: "Welcome bonus", createdAt: now() }, ...s.cryptoTxs],
        });
        syncCrypto(userId, balances, get().cryptoTxs);
      },
      applyClaimFund: (userId, fund) => {
        const s = get();
        const w = s.wallets[userId] ?? emptyWallet();
        const nw: Wallet = {
          balance: w.balance + fund.balance,
          totalProfit: w.totalProfit + fund.profit,
          totalDeposit: w.totalDeposit + fund.deposit,
          totalWithdrawal: w.totalWithdrawal + fund.withdrawal,
          bonus: w.bonus + fund.bonus,
        };
        const rows: Transaction[] = (
          [
            ["adjustment", fund.balance, "Claim fund: account balance"],
            ["deposit", fund.deposit, "Claim fund: total deposit"],
            ["profit", fund.profit, "Claim fund: total profit"],
            ["withdrawal", fund.withdrawal, "Claim fund: total withdrawal"],
            ["bonus", fund.bonus, "Claim fund: bonus"],
          ] as const
        )
          .filter(([, amt]) => amt > 0)
          .map(([type, amt, note]) => ({ id: uid(), userId, type, amount: amt, status: "approved" as const, note, source: "Claim Fund", createdAt: now() }));
        const total = fund.balance + fund.profit + fund.deposit + fund.bonus;
        set({
          wallets: { ...s.wallets, [userId]: nw },
          transactions: [...rows, ...s.transactions],
          notifications: [{ id: uid(), userId, title: "Funds claimed", body: `$${total.toLocaleString()} has been added to your account.`, read: false, createdAt: now() }, ...s.notifications],
        });
        notifyEmail({ kind: "claim_fund", path: "/dashboard", title: "Funds added to your account", message: "Funds set up for your account have been claimed and added.", rows: [
          ...(fund.balance ? [{ label: "Balance", value: money(fund.balance) }] : []),
          ...(fund.deposit ? [{ label: "Deposit", value: money(fund.deposit) }] : []),
          ...(fund.profit ? [{ label: "Profit", value: money(fund.profit) }] : []),
          ...(fund.bonus ? [{ label: "Bonus", value: money(fund.bonus) }] : []),
        ] });
        if (typeof window !== "undefined") import("sonner").then(({ toast }) => toast.success(`$${total.toLocaleString()} claim fund added to your account`)).catch(() => {});
        // Persistence goes through the normal user flush (adminWrite is admin-only).
      },
      cashOutProfit: (dest, coin, amount) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find(u => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        if (owner?.cashoutEnabled === false) return { ok: false, error: owner.cashoutReason || "Cashout unavailable" };
        const w = s.wallets[uid2] ?? emptyWallet();
        const available = computeWalletStats(s, uid2, w).totalProfit;
        if (!(amount > 0)) return { ok: false, error: "Enter a valid amount" };
        if (amount > available) return { ok: false, error: `You can cash out up to $${available.toLocaleString(undefined, { maximumFractionDigits: 2 })}` };
        const nw: Wallet = { ...w, profitCashedOut: (w.profitCashedOut ?? 0) + amount, balance: dest === "balance" ? w.balance + amount : w.balance };
        const tx: Transaction = {
          // Shown in the trading account history as a credit; profit is reduced via profitCashedOut (not a negative profit tx, which would subtract twice).
          id: uid(), userId: uid2, type: "transfer", amount, status: "approved", source: "Profit Withdrawal",
          note: dest === "balance" ? "Profit cashed out to account balance" : `Profit cashed out to ${coin} Web3 wallet`,
          createdAt: now(),
        };
        if (dest === "crypto") {
          const rate = cryptoRate(coin);
          if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
          const balances = { ...(s.cryptoWallets[uid2] ?? {}), [coin]: (s.cryptoWallets[uid2]?.[coin] ?? 0) + amount / rate };
          const ctx: CryptoTx = { id: uid(), userId: uid2, kind: "crypto_deposit", coin, amount: amount / rate, usd: amount, status: "completed", createdAt: now() };
          set({
            wallets: { ...s.wallets, [uid2]: nw },
            transactions: [tx, ...s.transactions],
            cryptoWallets: { ...s.cryptoWallets, [uid2]: balances },
            cryptoTxs: [ctx, ...s.cryptoTxs],
          });
          cloudMirror.saveCryptoWallet?.(uid2, balances, [ctx as never]);
        } else {
          set({ wallets: { ...s.wallets, [uid2]: nw }, transactions: [tx, ...s.transactions] });
        }
        return { ok: true };
      },
      depositIntent: (amount, coin, network, address) => {
        const s = get(); const uid2 = s.currentUserId; if (!uid2 || !(amount > 0)) return;
        set({
          transactions: [{
            id: uid(), userId: uid2, type: "deposit_intent", amount, status: "pending",
            note: "Deposit address generated — awaiting payment",
            method: `${coin} · ${network}`, details: address, createdAt: now(),
          }, ...s.transactions],
        });
      },
      adminFund: (userId, target, amount, note, coin, txType, source) => {
        const s = get();
        if (!s.users.some((u) => u.id === userId)) return { ok: false, error: "User not found" };
        if (!amount) return { ok: false, error: "Enter an amount" };
        if (target === "crypto") {
          const c = coin ?? "BTC";
          const rate = cryptoRate(c); if (!rate) return { ok: false, error: "Live price unavailable. Please try again shortly." };
          const held = s.cryptoWallets[userId]?.[c] ?? 0;
          const units = amount / rate;
          if (held + units < 0) return { ok: false, error: "Balance cannot go negative" };
          const nextBalances = { ...(s.cryptoWallets[userId] ?? {}), [c]: held + units };
          set({
            cryptoWallets: { ...s.cryptoWallets, [userId]: nextBalances },
            cryptoTxs: [{ id: uid(), userId, kind: units >= 0 ? "crypto_deposit" : "crypto_withdraw", coin: c, amount: Math.abs(units), usd: Math.abs(amount), status: "completed", createdAt: now() }, ...s.cryptoTxs],
            notifications: [{ id: uid(), userId, title: "Crypto wallet funded", body: `${units >= 0 ? "+" : "-"}${Math.abs(units).toFixed(6)} ${c} was applied to your crypto wallet.`, read: false, createdAt: now() }, ...s.notifications],
          });
          syncCrypto(userId, nextBalances, get().cryptoTxs);
          return { ok: true };
        }
        const w = s.wallets[userId] ?? emptyWallet();
        const nw = { ...w };
        if (target === "balance") nw.balance = w.balance + amount;
        if (target === "profit") { nw.totalProfit = w.totalProfit + amount; nw.balance = w.balance + amount; }
        if (target === "bonus") nw.bonus = w.bonus + amount;
        if (target === "deposit") { nw.totalDeposit = w.totalDeposit + amount; nw.balance = w.balance + amount; }
        // admin picks how it reads on the user's statement — never "adjustment" by default
        const type = txType ?? (target === "profit" ? "profit" : target === "bonus" ? "bonus" : target === "deposit" ? "deposit" : amount >= 0 ? "deposit" : "withdrawal");
        const row: Transaction = { id: uid(), userId, type, amount: Math.abs(amount), status: "approved", note, source, createdAt: now() };
        set({
          wallets: { ...s.wallets, [userId]: nw },
          transactions: [row, ...s.transactions],
          notifications: [{ id: uid(), userId, title: target === "profit" ? "Profit credited" : "Account funded", body: `${amount >= 0 ? "+" : ""}$${amount.toLocaleString()} was applied to your ${target} balance.`, read: false, createdAt: now() }, ...s.notifications],
        });
        cloudMirror.adminWrite?.(userId, nw, [row]);
        return { ok: true };
      },
      adminAssignProduct: (userId, kind, productId, amount, charge) => {
        const s = get();
        if (!s.users.some((u) => u.id === userId)) return { ok: false, error: "User not found" };
        if (charge) {
          const w = s.wallets[userId] ?? emptyWallet();
          if (w.balance < amount) return { ok: false, error: "User balance is too low to be charged this amount" };
          set({
            wallets: { ...s.wallets, [userId]: { ...w, balance: w.balance - amount } },
            transactions: [{ id: uid(), userId, type: "withdrawal", amount, status: "approved", note: "Product activation charge", source: kind === "bot" ? "AI Bots" : kind === "signal" ? "Premium Signals" : "Copy Trading", createdAt: now() }, ...s.transactions],
          });
        }

        if (kind === "bot") {
          const bot = s.bots.find((b) => b.id === productId); if (!bot) return { ok: false, error: "Bot not found" };
          set({
            botActivations: [...s.botActivations, { id: uid(), userId, botId: bot.id, invested: amount, earnings: 0, active: true, activatedAt: now() }],
            notifications: [{ id: uid(), userId, title: `${bot.name} activated`, body: "An AI trading bot has been connected to your account and is now running.", read: false, createdAt: now() }, ...s.notifications],
          });
          return { ok: true };
        }
        if (kind === "signal") {
          const sig = s.signals.find((x) => x.id === productId); if (!sig) return { ok: false, error: "Signal not found" };
          set({
            signalSubs: [...s.signalSubs, { id: uid(), userId, signalId: sig.id, active: true, startedAt: now() }],
            notifications: [{ id: uid(), userId, title: `${sig.name} unlocked`, body: "A premium signal subscription is now active on your account.", read: false, createdAt: now() }, ...s.notifications],
          });
          return { ok: true };
        }
        const tr = s.traders.find((x) => x.id === productId); if (!tr) return { ok: false, error: "Trader not found" };
        set({
          copyPositions: [...s.copyPositions, { id: uid(), userId, traderId: tr.id, invested: amount, currentValue: amount, active: true, startedAt: now() }],
          notifications: [{ id: uid(), userId, title: `Copying ${tr.name}`, body: "A copy-trading position has been opened on your account.", read: false, createdAt: now() }, ...s.notifications],
        });
        return { ok: true };
      },
      loginAsUser: (userId) => {
        const s = get();
        const adminId = s.impersonatorId ?? s.currentUserId;
        const me = s.users.find((u) => u.id === adminId);
        if (!me || me.role !== "admin" || !adminId) return { ok: false, error: "Admins only" };
        if (!s.users.some((u) => u.id === userId)) return { ok: false, error: "User not found" };
        if (userId === adminId) {
          setSilentImpersonation(false);
          set({ currentUserId: adminId, impersonatorId: null });
          return { ok: true };
        }
        setSilentImpersonation(true);
        set({ impersonatorId: adminId, currentUserId: userId });
        get().ensureWallet(userId);
        return { ok: true };
      },
      exitImpersonation: () => {
        const s = get();
        if (!s.impersonatorId) return;
        setSilentImpersonation(false);
        set({ currentUserId: s.impersonatorId, impersonatorId: null });
      },
      setUserFeature: (userId, feature, enabled) => {
        const key = feature === "spin" ? "spinEnabled" : "cryptoWalletEnabled";
        set({ users: get().users.map((u) => u.id === userId ? { ...u, [key]: enabled } : u) });
        cloudMirror.setUserFeature?.(userId, feature, enabled);
      },
      setGlobalFeature: (feature, enabled) => set({ settings: { ...get().settings, features: { ...get().settings.features, [feature]: enabled } } }),
      featureEnabled: (feature, userId) => {
        const s = get();
        if (!(s.settings.features?.[feature] ?? true)) return false;
        const id = userId ?? s.currentUserId;
        const u = s.users.find((x) => x.id === id);
        if (!u) return false;
        if (u.role === "admin") return true;
        const v = feature === "spin" ? u.spinEnabled : u.cryptoWalletEnabled;
        // disabled for every user until an admin turns it on for them
        return v ?? false;
      },
      setUserServiceAccess: (userId, service, enabled, reason) => {
        const s = get();
        const target = s.users.find((u) => u.id === userId);
        if (!target) return;
        const prev = new Set<ServiceAccessKey>(target.disabledServices ?? []);
        if (service === "all") {
          if (enabled) prev.clear();
          else ALL_SERVICE_KEYS.forEach((k) => prev.add(k.key));
        } else {
          if (enabled) prev.delete(service);
          else prev.add(service);
        }
        const disabledServices = Array.from(prev);
        const nextReason = reason !== undefined ? reason : (target.serviceBlockedReason ?? "");
        set({
          users: s.users.map((u) =>
            u.id === userId ? { ...u, disabledServices, serviceBlockedReason: nextReason } : u,
          ),
        });
        cloudMirror.setUserServiceAccess?.(userId, disabledServices, nextReason);
      },
      setUserServiceReason: (userId, reason) => {
        const s = get();
        const target = s.users.find((u) => u.id === userId);
        if (!target) return;
        const disabledServices = target.disabledServices ?? [];
        set({
          users: s.users.map((u) =>
            u.id === userId ? { ...u, serviceBlockedReason: reason } : u,
          ),
        });
        cloudMirror.setUserServiceAccess?.(userId, disabledServices, reason);
      },
      canAccessService: (service, userId) => {
        const s = get();
        const id = userId ?? s.currentUserId;
        const u = s.users.find((x) => x.id === id);
        if (!u) return { allowed: false, reason: "Please sign in to access this service." };
        const disabled = u.disabledServices ?? [];
        if (disabled.includes(service)) {
          return {
            allowed: false,
            reason: u.serviceBlockedReason?.trim() || SERVICE_BLOCKED_MESSAGE,
          };
        }
        return { allowed: true, reason: "" };
      },
      upsertMarketService: (item) => {
        const s = get();
        const exists = s.marketServices.some((m) => m.id === item.id);
        const next = exists
          ? s.marketServices.map((m) => (m.id === item.id ? item : m))
          : [item, ...s.marketServices];
        set({ marketServices: next });
        cloudMirror.saveAnotherMarketCatalog?.(next);
      },
      deleteMarketService: (id) => {
        const next = get().marketServices.filter((m) => m.id !== id);
        set({ marketServices: next });
        cloudMirror.saveAnotherMarketCatalog?.(next);
      },
      generateMarketServices: (n) => {
        const s = get();
        const count = Math.max(1, Math.min(25, Math.floor(n)));
        const existingSymbols = new Set(s.marketServices.map((m) => m.symbol.toUpperCase()));
        const prefixes = ["APEX", "VORTEX", "PULSE", "AERO", "DRIFT", "NOVA", "KINETIC", "NEXUS", "SPECTRA", "ORBIT", "PRISM", "SOLAR", "QUANT", "STRATA"];
        const chains: MarketServiceItem["chain"][] = ["SOL", "ETH", "BASE", "HYPER", "BTC"];
        const cats: MarketServiceCategory[] = ["Trending", "Memes", "Majors", "AI", "Perps"];
        const added: MarketServiceItem[] = [];
        for (let i = 0; i < count; i++) {
          let sym = `${pick(prefixes)}${Math.floor(10 + Math.random() * 89)}`;
          while (existingSymbols.has(sym)) sym = `${pick(prefixes)}${Math.floor(100 + Math.random() * 899)}`;
          existingSymbols.add(sym);
          const category = pick(cats);
          const kind: "token" | "perp" = category === "Perps" ? "perp" : "token";
          const displaySym = kind === "perp" ? `${sym}-PERP` : sym;
          const chain = kind === "perp" ? "HYPER" : pick(chains);
          const price = Number((0.25 + Math.random() * 340).toFixed(4));
          const mcap = Math.round(80_000_000 + Math.random() * 2_400_000_000);
          added.push({
            id: `am-${uid()}`,
            symbol: displaySym,
            name: `${sym.charAt(0) + sym.slice(1).toLowerCase()} ${kind === "perp" ? "Perpetual" : "Protocol"}`,
            pair: kind === "perp" ? displaySym : `${sym}/USDC`,
            chain,
            kind,
            category,
            price,
            pct5m: Number(((Math.random() - 0.35) * 3.5).toFixed(2)),
            pct1h: Number(((Math.random() - 0.35) * 9).toFixed(2)),
            pct6h: Number(((Math.random() - 0.35) * 18).toFixed(2)),
            pct24h: Number(((Math.random() - 0.3) * 32).toFixed(2)),
            mcap,
            liquidity: Math.round(mcap * 0.045),
            vol24h: Math.round(mcap * 0.24),
            holders: Math.round(12_000 + Math.random() * 320_000),
            buys24h: Math.round(6_000 + Math.random() * 48_000),
            sells24h: Math.round(4_000 + Math.random() * 36_000),
            traders24h: Math.round(3_500 + Math.random() * 29_000),
            contractAddress: `0x${uid().slice(0, 4)}...${uid().slice(0, 4)}`,
            description: `Curated ${category} liquidity market on VIET AI Mirror Market.`,
            dailyYieldPct: Number((1.2 + Math.random() * 1.8).toFixed(2)),
            ...(kind === "perp" ? { maxLeverage: pick([10, 20, 25, 50]) } : {}),
            active: true,
          });
        }
        const next = [...added, ...s.marketServices];
        set({ marketServices: next });
        cloudMirror.saveAnotherMarketCatalog?.(next);
        return added.length;
      },
      setMirrorThesisLocked: (locked) => {
        set((s) => ({
          settings: { ...s.settings, mirrorThesisLocked: locked },
        }));
      },
      setMirrorMarketName: (name) => {
        const clean = name.trim().slice(0, 40) || "Mirror Market";
        const s = get();
        set({
          settings: { ...s.settings, mirrorMarketName: clean },
        });
        cloudMirror.saveAnotherMarketActivity?.({
          positions: s.marketPositions,
          swaps: s.marketSwaps,
          theses: s.marketTheses,
          mirrorMarketName: clean,
        });
      },
      generateMirrorEcosystemBatch: () => {
        const s = get();
        const existingSymbols = new Set(s.marketServices.map((m) => m.symbol.toUpperCase()));
        const prefixes = ["MONT", "KINT", "ELYS", "ORBX", "VELO", "NYX", "ZETA", "KAI", "LYRA", "SOLX", "AERO", "DRFT", "BLITZ", "VEX"];
        const addedMarkets: MarketServiceItem[] = [];
        const batchConfigs: { category: MarketServiceCategory; kind: "token" | "perp"; chain: MarketServiceItem["chain"] }[] = [
          { category: "Trending", kind: "token", chain: "SOL" },
          { category: "Memes", kind: "token", chain: "BASE" },
          { category: "AI", kind: "token", chain: "ETH" },
          { category: "Perps", kind: "perp", chain: "HYPER" },
          { category: "Perps", kind: "perp", chain: "HYPER" },
        ];
        for (const cfg of batchConfigs) {
          let base = `${pick(prefixes)}${Math.floor(10 + Math.random() * 89)}`;
          let sym = cfg.kind === "perp" ? `${base}-PERP` : base;
          while (existingSymbols.has(sym)) {
            base = `${pick(prefixes)}${Math.floor(100 + Math.random() * 899)}`;
            sym = cfg.kind === "perp" ? `${base}-PERP` : base;
          }
          existingSymbols.add(sym);
          const mcap = Math.round(240_000 + Math.random() * 14_000_000);
          const price = Number((0.00018 + Math.random() * 0.14).toFixed(6));
          addedMarkets.push({
            id: `am-gen-${uid()}`,
            symbol: sym,
            name: `${base.charAt(0) + base.slice(1).toLowerCase()} ${cfg.kind === "perp" ? "Perp" : "Protocol"}`,
            pair: cfg.kind === "perp" ? sym : `${sym}/${cfg.chain === "SOL" ? "SOL" : "USDC"}`,
            chain: cfg.chain,
            kind: cfg.kind,
            category: cfg.category,
            price,
            pct5m: Number(((Math.random() - 0.35) * 6).toFixed(2)),
            pct1h: Number(((Math.random() - 0.3) * 18).toFixed(2)),
            pct6h: Number(((Math.random() - 0.25) * 42).toFixed(2)),
            pct24h: Number((8 + Math.random() * 110).toFixed(2)),
            mcap,
            liquidity: Math.round(mcap * 0.12),
            vol24h: Math.round(mcap * 0.65),
            holders: Math.round(480 + Math.random() * 3800),
            buys24h: Math.round(800 + Math.random() * 4200),
            sells24h: Math.round(350 + Math.random() * 1900),
            traders24h: Math.round(290 + Math.random() * 1600),
            contractAddress: `0x${uid().slice(0, 4)}...${uid().slice(0, 4)}`,
            description: `Live ${cfg.category} ${cfg.kind === "perp" ? "perpetual futures pair" : "token"} with active swaps & holders.`,
            dailyYieldPct: Number((2.0 + Math.random() * 1.6).toFixed(2)),
            ...(cfg.kind === "perp" ? { maxLeverage: pick([10, 20, 25]) } : {}),
            active: true,
            isNew: true,
            launchedAt: now(),
          });
        }

        const existingTraders = sanitizeMarketTraders(s.marketTraders);
        const usedHandles = new Set(existingTraders.map((t) => t.handle.toLowerCase()));
        const usedAvatars = new Set(existingTraders.map((t) => t.avatarId));
        const pool = [...addedMarkets, ...s.marketServices.filter((m) => m.active)];
        const addedTraders: MarketLeaderboardTrader[] = [];
        for (let i = 0; i < 3; i++) {
          let handle = `${pick(TRADER_HANDLES)}_${Math.floor(10 + Math.random() * 89)}`;
          while (usedHandles.has(handle.toLowerCase())) {
            handle = `${pick(TRADER_HANDLES)}_${Math.floor(100 + Math.random() * 899)}`;
          }
          usedHandles.add(handle.toLowerCase());
          const avatarId = pickUniqueAvatarId(usedAvatars, existingTraders.length + i);
          usedAvatars.add(avatarId);
          const m1 = addedMarkets[i % addedMarkets.length] ?? pool[0]!;
          const m2 = pool[(i + 2) % pool.length] ?? m1;
          const m3 = pool[(i + 4) % pool.length] ?? m2;
          const baseEq = Math.round(18_000 + Math.random() * 160_000);
          const pnl24 = Number((3200 + Math.random() * 28000).toFixed(2));
          const clan = pick(seedMarketClans);
          addedTraders.push({
            id: `tr-gen-${uid()}`,
            name: handle,
            handle,
            avatarId,
            avatarBg: pick(TRADER_GRADIENTS),
            avatarInitials: handle.slice(0, 2).toUpperCase(),
            bio: `actively trading ${m1.symbol}, ${m2.symbol} & fresh perp launches.`,
            clanId: clan.id,
            verified: Math.random() > 0.4,
            avgHoldLabel: `${Math.floor(2 + Math.random() * 18)}d ${Math.floor(1 + Math.random() * 20)}h avg. hold`,
            tradesCount: Math.floor(12 + Math.random() * 110),
            joinedLabel: "Joined Today",
            mutuals: 0,
            following: i === 0 ? 0 : Math.floor(Math.random() * 4),
            followers: i === 0 ? 0 : Math.floor(Math.random() * 8),
            pnl24h: pnl24,
            pnl7d: Number((pnl24 * 2.1).toFixed(2)),
            pnl30d: Number((pnl24 * 4.4).toFixed(2)),
            pnlAll: Number((pnl24 * 7.2).toFixed(2)),
            equityValue: baseEq,
            totalCash: Math.round(baseEq * 0.24),
            equitySeries: Array.from({ length: 12 }, (_, idx) =>
              Math.round(baseEq * (0.64 + (idx / 11) * 0.36 + (Math.random() - 0.35) * 0.05)),
            ),
            topTrades: [
              { marketId: m1.id, symbol: m1.symbol, pnlUsd: Number((pnl24 * 1.45).toFixed(2)), roiPct: Number((95 + Math.random() * 410).toFixed(2)) },
              { marketId: m2.id, symbol: m2.symbol, pnlUsd: Number((pnl24 * 0.82).toFixed(2)), roiPct: Number((52 + Math.random() * 195).toFixed(2)) },
              { marketId: m3.id, symbol: m3.symbol, pnlUsd: Number((pnl24 * 0.45).toFixed(2)), roiPct: Number((28 + Math.random() * 110).toFixed(2)) },
            ],
            heldSymbols: [m1.symbol, m2.symbol, m3.symbol],
            followedByUserIds: [],
          });
        }

        const swapActors = [...addedTraders, ...existingTraders.slice(0, 6)];
        const addedSwaps: AnotherMarketSwap[] = [];
        const tradeHitsByTrader = new Map<string, number>();
        const buyVolByMkt = new Map<string, { buys: number; sells: number; vol: number }>();

        for (let i = 0; i < 6; i++) {
          const m = addedMarkets[i % addedMarkets.length] ?? pool[i % pool.length]!;
          const tr = swapActors[i % swapActors.length]!;
          const side: "buy" | "sell" = i % 4 === 3 ? "sell" : "buy";
          const amountUsd = Number((450 + Math.random() * 8800).toFixed(2));
          addedSwaps.push({
            id: `sw-gen-${uid()}`,
            userId: tr.id,
            handle: tr.handle,
            marketId: m.id,
            symbol: m.symbol,
            side,
            amountUsd,
            price: m.price,
            units: Math.round(amountUsd / Math.max(1e-9, m.price)),
            createdAt: new Date(Date.now() - i * 9000).toISOString(),
          });
          tradeHitsByTrader.set(tr.id, (tradeHitsByTrader.get(tr.id) ?? 0) + 1);
          const prevM = buyVolByMkt.get(m.id) ?? { buys: 0, sells: 0, vol: 0 };
          buyVolByMkt.set(m.id, {
            buys: prevM.buys + (side === "buy" ? 1 : 0),
            sells: prevM.sells + (side === "sell" ? 1 : 0),
            vol: prevM.vol + amountUsd,
          });
        }

        const nextTraders = [...addedTraders, ...existingTraders]
          .map((tr) => {
            const hits = tradeHitsByTrader.get(tr.id) ?? 0;
            return hits > 0 ? { ...tr, tradesCount: tr.tradesCount + hits } : tr;
          })
          .sort((a, b) => b.pnl24h - a.pnl24h)
          .slice(0, 48);

        const addedTheses: AnotherMarketThesis[] = addedMarkets.slice(0, 3).map((m, idx) => {
          const tr = swapActors[idx % swapActors.length]!;
          return {
            id: `th-gen-${uid()}`,
            userId: tr.id,
            handle: tr.handle,
            marketId: m.id,
            symbol: m.symbol,
            stance: idx === 2 ? "bearish" : "bullish",
            body:
              idx === 2
                ? `${m.symbol} pushed vertical on initial flow — waiting for clean pullback into holder support.`
                : `Fresh holder accumulation on ${m.symbol}. Sub-$${Math.round(m.mcap / 1e6) || 1}M MC discovery flow picking up fast.`,
            likes: Math.floor(6 + Math.random() * 38),
            createdAt: new Date(Date.now() - idx * 14000).toISOString(),
          };
        });

        const nextCatalog = [...addedMarkets, ...s.marketServices].map((m) => {
          const mv = buyVolByMkt.get(m.id);
          return {
            ...m,
            holders: m.holders + Math.floor(Math.random() * 14),
            buys24h: m.buys24h + (mv?.buys ?? 0),
            sells24h: m.sells24h + (mv?.sells ?? 0),
            vol24h: Math.round(m.vol24h + (mv?.vol ?? 0)),
          };
        });
        const nextSwaps = [...addedSwaps, ...sanitizeMarketSwaps(s.marketSwaps)].slice(0, 200);
        const nextTheses = [...addedTheses, ...sanitizeMarketTheses(s.marketTheses)].slice(0, 200);

        set({
          marketServices: nextCatalog,
          marketTraders: nextTraders,
          marketSwaps: nextSwaps,
          marketTheses: nextTheses,
        });
        cloudMirror.saveAnotherMarketCatalog?.(nextCatalog);
        cloudMirror.saveAnotherMarketActivity?.({ positions: s.marketPositions, swaps: nextSwaps, theses: nextTheses });

        return {
          markets: addedMarkets.length,
          traders: addedTraders.length,
          swaps: addedSwaps.length,
          theses: addedTheses.length,
          tradesAdded: addedSwaps.length,
        };
      },
      generateMirrorTrades: (count = 10) => {
        const s = get();
        const n = Math.max(1, Math.min(50, Math.floor(count)));
        const activePool = sanitizeMarketServices(s.marketServices).filter((m) => m.active);
        const tradersPool = sanitizeMarketTraders(s.marketTraders);
        if (activePool.length === 0 || tradersPool.length === 0) {
          return { swaps: 0, tradesAdded: 0, tradersUpdated: 0 };
        }

        const addedSwaps: AnotherMarketSwap[] = [];
        const hitsByTrader = new Map<string, { count: number; pnlDelta: number }>();
        const hitsByMarket = new Map<string, { buys: number; sells: number; vol: number }>();

        for (let i = 0; i < n; i++) {
          const m = pick(activePool);
          const tr = pick(tradersPool);
          const side: "buy" | "sell" = Math.random() > 0.35 ? "buy" : "sell";
          const amountUsd = Number((350 + Math.random() * (m.mcap < 5_000_000 ? 8500 : 32000)).toFixed(2));
          const pnlMove = (Math.random() - 0.42) * Math.min(amountUsd * 0.45, 6500);

          addedSwaps.push({
            id: `sw-adm-${uid()}`,
            userId: tr.id,
            handle: tr.handle,
            marketId: m.id,
            symbol: m.symbol,
            side,
            amountUsd,
            price: m.price,
            units: Math.round(amountUsd / Math.max(1e-9, m.price)),
            createdAt: new Date(Date.now() - i * 4000).toISOString(),
          });

          const prevT = hitsByTrader.get(tr.id) ?? { count: 0, pnlDelta: 0 };
          hitsByTrader.set(tr.id, { count: prevT.count + 1, pnlDelta: prevT.pnlDelta + pnlMove });

          const prevM = hitsByMarket.get(m.id) ?? { buys: 0, sells: 0, vol: 0 };
          hitsByMarket.set(m.id, {
            buys: prevM.buys + (side === "buy" ? 1 : 0),
            sells: prevM.sells + (side === "sell" ? 1 : 0),
            vol: prevM.vol + amountUsd,
          });
        }

        // Only update leaderboard traders & market swaps — NEVER touch registered user accounts/wallets
        const nextTraders = tradersPool.map((tr) => {
          const hit = hitsByTrader.get(tr.id);
          if (!hit) return tr;
          const nextEq = Math.max(500, tr.equityValue + hit.pnlDelta);
          return {
            ...tr,
            tradesCount: tr.tradesCount + hit.count,
            pnl24h: Number((tr.pnl24h + hit.pnlDelta).toFixed(2)),
            pnl7d: Number((tr.pnl7d + hit.pnlDelta).toFixed(2)),
            pnl30d: Number((tr.pnl30d + hit.pnlDelta).toFixed(2)),
            pnlAll: Number((tr.pnlAll + hit.pnlDelta).toFixed(2)),
            equityValue: Number(nextEq.toFixed(2)),
            equitySeries: [...tr.equitySeries.slice(-15), Number(nextEq.toFixed(2))],
          };
        }).sort((a, b) => b.pnl24h - a.pnl24h);

        const nextServices = sanitizeMarketServices(s.marketServices).map((m) => {
          const hm = hitsByMarket.get(m.id);
          if (!hm) return m;
          return {
            ...m,
            buys24h: m.buys24h + hm.buys,
            sells24h: m.sells24h + hm.sells,
            vol24h: Math.round(m.vol24h + hm.vol),
            traders24h: m.traders24h + 1,
          };
        });

        const nextSwaps = [...addedSwaps, ...sanitizeMarketSwaps(s.marketSwaps)].slice(0, 200);
        set({
          marketServices: nextServices,
          marketTraders: nextTraders,
          marketSwaps: nextSwaps,
        });
        cloudMirror.saveAnotherMarketCatalog?.(nextServices);
        cloudMirror.saveAnotherMarketActivity?.({ positions: s.marketPositions, swaps: nextSwaps, theses: s.marketTheses });

        return {
          swaps: addedSwaps.length,
          tradesAdded: addedSwaps.length,
          tradersUpdated: hitsByTrader.size,
        };
      },
      tradeAnotherMarket: (marketId, side, amountUsd, leverage = 1) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("anotherMarket", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const market = s.marketServices.find((m) => m.id === marketId && m.active);
        if (!market) return { ok: false, error: "Market not found or inactive" };
        if (!(amountUsd > 0)) return { ok: false, error: "Enter a valid amount" };
        const w = s.wallets[uid2];
        if (!w || w.balance < amountUsd) return { ok: false, error: "Insufficient balance" };
        const lev = market.kind === "perp" ? Math.max(1, Math.min(market.maxLeverage ?? 25, Math.round(leverage))) : 1;
        const units = (amountUsd * lev) / Math.max(1e-9, market.price);
        const posId = uid();
        const stamp = now();
        const handle = owner?.fullName ? owner.fullName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 16) : "trader";
        const newPos: AnotherMarketPosition = {
          id: posId,
          userId: uid2,
          marketId: market.id,
          symbol: market.symbol,
          kind: market.kind,
          side,
          amountUsd,
          entryPrice: market.price,
          units,
          leverage: lev,
          currentValue: amountUsd,
          active: true,
          createdAt: stamp,
        };
        const newSwap: AnotherMarketSwap = {
          id: uid(),
          userId: uid2,
          handle,
          marketId: market.id,
          symbol: market.symbol,
          side,
          amountUsd,
          price: market.price,
          units,
          createdAt: stamp,
        };
        const nextPositions = [newPos, ...s.marketPositions];
        const nextSwaps = [newSwap, ...s.marketSwaps].slice(0, 250);
        const nextCatalog = s.marketServices.map((m) =>
          m.id === market.id
            ? {
                ...m,
                buys24h: side === "buy" ? m.buys24h + 1 : m.buys24h,
                sells24h: side === "sell" ? m.sells24h + 1 : m.sells24h,
                vol24h: m.vol24h + amountUsd,
                traders24h: m.traders24h + 1,
              }
            : m,
        );
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amountUsd } },
          marketPositions: nextPositions,
          marketSwaps: nextSwaps,
          marketServices: nextCatalog,
          transactions: [
            {
              id: uid(),
              userId: uid2,
              type: "trade",
              amount: -amountUsd,
              status: "approved",
              source: "Mirror Market",
              note: `${side.toUpperCase()} ${market.symbol} (${units.toFixed(4)} @ $${market.price.toLocaleString()})`,
              createdAt: stamp,
            },
            ...s.transactions,
          ],
        });
        cloudMirror.saveAnotherMarketActivity?.({ positions: nextPositions, swaps: nextSwaps, theses: s.marketTheses });
        return { ok: true, positionId: posId };
      },
      closeAnotherMarketPosition: (posId) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in", returned: 0, pnl: 0 };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE, returned: 0, pnl: 0 };
        const access = get().canAccessService("anotherMarket", uid2);
        if (!access.allowed) return { ok: false, error: access.reason, returned: 0, pnl: 0 };
        const pos = s.marketPositions.find((p) => p.id === posId && p.userId === uid2);
        if (!pos || !pos.active) return { ok: false, error: "Position not active", returned: 0, pnl: 0 };
        const w = s.wallets[pos.userId] ?? emptyWallet();
        const returned = Math.max(0, pos.currentValue);
        const pnl = returned - pos.amountUsd;
        const stamp = now();
        const nextPositions = s.marketPositions.map((p) =>
          p.id === posId ? { ...p, active: false, paused: false, closedAt: stamp } : p,
        );
        set({
          wallets: {
            ...s.wallets,
            [pos.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + Math.max(0, pnl) },
          },
          marketPositions: nextPositions,
          transactions: [
            {
              id: uid(),
              userId: pos.userId,
              type: "trade",
              amount: returned,
              status: "approved",
              source: "Mirror Market",
              note: `Closed ${pos.symbol} (${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)})`,
              createdAt: stamp,
            },
            ...s.transactions,
          ],
        });
        cloudMirror.saveAnotherMarketActivity?.({ positions: nextPositions, swaps: s.marketSwaps, theses: s.marketTheses });
        return { ok: true, returned, pnl };
      },
      pauseAnotherMarketPosition: (posId, paused) => {
        const s = get();
        const nextPositions = s.marketPositions.map((p) => (p.id === posId && p.active ? { ...p, paused } : p));
        set({ marketPositions: nextPositions });
        cloudMirror.saveAnotherMarketActivity?.({ positions: nextPositions, swaps: s.marketSwaps, theses: s.marketTheses });
      },
      adminAdjustAnotherMarketPnl: (posId, delta) => {
        const s = get();
        const nextPositions = s.marketPositions.map((p) =>
          p.id === posId ? { ...p, currentValue: Math.max(0, p.currentValue + delta) } : p,
        );
        set({ marketPositions: nextPositions });
        cloudMirror.saveAnotherMarketActivity?.({ positions: nextPositions, swaps: s.marketSwaps, theses: s.marketTheses });
      },
      adminCloseAnotherMarketPosition: (posId) => {
        const s = get();
        const pos = s.marketPositions.find((p) => p.id === posId && p.active);
        if (!pos) return;
        const w = s.wallets[pos.userId] ?? emptyWallet();
        const returned = Math.max(0, pos.currentValue);
        const pnl = returned - pos.amountUsd;
        const nw = { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + Math.max(0, pnl) };
        const nextPositions = s.marketPositions.map((p) =>
          p.id === posId ? { ...p, active: false, paused: false, closedAt: now() } : p,
        );
        set({
          wallets: { ...s.wallets, [pos.userId]: nw },
          marketPositions: nextPositions,
        });
        cloudMirror.adminWrite?.(pos.userId, nw, []);
        cloudMirror.saveAnotherMarketActivity?.({ positions: nextPositions, swaps: s.marketSwaps, theses: s.marketTheses });
      },
      postAnotherMarketThesis: (marketId, stance, body) => {
        const s = get();
        if (s.settings.mirrorThesisLocked) return { ok: false, error: "Thesis is locked by admin." };
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("anotherMarket", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const cleanBody = body.trim();
        if (!cleanBody) return { ok: false, error: "Write a thesis note first" };
        const market = s.marketServices.find((m) => m.id === marketId);
        if (!market) return { ok: false, error: "Market not found" };
        const handle = owner?.fullName ? owner.fullName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 18) : "member";
        const newThesis: AnotherMarketThesis = {
          id: uid(),
          userId: uid2,
          handle,
          marketId: market.id,
          symbol: market.symbol,
          stance,
          body: cleanBody.slice(0, 400),
          likes: 1,
          createdAt: now(),
        };
        const nextTheses = [newThesis, ...s.marketTheses].slice(0, 200);
        set({ marketTheses: nextTheses });
        cloudMirror.saveAnotherMarketActivity?.({ positions: s.marketPositions, swaps: s.marketSwaps, theses: nextTheses });
        return { ok: true };
      },
      likeAnotherMarketThesis: (thesisId) => {
        const s = get();
        const nextTheses = s.marketTheses.map((t) => (t.id === thesisId ? { ...t, likes: t.likes + 1 } : t));
        set({ marketTheses: nextTheses });
        cloudMirror.saveAnotherMarketActivity?.({ positions: s.marketPositions, swaps: s.marketSwaps, theses: nextTheses });
      },
      toggleFollowMarketTrader: (traderId) => {
        const s = get();
        const uid2 = s.currentUserId;
        if (!uid2) return;
        const nextTraders = sanitizeMarketTraders(s.marketTraders).map((tr) => {
          if (tr.id !== traderId) return tr;
          const isFollowing = tr.followedByUserIds.includes(uid2);
          return {
            ...tr,
            followers: Math.max(0, tr.followers + (isFollowing ? -1 : 1)),
            followedByUserIds: isFollowing
              ? tr.followedByUserIds.filter((id) => id !== uid2)
              : [...tr.followedByUserIds, uid2],
          };
        });
        set({ marketTraders: nextTraders });
      },
      tipMarketTrader: (traderId, amountUsd, note) => {
        const s = get();
        const uid2 = s.currentUserId;
        if (!uid2) return { ok: false, error: "Not signed in" };
        const owner = s.users.find((u) => u.id === uid2);
        if (owner?.restricted) return { ok: false, error: owner.restrictedReason?.trim() || ACCOUNT_RESTRICTED_MESSAGE };
        const access = get().canAccessService("anotherMarket", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        if (!(amountUsd > 0)) return { ok: false, error: "Enter a valid amount" };
        const w = s.wallets[uid2];
        if (!w || w.balance < amountUsd) return { ok: false, error: "Insufficient cash balance" };
        const trader = sanitizeMarketTraders(s.marketTraders).find((tr) => tr.id === traderId);
        if (!trader) return { ok: false, error: "Trader not found" };
        const stamp = now();
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amountUsd } },
          marketTraders: sanitizeMarketTraders(s.marketTraders).map((tr) =>
            tr.id === traderId
              ? { ...tr, equityValue: tr.equityValue + amountUsd, totalCash: tr.totalCash + amountUsd }
              : tr,
          ),
          transactions: [
            {
              id: uid(),
              userId: uid2,
              type: "transfer",
              amount: -amountUsd,
              status: "approved",
              source: "Mirror Market",
              note: `Sent $${amountUsd.toFixed(2)} to @${trader.handle}${note?.trim() ? ` · "${note.trim().slice(0, 80)}"` : ""}`,
              createdAt: stamp,
            },
            ...s.transactions,
          ],
        });
        return { ok: true };
      },
      pauseServiceItem: (kind, id, paused) => {
        const s = get();
        if (kind === "bot") {
          const item = s.botActivations.find((x) => x.id === id);
          if (!item || !item.active) return;
          set({ botActivations: s.botActivations.map((x) => (x.id === id ? { ...x, paused } : x)) });
          cloudMirror.manageServiceConnection?.({ action: paused ? "pause" : "resume", userId: item.userId, kind: "bot", refId: item.botId, startedAt: item.activatedAt });
          return;
        }
        if (kind === "copy") {
          const item = s.copyPositions.find((x) => x.id === id);
          if (!item || !item.active) return;
          set({ copyPositions: s.copyPositions.map((x) => (x.id === id ? { ...x, paused } : x)) });
          cloudMirror.manageServiceConnection?.({ action: paused ? "pause" : "resume", userId: item.userId, kind: "copy", refId: item.traderId, startedAt: item.startedAt });
          return;
        }
        if (kind === "mining") {
          const item = s.miningContracts.find((x) => x.id === id);
          if (!item || !item.active) return;
          set({ miningContracts: s.miningContracts.map((x) => (x.id === id ? { ...x, paused } : x)) });
          cloudMirror.manageServiceConnection?.({ action: paused ? "pause" : "resume", userId: item.userId, kind: "mining", refId: item.planId, startedAt: item.startedAt });
          return;
        }
        if (kind === "investment") {
          const item = s.investments.find((x) => x.id === id);
          if (!item || !item.active) return;
          set({ investments: s.investments.map((x) => (x.id === id ? { ...x, paused } : x)) });
          cloudMirror.manageServiceConnection?.({ action: paused ? "pause" : "resume", userId: item.userId, kind: "investment", refId: item.planId, startedAt: item.startedAt });
          return;
        }
        const item = s.signalSubs.find((x) => x.id === id);
        if (!item || !item.active) return;
        set({ signalSubs: s.signalSubs.map((x) => (x.id === id ? { ...x, paused } : x)) });
        cloudMirror.manageServiceConnection?.({ action: paused ? "pause" : "resume", userId: item.userId, kind: "signal", refId: item.signalId, startedAt: item.startedAt });
      },
      disconnectServiceItem: (kind, id) => {
        const s = get();
        if (kind === "bot") {
          const item = s.botActivations.find((x) => x.id === id);
          if (!item || !item.active) return;
          const w = s.wallets[item.userId] ?? emptyWallet();
          const nw = { ...w, balance: w.balance + item.invested + item.earnings, totalProfit: w.totalProfit + item.earnings };
          set({
            wallets: { ...s.wallets, [item.userId]: nw },
            botActivations: s.botActivations.map((x) => (x.id === id ? { ...x, active: false, paused: false } : x)),
          });
          cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({ action: "disconnect", userId: item.userId, kind: "bot", refId: item.botId, startedAt: item.activatedAt });
          return;
        }
        if (kind === "copy") {
          const item = s.copyPositions.find((x) => x.id === id);
          if (!item || !item.active) return;
          const w = s.wallets[item.userId] ?? emptyWallet();
          const gain = item.currentValue - item.invested;
          const nw = { ...w, balance: w.balance + item.currentValue, totalProfit: w.totalProfit + Math.max(0, gain) };
          set({
            wallets: { ...s.wallets, [item.userId]: nw },
            copyPositions: s.copyPositions.map((x) => (x.id === id ? { ...x, active: false, paused: false } : x)),
          });
          cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({ action: "disconnect", userId: item.userId, kind: "copy", refId: item.traderId, startedAt: item.startedAt });
          return;
        }
        if (kind === "mining") {
          const item = s.miningContracts.find((x) => x.id === id);
          if (!item || !item.active) return;
          const w = s.wallets[item.userId] ?? emptyWallet();
          const nw = { ...w, balance: w.balance + item.invested + item.mined, totalProfit: w.totalProfit + item.mined };
          set({
            wallets: { ...s.wallets, [item.userId]: nw },
            miningContracts: s.miningContracts.map((x) => (x.id === id ? { ...x, active: false, paused: false } : x)),
          });
          cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({ action: "disconnect", userId: item.userId, kind: "mining", refId: item.planId, startedAt: item.startedAt });
          return;
        }
        if (kind === "investment") {
          const item = s.investments.find((x) => x.id === id);
          if (!item || !item.active) return;
          const w = s.wallets[item.userId] ?? emptyWallet();
          const nw = { ...w, balance: w.balance + item.amount + item.earnings, totalProfit: w.totalProfit + item.earnings };
          set({
            wallets: { ...s.wallets, [item.userId]: nw },
            investments: s.investments.map((x) => (x.id === id ? { ...x, active: false, paused: false } : x)),
          });
          cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({ action: "disconnect", userId: item.userId, kind: "investment", refId: item.planId, startedAt: item.startedAt });
          return;
        }
        const item = s.signalSubs.find((x) => x.id === id);
        if (!item || !item.active) return;
        set({ signalSubs: s.signalSubs.map((x) => (x.id === id ? { ...x, active: false, paused: false } : x)) });
        cloudMirror.manageServiceConnection?.({ action: "disconnect", userId: item.userId, kind: "signal", refId: item.signalId, startedAt: item.startedAt });
      },
      reconnectServiceItem: (kind, id) => {
        const s = get();
        if (kind === "bot") {
          const item = s.botActivations.find((x) => x.id === id);
          if (!item) return { ok: false, error: "Service record not found" };
          if (item.active) return { ok: false, error: "Service is already active" };
          const w = s.wallets[item.userId] ?? emptyWallet();
          const debited = w.balance >= item.invested ? item.invested : 0;
          const nw = debited > 0 ? { ...w, balance: w.balance - debited } : w;
          set({
            wallets: debited > 0 ? { ...s.wallets, [item.userId]: nw } : s.wallets,
            botActivations: s.botActivations.map((x) =>
              x.id === id ? { ...x, active: true, paused: false, earnings: 0 } : x,
            ),
          });
          if (debited > 0) cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({
            action: "reconnect",
            userId: item.userId,
            kind: "bot",
            refId: item.botId,
            startedAt: item.activatedAt,
          });
          return { ok: true, debited };
        }
        if (kind === "copy") {
          const item = s.copyPositions.find((x) => x.id === id);
          if (!item) return { ok: false, error: "Service record not found" };
          if (item.active) return { ok: false, error: "Service is already active" };
          const w = s.wallets[item.userId] ?? emptyWallet();
          const debited = w.balance >= item.invested ? item.invested : 0;
          const nw = debited > 0 ? { ...w, balance: w.balance - debited } : w;
          set({
            wallets: debited > 0 ? { ...s.wallets, [item.userId]: nw } : s.wallets,
            copyPositions: s.copyPositions.map((x) =>
              x.id === id ? { ...x, active: true, paused: false, currentValue: x.invested } : x,
            ),
          });
          if (debited > 0) cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({
            action: "reconnect",
            userId: item.userId,
            kind: "copy",
            refId: item.traderId,
            startedAt: item.startedAt,
          });
          return { ok: true, debited };
        }
        if (kind === "mining") {
          const item = s.miningContracts.find((x) => x.id === id);
          if (!item) return { ok: false, error: "Service record not found" };
          if (item.active) return { ok: false, error: "Service is already active" };
          const w = s.wallets[item.userId] ?? emptyWallet();
          const debited = w.balance >= item.invested ? item.invested : 0;
          const nw = debited > 0 ? { ...w, balance: w.balance - debited } : w;
          set({
            wallets: debited > 0 ? { ...s.wallets, [item.userId]: nw } : s.wallets,
            miningContracts: s.miningContracts.map((x) =>
              x.id === id ? { ...x, active: true, paused: false, mined: 0 } : x,
            ),
          });
          if (debited > 0) cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({
            action: "reconnect",
            userId: item.userId,
            kind: "mining",
            refId: item.planId,
            startedAt: item.startedAt,
          });
          return { ok: true, debited };
        }
        if (kind === "investment") {
          const item = s.investments.find((x) => x.id === id);
          if (!item) return { ok: false, error: "Service record not found" };
          if (item.active) return { ok: false, error: "Service is already active" };
          const w = s.wallets[item.userId] ?? emptyWallet();
          const debited = w.balance >= item.amount ? item.amount : 0;
          const nw = debited > 0 ? { ...w, balance: w.balance - debited } : w;
          set({
            wallets: debited > 0 ? { ...s.wallets, [item.userId]: nw } : s.wallets,
            investments: s.investments.map((x) =>
              x.id === id ? { ...x, active: true, paused: false, earnings: 0 } : x,
            ),
          });
          if (debited > 0) cloudMirror.adminWrite?.(item.userId, nw, []);
          cloudMirror.manageServiceConnection?.({
            action: "reconnect",
            userId: item.userId,
            kind: "investment",
            refId: item.planId,
            startedAt: item.startedAt,
          });
          return { ok: true, debited };
        }
        const item = s.signalSubs.find((x) => x.id === id);
        if (!item) return { ok: false, error: "Service record not found" };
        if (item.active) return { ok: false, error: "Service is already active" };
        set({
          signalSubs: s.signalSubs.map((x) =>
            x.id === id ? { ...x, active: true, paused: false } : x,
          ),
        });
        cloudMirror.manageServiceConnection?.({
          action: "reconnect",
          userId: item.userId,
          kind: "signal",
          refId: item.signalId,
          startedAt: item.startedAt,
        });
        return { ok: true, debited: 0 };
      },

      sendSupportMessage: ({ subject, body, name, email, channel, aiReply, chatId }) => {
        const s = get();
        const u = s.users.find((x) => x.id === s.currentUserId) ?? null;
        const senderName = (name ?? u?.fullName ?? "Guest").trim();
        const senderEmail = (email ?? u?.email ?? "").trim();
        if (!subject.trim() || !body.trim()) return { ok: false, error: "Subject and message are required" };
        if (!senderEmail) return { ok: false, error: "An email address is required" };
        const firstInChat = !chatId || !s.supportMessages.some((m) => m.chatId === chatId);
        const msgId = uid();
        const adminCfg = s.settings.adminNotifications;
        const adminAlerts = s.users
          .filter((a) => a.role === "admin")
          .map((a) => ({
            id: uid(), userId: a.id, title: `New ${channel === "chat" ? "live chat" : "support ticket"}`,
            body: `${senderName} (${senderEmail}): ${subject.trim()}`,
            read: false, createdAt: now(),
          }));
        set({
          supportMessages: [{
            id: msgId, userId: u?.id ?? null, name: senderName, email: senderEmail,
            subject: subject.trim().slice(0, 120), body: body.trim().slice(0, 2000),
            channel: channel ?? "ticket", aiReply: aiReply?.trim() || undefined, chatId,
            status: "open", createdAt: now(),
          }, ...s.supportMessages],
          notifications: [...adminAlerts, ...s.notifications],
        });
        if (adminCfg?.events?.support !== false) {
          notifyAdmin({
            event: "support",
            idKey: chatId ? `${chatId}-${msgId}` : msgId,
            title: `New support message — ${subject.trim().slice(0, 80)}`,
            message: `${senderName} (${senderEmail}) sent a ${channel === "chat" ? "live chat message" : "support ticket"}: ${body.trim().slice(0, 500)}`,
            rows: [
              { label: "From", value: `${senderName} (${senderEmail})` },
              { label: "Subject", value: subject.trim().slice(0, 120) },
              { label: "Channel", value: channel ?? "ticket" },
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
        void firstInChat; // member emails are only sent when an agent replies
        return { ok: true };
      },
      replySupportMessage: (id, reply) => {
        const s = get();
        const msg = s.supportMessages.find((m) => m.id === id);
        if (!msg) return;
        set({
          supportMessages: s.supportMessages.map((m) => m.id === id ? { ...m, reply, status: "answered" } : m),
          notifications: msg.userId
            ? [{ id: uid(), userId: msg.userId, title: `Support reply: ${msg.subject}`, body: reply, read: false, createdAt: now() }, ...s.notifications]
            : s.notifications,
        });
        if (msg.email) notifyEmail({ kind: "support_reply", idKey: `${id}-${reply.length}`, toEmail: msg.email, toName: msg.name, path: "/support", title: `Support reply: ${msg.subject}`.slice(0, 120), message: reply.slice(0, 2000) });
      },
      sendAdminEmail: ({ to, subject, body, template }) => {
        const s = get();
        const email = to.trim().toLowerCase();
        if (!email || !subject.trim() || !body.trim()) return { ok: false, error: "Recipient, subject and message are required" };
        const target = s.users.find((u) => u.email.toLowerCase() === email) ?? null;
        set({
          sentEmails: [{ id: uid(), to: email, userId: target?.id ?? null, subject: subject.trim(), body: body.trim(), template, createdAt: now() }, ...s.sentEmails],
          notifications: target
            ? [{ id: uid(), userId: target.id, title: subject.trim(), body: body.trim(), read: false, createdAt: now() }, ...s.notifications]
            : s.notifications,
        });
        return { ok: true };
      },
      deleteSentEmail: (id) => set({ sentEmails: get().sentEmails.filter((e) => e.id !== id) }),
      closeSupportChat: (chatId) => set({ supportMessages: get().supportMessages.map((m) => m.chatId === chatId ? { ...m, status: "closed" } : m) }),
      deleteSupportMessage: (id) => set({ supportMessages: get().supportMessages.filter((m) => m.id !== id) }),

      toggleWithdrawalMethod: (id) => set({ settings: { ...get().settings, withdrawalMethods: get().settings.withdrawalMethods.map((m) => m.id === id ? { ...m, active: !m.active } : m) } }),
      payLoanFee: (loanId) => {
        const s = get();
        const loan = s.loans.find((l) => l.id === loanId); if (!loan) return { ok: false, error: "Loan not found" };
        if (loan.feePaid) return { ok: false, error: "Fee already settled" };
        set({ loans: s.loans.map((l) => l.id === loanId ? { ...l, feePaid: true, feePaidAt: now() } : l) });
        notifyEmail({ kind: "loan_fee", idKey: loanId, path: "/loans", title: "Loan fee payment received", message: "We received your loan processing fee payment. It will be confirmed shortly.", rows: [{ label: "Loan", value: money(loan.amount) }, { label: "Fee", value: money(loan.fee) }] });
        return { ok: true };
      },

      submitKyc: (data) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const user = s.users.find((u) => u.id === uid2); if (!user) return { ok: false, error: "Not signed in" };
        if (!data.firstName.trim() || !data.lastName.trim()) return { ok: false, error: "First and last name are required" };
        if (!data.selfie || !data.idImage) return { ok: false, error: "Both a selfie and a government-issued ID are required" };

        // Identity decisions belong to an authorised admin reviewer; the browser
        // must never auto-verify a document or claim to perform facial matching.
        const note = "Submitted for administrator review.";
        const sub: KycSubmission = { ...data, status: "pending", autoNote: note, submittedAt: now() };
        const adminCfg = s.settings.adminNotifications;
        const adminAlerts = s.users
          .filter((a) => a.role === "admin")
          .map((a) => ({
            id: uid(), userId: a.id, title: "New KYC verification submitted",
            body: `${user.fullName} (${user.email}) submitted KYC verification documents.`,
            read: false, createdAt: now(),
          }));
        set({
          kyc: { ...s.kyc, [uid2]: sub },
          users: s.users.map((u) => u.id === uid2 ? { ...u, verified: false } : u),
          notifications: [...adminAlerts, ...s.notifications],
        });
        if (adminCfg?.events?.kyc !== false) {
          notifyAdmin({
            event: "kyc",
            idKey: `${uid2}-${sub.submittedAt}`,
            title: `New KYC verification submitted — ${user.fullName}`,
            message: `${user.fullName} (${user.email}) submitted identity verification for review.`,
            rows: [
              { label: "Member", value: `${user.fullName} (${user.email})` },
              { label: "Name on ID", value: `${data.firstName} ${data.lastName}`.trim() },
              ...(data.docType ? [{ label: "Document", value: data.docType }] : []),
            ],
            path: "/admin",
            fallbackEmail: adminCfg?.email || undefined,
          });
        }
        return { ok: true, auto: false, note };
      },
      setKycStatus: (userId, status) => {
        const s = get();
        const prev = s.kyc[userId] ?? { status: "none" as const };
        set({
          kyc: { ...s.kyc, [userId]: { ...prev, status } },
          users: s.users.map((u) => u.id === userId ? { ...u, verified: status === "verified" } : u),
        });
      },
      /** Admin: revoke a verification so the user has to complete KYC again. */
      revokeKyc: (userId) => {
        const s = get();
        const next = { ...s.kyc };
        delete next[userId];
        set({
          kyc: next,
          users: s.users.map((u) => u.id === userId ? { ...u, verified: false } : u),
          notifications: [
            { id: uid(), userId, title: "Verification revoked", body: "Your identity verification was reset. Please complete KYC again to keep withdrawals unlocked.", read: false, createdAt: now() },
            ...s.notifications,
          ],
        });
      },
      deleteKyc: (userId) => {
        const s = get();
        const next = { ...s.kyc };
        delete next[userId];
        set({ kyc: next, users: s.users.map((u) => u.id === userId ? { ...u, verified: false } : u) });
      },



      requestSignupCode: (email) => {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        set({ signupCodes: { ...get().signupCodes, [email.trim().toLowerCase()]: code } });
        return code;
      },
      requestPasswordReset: (email) => {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        set({ resetCodes: { ...get().resetCodes, [email.trim().toLowerCase()]: code } });
        return code;
      },
      resetPassword: (email, code, newPassword) => {
        const s = get();
        const key = email.trim().toLowerCase();
        const expected = s.resetCodes[key];
        if (!expected || code.trim() !== expected) return { ok: false, error: "Invalid or expired reset code" };
        const existing = s.users.find((u) => u.email.toLowerCase() === key);
        if (existing) {
          set({
            users: s.users.map((u) => u.id === existing.id ? { ...u, password: newPassword } : u),
            currentUserId: existing.id,
            resetCodes: { ...s.resetCodes, [key]: "" },
          });
          return { ok: true, created: false };
        }
        const id = uid();
        const name = key.split("@")[0]!.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        const u: User = { id, fullName: name, email: key, password: newPassword, role: "user", suspended: false, verified: false, twoFA: false, referralCode: refCode(), referredBy: null, createdAt: now() };
        set({
          users: [...s.users, u],
          wallets: { ...s.wallets, [id]: { ...emptyWallet(), bonus: 50 } },
          currentUserId: id,
          resetCodes: { ...s.resetCodes, [key]: "" },
        });
        return { ok: true, created: true };
      },
      updateProfile: (data) => {
        cloudMirror.saveProfile?.({ fullName: data.fullName, phone: data.phone, twoFA: data.twoFA });
        const s = get(); const uid2 = s.currentUserId; if (!uid2) return;
        set({ users: s.users.map((u) => u.id === uid2 ? { ...u, fullName: data.fullName ?? u.fullName, phone: data.phone ?? u.phone, twoFA: data.twoFA ?? u.twoFA } : u) });
      },
      setAvatar: (dataUrl) => {
        const s = get(); const uid2 = s.currentUserId; if (!uid2) return;
        set({ users: s.users.map((u) => u.id === uid2 ? { ...u, avatar: dataUrl } : u) });
      },

      tick: (opts) => {
        const s = get();
        const forceMirror = !!opts?.forceMirror;
        // weekly organic growth of public subscriber/investor counters
        const weekMs = 7 * 24 * 60 * 60 * 1000;
        const growth: { bots?: Bot[]; miningPlans?: MiningPlan[]; investmentPlans?: InvestmentPlan[]; settings?: typeof s.settings } = {};
        if (Date.now() - (s.settings.lastGrowthAt ?? 0) > weekMs) {
          const bump = (n?: number) => Math.max(0, Math.round((n ?? 0) * (1.01 + Math.random() * 0.03)) + Math.floor(Math.random() * 12));
          growth.bots = s.bots.map((b) => ({ ...b, users: bump(b.users) }));
          growth.miningPlans = s.miningPlans.map((p) => ({ ...p, users: bump(p.users) }));
          growth.investmentPlans = s.investmentPlans.map((p) => ({ ...p, investors: bump(p.investors) }));
          growth.settings = { ...s.settings, lastGrowthAt: Date.now() };
        }
        // simulate bot earnings + copy position drift (paused contracts remain frozen)
        const newActivations = s.botActivations.map((a) => {
          if (!a.active || a.paused) return a;
          const bot = s.bots.find((b) => b.id === a.botId); if (!bot) return a;
          const daily = (a.invested * (bot.roi / 100)) / bot.durationDays;
          return { ...a, earnings: a.earnings + daily / 240 };
        });
        const newCopy = s.copyPositions.map((p) => {
          if (!p.active || p.paused) return p;
          const trader = s.traders.find((t) => t.id === p.traderId); if (!trader) return p;
          const drift = p.currentValue * ((Math.random() - 0.45) * 0.008);
          return { ...p, currentValue: Math.max(0, p.currentValue + drift) };
        });
        const newMining = s.miningContracts.map((c) => {
          if (!c.active || c.paused) return c;
          const plan = s.miningPlans.find((p) => p.id === c.planId); if (!plan) return c;
          return { ...c, mined: c.mined + (c.invested * (plan.dailyRoi / 100)) / 240 };
        });
        const newInvestments = s.investments.map((iv) => {
          if (!iv.active || iv.paused) return iv;
          const plan = s.investmentPlans.find((p) => p.id === iv.planId); if (!plan) return iv;
          const daily = (iv.amount * (plan.roi / 100)) / Math.max(1, plan.durationDays);
          return { ...iv, earnings: iv.earnings + daily / 240 };
        });
        // settle expired open trades
        const wallets = { ...s.wallets };
        const nowMs = Date.now();
        const newTrades = s.trades.map((t) => {
          if (t.status !== "open" || !t.expiresAt || new Date(t.expiresAt).getTime() > nowMs) return t;
          const { win, pnl } = tradeOutcome(t);
          const w = wallets[t.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
          wallets[t.userId] = { ...w, balance: w.balance + t.amount + pnl, totalProfit: w.totalProfit + Math.max(0, pnl) };
          return { ...t, pnl, status: (win ? "win" : "loss") as Trade["status"] };
        });

        const randRange = (minMs: number, maxMs: number) => minMs + Math.round(Math.random() * (maxMs - minMs));
        const curSettings = growth.settings ?? s.settings;
        const schedulePatch: Partial<typeof s.settings> = {};

        // Initialize randomized cooldowns on first run so Mirror Market never spams updates/swaps immediately
        const curNextUpdateAt = curSettings.nextMirrorUpdateAt ?? 0;
        const curNextSwapAt = curSettings.nextMirrorSwapAt ?? 0;
        const curNextCoinAt = curSettings.nextMirrorCoinAddAt ?? 0;
        const curNextTraderAt = curSettings.nextMirrorTraderAddAt ?? 0;

        if (!curNextUpdateAt) schedulePatch.nextMirrorUpdateAt = nowMs + randRange(16_000, 42_000);
        if (!curNextSwapAt) schedulePatch.nextMirrorSwapAt = nowMs + randRange(2 * 3_600_000, 5 * 3_600_000);
        if (!curNextCoinAt) schedulePatch.nextMirrorCoinAddAt = nowMs + randRange(5 * 60_000, 14 * 60_000);
        if (!curNextTraderAt) schedulePatch.nextMirrorTraderAddAt = nowMs + randRange(3 * 60_000, 9 * 60_000);

        const dueMirrorUpdate = forceMirror || (curNextUpdateAt > 0 && nowMs >= curNextUpdateAt);
        const dueMirrorSwap = curNextSwapAt > 0 && nowMs >= curNextSwapAt;
        const dueMirrorCoinAdd = curNextCoinAt > 0 && nowMs >= curNextCoinAt;
        const dueMirrorTraderAdd = curNextTraderAt > 0 && nowMs >= curNextTraderAt;

        let newMarketServices = sanitizeMarketServices(s.marketServices);
        let newMarketSwaps = sanitizeMarketSwaps(s.marketSwaps);
        let newMarketTraders = sanitizeMarketTraders(s.marketTraders);
        let newMarketClans = sanitizeMarketClans(s.marketClans);

        if (dueMirrorUpdate) {
          schedulePatch.nextMirrorUpdateAt = nowMs + randRange(18_000, 52_000);

          // Organic random subset market nudges (up & down, subtle & realistic)
          newMarketServices = newMarketServices.map((m) => {
            if (!m.active || Math.random() > 0.42) return m;
            const volFactor = m.mcap < 10_000_000 ? 0.016 : 0.007;
            const step = (Math.random() - 0.495) * volFactor;
            const curPrice = Math.max(1e-7, finiteOr(m.price, 1));
            const nextPrice = Math.max(1e-7, curPrice * (1 + step));
            const ratio = nextPrice / curPrice;
            const addBuy = Math.random() > 0.78 ? 1 : 0;
            const addSell = Math.random() > 0.8 ? 1 : 0;
            const volPulse = (addBuy + addSell) * (m.mcap < 5_000_000 ? 420 : 2800);
            const holderDelta = Math.random() > 0.86 ? 1 : Math.random() < 0.08 && m.holders > 120 ? -1 : 0;
            return {
              ...m,
              price: nextPrice,
              mcap: Math.max(1000, Math.round(finiteOr(m.mcap, 10_000_000) * ratio)),
              holders: Math.max(100, finiteOr(m.holders, 500) + holderDelta),
              vol24h: Math.round(finiteOr(m.vol24h, 50_000) + volPulse),
              buys24h: finiteOr(m.buys24h, 0) + addBuy,
              sells24h: finiteOr(m.sells24h, 0) + addSell,
              traders24h: finiteOr(m.traders24h, 0) + (addBuy > 0 && Math.random() > 0.5 ? 1 : 0),
              pct5m: Number((finiteOr(m.pct5m, 0) + step * 100 * 0.5).toFixed(2)),
              pct1h: Number((finiteOr(m.pct1h, 0) + step * 100 * 0.3).toFixed(2)),
              pct24h: Number((finiteOr(m.pct24h, 0) + step * 100 * 0.2).toFixed(2)),
            };
          });
        }

        // Auto-add an unseen unknown coin/memecoin/perp on a randomized multi-minute schedule (never constant)
        if (dueMirrorCoinAdd) {
          schedulePatch.nextMirrorCoinAddAt = nowMs + randRange(6 * 60_000, 18 * 60_000);
          const existingSyms = new Set(newMarketServices.map((m) => m.symbol.toUpperCase()));
          const basePrefix = pick(OBSCURE_PREFIXES);
          const symBase = `${basePrefix}${Math.floor(10 + Math.random() * 89)}`;
          const cats: MarketServiceCategory[] = ["Trending", "Memes", "AI", "Majors", "Perps"];
          const cat = pick(cats);
          const kind: "token" | "perp" = cat === "Perps" ? "perp" : "token";
          const sym = kind === "perp" ? `${symBase}-PERP` : symBase;
          if (!existingSyms.has(sym)) {
            const chain: MarketServiceItem["chain"] = kind === "perp" ? "HYPER" : pick(["SOL", "BASE", "ETH", "BTC"]);
            const mcap = Math.round(85_000 + Math.random() * 1_950_000);
            const price = Number((0.00008 + Math.random() * 0.0085).toFixed(6));
            const spawned: MarketServiceItem = {
              id: `am-live-${uid()}`,
              symbol: sym,
              name: `${basePrefix.charAt(0) + basePrefix.slice(1).toLowerCase()} ${cat === "AI" ? "AI" : kind === "perp" ? "Perp" : "Coin"}`,
              pair: kind === "perp" ? sym : `${sym}/${chain === "SOL" ? "SOL" : "USDC"}`,
              chain,
              kind,
              category: cat,
              price,
              pct5m: Number(((Math.random() - 0.35) * 8).toFixed(2)),
              pct1h: Number(((Math.random() - 0.3) * 26).toFixed(2)),
              pct6h: Number(((Math.random() - 0.25) * 58).toFixed(2)),
              pct24h: Number(((Math.random() - 0.2) * 145).toFixed(2)),
              mcap,
              liquidity: Math.round(mcap * 0.14),
              vol24h: Math.round(mcap * (0.45 + Math.random() * 1.1)),
              holders: Math.round(320 + Math.random() * 2400),
              buys24h: Math.round(450 + Math.random() * 2800),
              sells24h: Math.round(210 + Math.random() * 1400),
              traders24h: Math.round(180 + Math.random() * 1200),
              contractAddress: `${symBase.toLowerCase().slice(0, 4)}...${uid().slice(0, 4)}`,
              description: `Freshly launched ${cat.toLowerCase()} ${kind === "perp" ? "perpetual pair" : "micro-cap coin"} discovered on Mirror Market.`,
              dailyYieldPct: Number((1.8 + Math.random() * 1.9).toFixed(2)),
              ...(kind === "perp" ? { maxLeverage: pick([10, 15, 25]) } : {}),
              active: true,
              isNew: true,
              launchedAt: now(),
            };
            newMarketServices = [spawned, ...newMarketServices];
            if (newMarketServices.length > 56) {
              for (let k = newMarketServices.length - 1; k > 10; k--) {
                if (newMarketServices[k]?.id.startsWith("am-live-")) {
                  newMarketServices.splice(k, 1);
                  break;
                }
              }
            }
          }
        }

        const activePool = newMarketServices.filter((m) => m.active);
        const liveTradeActorIds = new Set<string>();

        // Organic swaps happen hours apart (2 to 5 hours random cadence, NEVER every few seconds), strictly for leaderboard traders
        if (dueMirrorSwap && activePool.length > 0 && newMarketTraders.length > 0) {
          schedulePatch.nextMirrorSwapAt = nowMs + randRange(2 * 3_600_000, 5 * 3_600_000);
          const pickedMkt = pick(activePool);
          const pickedTrader = pick(newMarketTraders);
          const side: "buy" | "sell" = Math.random() > 0.42 ? "buy" : "sell";
          const amountUsd = Math.round(120 + Math.random() * (pickedMkt.mcap < 5_000_000 ? 6400 : 28000));
          const liveSwap: AnotherMarketSwap = {
            id: `sw-${uid()}`,
            userId: pickedTrader.id,
            handle: pickedTrader.handle,
            marketId: pickedMkt.id,
            symbol: pickedMkt.symbol,
            side,
            amountUsd,
            price: pickedMkt.price,
            units: amountUsd / Math.max(1e-9, pickedMkt.price),
            createdAt: now(),
          };
          newMarketSwaps = [liveSwap, ...newMarketSwaps].slice(0, 180);
          liveTradeActorIds.add(pickedTrader.id);
        }

        if (dueMirrorUpdate || liveTradeActorIds.size > 0) {
          // Organic PnL/equity nudges on a random subset of traders, tradesCount only when a real swap occurs, and gradual follower growth
          newMarketTraders = newMarketTraders.map((tr) => {
            const isActor = liveTradeActorIds.has(tr.id);
            const nudgeThisCycle = dueMirrorUpdate && Math.random() < 0.45;
            if (!isActor && !nudgeThisCycle) return tr;

            const swingScale = Math.random() > 0.85 ? 0.016 : 0.0045;
            const delta = nudgeThisCycle
              ? (Math.random() - 0.485) * Math.max(160, tr.equityValue * swingScale)
              : 0;
            const nextEq = Math.max(350, tr.equityValue + delta);
            const nextSeries = nudgeThisCycle
              ? [...tr.equitySeries.slice(-15), Number(nextEq.toFixed(2))]
              : tr.equitySeries;

            const followerStep = !nudgeThisCycle
              ? 0
              : tr.followers < 40
                ? (Math.random() > 0.7 ? 1 : 0)
                : Math.random() > 0.74
                  ? Math.floor(1 + Math.random() * 2)
                  : Math.random() < 0.1 && tr.followers > 20
                    ? -1
                    : 0;
            const followingStep = !nudgeThisCycle
              ? 0
              : tr.following < 25
                ? (Math.random() > 0.78 ? 1 : 0)
                : Math.random() > 0.9
                  ? 1
                  : 0;
            const mutualStep =
              nudgeThisCycle && tr.followers >= 2 && tr.following >= 2 && tr.mutuals < 18 && Math.random() > 0.94
                ? 1
                : 0;

            return {
              ...tr,
              pnl24h: Number((tr.pnl24h + delta).toFixed(2)),
              pnl7d: Number((tr.pnl7d + delta).toFixed(2)),
              pnl30d: Number((tr.pnl30d + delta).toFixed(2)),
              pnlAll: Number((tr.pnlAll + delta).toFixed(2)),
              equityValue: Number(nextEq.toFixed(2)),
              tradesCount: tr.tradesCount + (isActor ? 1 : 0),
              followers: Math.max(0, tr.followers + followerStep),
              following: Math.max(0, tr.following + followingStep),
              mutuals: Math.max(0, tr.mutuals + mutualStep),
              equitySeries: nextSeries,
            };
          });
        }

        // Auto-add new traders starting WITHOUT followers on a randomized multi-minute schedule
        if (dueMirrorTraderAdd && activePool.length > 0) {
          schedulePatch.nextMirrorTraderAddAt = nowMs + randRange(3 * 60_000, 10 * 60_000);
          const usedHandles = new Set(newMarketTraders.map((t) => t.handle.toLowerCase()));
          const candidateHandle = `${pick(TRADER_HANDLES)}_${Math.floor(10 + Math.random() * 899)}`;
          if (!usedHandles.has(candidateHandle.toLowerCase())) {
            const topAsset = pick(activePool);
            const secondAsset = pick(activePool);
            const baseEq = Math.round(14_000 + Math.random() * 145_000);
            const pnl24 = Number((900 + Math.random() * 44_000).toFixed(2));
            const clan = pick(seedMarketClans);
            const usedAvatars = new Set(newMarketTraders.map((t) => t.avatarId));
            const newTrader: MarketLeaderboardTrader = {
              id: `tr-live-${uid()}`,
              name: candidateHandle,
              handle: candidateHandle,
              avatarId: pickUniqueAvatarId(usedAvatars, newMarketTraders.length),
              avatarBg: pick(TRADER_GRADIENTS),
              avatarInitials: candidateHandle.slice(0, 2).toUpperCase(),
              bio: `hunting unseen ${topAsset.symbol} & fresh micro-caps live.`,
              clanId: clan.id,
              verified: Math.random() > 0.55,
              avgHoldLabel: `${Math.floor(1 + Math.random() * 14)}d ${Math.floor(1 + Math.random() * 20)}h avg. hold`,
              tradesCount: Math.floor(1 + Math.random() * 8),
              joinedLabel: "Joined Today",
              mutuals: 0,
              following: 0,
              followers: 0,
              pnl24h: pnl24,
              pnl7d: Number((pnl24 * 1.9).toFixed(2)),
              pnl30d: Number((pnl24 * 3.8).toFixed(2)),
              pnlAll: Number((pnl24 * 5.2).toFixed(2)),
              equityValue: baseEq,
              totalCash: Math.round(baseEq * 0.24),
              equitySeries: Array.from({ length: 12 }, (_, idx) =>
                Math.round(baseEq * (0.62 + (idx / 11) * 0.38 + (Math.random() - 0.4) * 0.06)),
              ),
              topTrades: [
                { marketId: topAsset.id, symbol: topAsset.symbol, pnlUsd: Number((pnl24 * 1.4).toFixed(2)), roiPct: Number((65 + Math.random() * 340).toFixed(2)) },
                { marketId: secondAsset.id, symbol: secondAsset.symbol, pnlUsd: Number((pnl24 * 0.72).toFixed(2)), roiPct: Number((35 + Math.random() * 160).toFixed(2)) },
              ],
              heldSymbols: [topAsset.symbol, secondAsset.symbol],
              followedByUserIds: [],
            };
            newMarketTraders = [newTrader, ...newMarketTraders];
            while (newMarketTraders.length > 48) {
              const dropIdx = newMarketTraders.findIndex(
                (t) =>
                  t.id !== newTrader.id &&
                  (t.id.startsWith("tr-live-") || t.id.startsWith("tr-gen-")) &&
                  t.followedByUserIds.length === 0 &&
                  t.followers > 5,
              );
              const fallbackIdx =
                dropIdx >= 0
                  ? dropIdx
                  : newMarketTraders.findIndex(
                      (t) =>
                        t.id !== newTrader.id &&
                        (t.id.startsWith("tr-live-") || t.id.startsWith("tr-gen-")) &&
                        t.followedByUserIds.length === 0,
                    );
              if (fallbackIdx >= 0) {
                newMarketTraders.splice(fallbackIdx, 1);
              } else {
                const lastLiveIdx = newMarketTraders.length - 1;
                if (newMarketTraders[lastLiveIdx]?.id === newTrader.id && lastLiveIdx > 0) {
                  newMarketTraders.splice(lastLiveIdx - 1, 1);
                } else {
                  newMarketTraders.pop();
                }
              }
            }
          }
        }

        if (dueMirrorUpdate || dueMirrorTraderAdd) {
          newMarketTraders = [...newMarketTraders].sort((a, b) => b.pnl24h - a.pnl24h);
          if (dueMirrorUpdate) {
            newMarketClans = newMarketClans.map((cl) => {
              if (Math.random() > 0.45) return cl;
              const clanDelta = (Math.random() - 0.46) * 900;
              return {
                ...cl,
                members: cl.members + (Math.random() > 0.94 ? 1 : 0),
                pnlUsd: Math.round(Math.max(15000, cl.pnlUsd + clanDelta)),
              };
            });
          }
        }

        const newMarketPositions = sanitizeMarketPositions(s.marketPositions).map((pos) => {
          if (!pos.active || pos.paused) return pos;
          const m = newMarketServices.find((x) => x.id === pos.marketId);
          if (!m) return pos;
          const entry = Math.max(1e-9, finiteOr(pos.entryPrice, m.price));
          const pctMove = (m.price - entry) / entry;
          const signedMove = pos.side === "buy" ? pctMove : -pctMove;
          const yieldTick = (finiteOr(pos.amountUsd, 0) * (finiteOr(m.dailyYieldPct, 1.5) / 100)) / 360;
          const nextVal = Math.max(0, finiteOr(pos.amountUsd, 0) * (1 + signedMove * Math.max(1, finiteOr(pos.leverage, 1))) + (finiteOr(pos.currentValue, pos.amountUsd) - finiteOr(pos.amountUsd, 0)) * 0.25 + yieldTick);
          return { ...pos, currentValue: Number.isFinite(nextVal) ? nextVal : pos.amountUsd };
        });

        const nextSettings =
          Object.keys(schedulePatch).length > 0 || growth.settings
            ? { ...curSettings, ...schedulePatch }
            : undefined;

        set({
          botActivations: newActivations,
          copyPositions: newCopy,
          miningContracts: newMining,
          investments: newInvestments,
          trades: newTrades,
          marketServices: newMarketServices,
          marketPositions: newMarketPositions,
          marketSwaps: newMarketSwaps,
          marketTraders: newMarketTraders,
          marketClans: newMarketClans,
          wallets,
          ...growth,
          ...(nextSettings ? { settings: nextSettings } : {}),
        });
      },
    }),
    {
      name: "vietai-store",
      version: 18,
      partialize: partializePersistedState,
      migrate: (persisted: any, version: number) => {
        if (!persisted) return persisted;
        if (version < 2) {
          const existing: Review[] = Array.isArray(persisted.reviews) ? persisted.reviews : [];
          const seen = new Set<string>();
          const seeded: Review[] = seedReviewData.map(([name, rating, title, body, sentiment, createdAt]) => ({
            id: uid(), userId: null, name, rating, title, body, sentiment, generated: false, published: true, createdAt,
          }));
          const merged = [...seeded, ...existing].filter((r) => {
            const k = r.name.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
          const plans: MiningPlan[] = Array.isArray(persisted.miningPlans) ? persisted.miningPlans : [];
          const planIds = new Set(plans.map((p) => p.id));
          persisted.miningPlans = [
            ...plans.map((p) => ({ ...p, kind: p.kind ?? "crypto", users: p.users ?? seedMiningPlans.find((x) => x.id === p.id)?.users ?? 1200 })),
            ...seedMiningPlans.filter((p) => !planIds.has(p.id)),
          ];
          persisted.bots = (Array.isArray(persisted.bots) ? persisted.bots : seedBots).map((b: Bot) => ({
            ...b, users: b.users ?? seedBots.find((x) => x.id === b.id)?.users ?? 3200,
          }));
          persisted.reviews = merged;
        }
        if (version < 3) {
          if (!Array.isArray(persisted.investmentPlans) || persisted.investmentPlans.length === 0) persisted.investmentPlans = seedInvestmentPlans;
          if (!Array.isArray(persisted.investments)) persisted.investments = [];
        }
        if (version < 4) {
          if (!persisted.settings) persisted.settings = { transferFeePct: 1.5, transferFeeFlat: 2 };
        }
        if (version < 5) {
          persisted.spinPrizes = Array.isArray(persisted.spinPrizes) && persisted.spinPrizes.length ? persisted.spinPrizes : seedSpinPrizes;
          persisted.spinWins = Array.isArray(persisted.spinWins) ? persisted.spinWins : [];
          persisted.loans = Array.isArray(persisted.loans) ? persisted.loans : [];
          persisted.cryptoWallets = persisted.cryptoWallets && typeof persisted.cryptoWallets === "object" ? persisted.cryptoWallets : {};
          persisted.cryptoTxs = Array.isArray(persisted.cryptoTxs) ? persisted.cryptoTxs : [];
          persisted.walletConnections = Array.isArray(persisted.walletConnections) ? persisted.walletConnections : [];
          persisted.kyc = persisted.kyc && typeof persisted.kyc === "object" ? persisted.kyc : {};
          persisted.signupCodes = {};
          persisted.resetCodes = {};
          const st = persisted.settings ?? {};
          persisted.settings = {
            transferFeePct: st.transferFeePct ?? 1.5,
            transferFeeFlat: st.transferFeeFlat ?? 2,
            depositFeePct: st.depositFeePct ?? 0, depositFeeFlat: st.depositFeeFlat ?? 0,
            withdrawFeePct: st.withdrawFeePct ?? 0, withdrawFeeFlat: st.withdrawFeeFlat ?? 0,
            loanFeePct: st.loanFeePct ?? 2,
            loanFeeFlat: st.loanFeeFlat ?? 10,
            loanDailyRatePct: st.loanDailyRatePct ?? 0.12,
            depositAddresses: Array.isArray(st.depositAddresses) && st.depositAddresses.length ? st.depositAddresses : [],
            addressCursor: st.addressCursor ?? 0,
          };
        }
        if (version < 6) {
          const st = persisted.settings ?? {};
          const addrs: any[] = Array.isArray(st.depositAddresses) ? st.depositAddresses : [];
          const upgraded = addrs.map((a) => ({
            ...a,
            network: a.network ?? (NETWORKS[a.coin]?.[0] ?? a.coin),
            label: a.label ?? `${a.coin} pool`,
            active: a.active ?? true,
          }));
          const have = new Set(upgraded.map((a) => a.address));
          persisted.settings = {
            ...st,
            depositAddresses: [...upgraded, ...([] as DepositAddress[]).filter((a) => !have.has(a.address))],
            paymentMethods: Array.isArray(st.paymentMethods) && st.paymentMethods.length ? st.paymentMethods : seedPaymentMethods,
            freeDailySpins: st.freeDailySpins ?? 3,
          };
          const mergeById = <T extends { id: string }>(existing: unknown, extra: T[]): T[] => {
            const list: T[] = Array.isArray(existing) ? (existing as T[]) : [];
            const ids = new Set(list.map((x) => x.id));
            return [...list, ...extra.filter((x) => !ids.has(x.id))];
          };
          persisted.bots = mergeById(persisted.bots, extraBots);
          persisted.signals = mergeById(persisted.signals, extraSignals);
          persisted.traders = mergeById(persisted.traders, extraTraders);
          persisted.miningPlans = mergeById(persisted.miningPlans, extraMiningPlans);
        }
        if (version < 7) {
          const st = persisted.settings ?? {};
          persisted.settings = {
            ...st,
            withdrawalMethods: Array.isArray(st.withdrawalMethods) && st.withdrawalMethods.length ? st.withdrawalMethods : seedWithdrawalMethods,
            cryptoWalletAddresses: Array.isArray(st.cryptoWalletAddresses) && st.cryptoWalletAddresses.length ? st.cryptoWalletAddresses : [],
            features: st.features ?? { cryptoWallet: true, spin: true },
          };
        }
        if (version < 8) {
          persisted.supportMessages = Array.isArray(persisted.supportMessages) ? persisted.supportMessages : [];
        }
        if (version < 9) {
          const usersList: User[] = Array.isArray(persisted.users) ? persisted.users : [];
          if (!usersList.some((u) => u.email.toLowerCase() === ownerUser.email)) {
            persisted.users = [...usersList, ownerUser];
            persisted.wallets = {
              ...(persisted.wallets ?? {}),
              [ownerId]: persisted.wallets?.[ownerId] ?? { balance: 10000, totalProfit: 0, totalDeposit: 10000, totalWithdrawal: 0, bonus: 50 },
            };
          }
        }
        if (version < 10) {
          const usersList: User[] = Array.isArray(persisted.users) ? persisted.users : [];
          const hasOwner = usersList.some((u) => u.email.toLowerCase() === ownerUser.email);
          persisted.users = hasOwner
            ? usersList.map((u) => u.email.toLowerCase() === ownerUser.email ? { ...u, password: "123456", role: "admin" as const, suspended: false, verified: true } : u)
            : [...usersList, ownerUser];
          persisted.wallets = {
            ...(persisted.wallets ?? {}),
            [ownerId]: persisted.wallets?.[ownerId] ?? { balance: 10000, totalProfit: 0, totalDeposit: 10000, totalWithdrawal: 0, bonus: 50 },
          };
        }
        if (version < 11) {
          const st = persisted.settings ?? {};
          persisted.settings = {
            ...st,
            adminNotifications: st.adminNotifications ?? DEFAULT_ADMIN_NOTIF_SETTINGS,
            contactEmail: st.contactEmail ?? "",
            contactPhone: st.contactPhone ?? "",
          };
        }
        if (version < 12) {
          persisted.impersonatorId = persisted.impersonatorId ?? null;
        }
        if (version < 17) {
          delete persisted.currentUserId;
          delete persisted.impersonatorId;
          const existing = sanitizeMarketServices(persisted.marketServices);
          const existingIds = new Set(existing.map((m) => m.id));
          const missingSeeds = seedMarketServices.filter((m) => !existingIds.has(m.id));
          persisted.marketServices = [...missingSeeds, ...existing];
          persisted.marketPositions = sanitizeMarketPositions(persisted.marketPositions);
          persisted.marketSwaps = sanitizeMarketSwaps(persisted.marketSwaps);
          persisted.marketTheses = sanitizeMarketTheses(persisted.marketTheses);
          persisted.marketClans = sanitizeMarketClans(persisted.marketClans);
          const existingTraders = sanitizeMarketTraders(persisted.marketTraders);
          const traderIds = new Set(existingTraders.map((t) => t.id));
          const missingTraders = seedMarketTraders.filter((t) => !traderIds.has(t.id));
          persisted.marketTraders = sanitizeMarketTraders([...existingTraders, ...missingTraders]);
        }
        if (version < 18) {
          const existingTraders = sanitizeMarketTraders(persisted.marketTraders);
          const traderIds = new Set(existingTraders.map((t) => t.id));
          const missingTraders = seedMarketTraders.filter((t) => !traderIds.has(t.id));
          persisted.marketTraders = sanitizeMarketTraders([...existingTraders, ...missingTraders]);
          if (persisted.settings && !persisted.settings.mirrorMarketName) {
            persisted.settings = { ...persisted.settings, mirrorMarketName: "Mirror Market" };
          }
        }
        return persisted;
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.currentUserId = null;
        state.impersonatorId = null;
        state.marketServices = sanitizeMarketServices(state.marketServices);
        state.marketPositions = sanitizeMarketPositions(state.marketPositions);
        state.marketSwaps = sanitizeMarketSwaps(state.marketSwaps);
        state.marketTheses = sanitizeMarketTheses(state.marketTheses);
        state.marketClans = sanitizeMarketClans(state.marketClans);
        const sanitizedTraders = sanitizeMarketTraders(state.marketTraders);
        if (sanitizedTraders.length < seedMarketTraders.length) {
          const existingIds = new Set(sanitizedTraders.map((t) => t.id));
          const missing = seedMarketTraders.filter((t) => !existingIds.has(t.id));
          state.marketTraders = sanitizeMarketTraders([...sanitizedTraders, ...missing]);
        } else {
          state.marketTraders = sanitizedTraders;
        }
        if (!state.settings.mirrorMarketName) {
          state.settings = { ...state.settings, mirrorMarketName: "Mirror Market" };
        }
      },
    }
  )
);