import { create } from "zustand";
import { cryptoRate } from "./currency";
import { notifyAdmin, notifyEmail, supportReceipt, usd as money, type AdminEventKind } from "./notify";
import { persist } from "zustand/middleware";
import { cloudMirror, isCloudId, type ServiceAccessKey } from "./cloud-bridge";
import { setSilentImpersonation } from "./session-guard";

export type { ServiceAccessKey };

export const ALL_SERVICE_KEYS: { key: ServiceAccessKey; label: string }[] = [
  { key: "aiBots", label: "AI Trading Bots" },
  { key: "copyTrading", label: "Copy Trading" },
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
  verified: boolean;
  twoFA: boolean;
  referralCode: string;
  referredBy?: string | null;
  createdAt: string;
  avatar?: string;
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
    auth: boolean;
    investments: boolean;
    trading: boolean;
    transfers: boolean;
    wallet: boolean;
    engagement: boolean;
  };
};

export const DEFAULT_ADMIN_NOTIF_SETTINGS: AdminNotificationSettings = {
  email: "",
  events: {
    deposit: true,
    withdrawal: true,
    kyc: true,
    support: true,
    loan: true,
    auth: true,
    investments: true,
    trading: true,
    transfers: true,
    wallet: true,
    engagement: true,
  },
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
  setVerified: (userId: string, v: boolean) => void;

  upsertBot: (bot: Bot) => void;
  deleteBot: (id: string) => void;
  upsertSignal: (s: Signal) => void;
  deleteSignal: (id: string) => void;
  upsertTrader: (t: Trader) => void;
  deleteTrader: (id: string) => void;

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

  tick: () => void;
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
  referredBy: null,
  createdAt: now(),
};

function makeAdminAlerts(
  users: User[],
  title: string,
  body: string,
): Notification[] {
  const stamp = now();
  return users
    .filter((a) => a.role === "admin")
    .map((a) => ({
      id: uid(),
      userId: a.id,
      title,
      body,
      read: false,
      createdAt: stamp,
    }));
}

function dispatchAdminActivity(
  s: { settings: { adminNotifications?: AdminNotificationSettings }; users: User[] },
  userId: string | null,
  event: AdminEventKind,
  title: string,
  message: string,
  rows: { label: string; value: string }[] = [],
  path = "/admin",
  idKey?: string,
) {
  const adminCfg = s.settings.adminNotifications;
  if (adminCfg?.events?.[event] === false) return;
  const actor = userId ? s.users.find((u) => u.id === userId) : undefined;
  const actorRows = actor
    ? [{ label: "Member", value: `${actor.fullName} (${actor.email})` }, ...rows]
    : rows;
  notifyAdmin({
    event,
    title,
    message,
    rows: actorRows,
    path,
    idKey: idKey ?? uid(),
    fallbackEmail: adminCfg?.email || undefined,
  });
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
        const adminAlerts = makeAdminAlerts(s.users, "New user registered", `${fullName} (${email}) created an account.`);
        set({
          users: [...s.users, u],
          wallets: { ...s.wallets, [id]: { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 50 } },
          currentUserId: id,
          notifications: [...adminAlerts, ...s.notifications, { id: uid(), userId: id, title: "Welcome!", body: "Your account has been created. Enjoy a $50 signup bonus.", read: false, createdAt: now() }],
        });
        dispatchAdminActivity(s, id, "auth", `New member registration — ${fullName}`, `${fullName} (${email}) joined VIET AI.`, [{ label: "Email", value: email }, ...(phone ? [{ label: "Phone", value: phone }] : [])], "/admin", id);
        return { ok: true };
      },
      login: (email, password) => {
        const s = get();
        const u = s.users.find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
        if (!u) return { ok: false, error: "Invalid credentials" };
        if (u.suspended) return { ok: false, error: "Account suspended" };
        set({ currentUserId: u.id });
        if (u.role !== "admin") {
          dispatchAdminActivity(s, u.id, "auth", `Member signed in — ${u.fullName}`, `${u.fullName} (${u.email}) signed into their dashboard.`, [], "/admin", `${u.id}-${Date.now()}`);
        }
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
        const w = s.wallets[uid2]; if (!w || w.balance < amount) return { ok: false, error: "Insufficient balance" };
        const tradeId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Trade placed: ${asset}`, `${side.toUpperCase()} ${money(amount)} (${leverage}x)`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amount } },
          trades: [{
            id: tradeId, userId: uid2, asset, side, amount, leverage, pnl: 0, status: "open",
            createdAt: now(), expiresAt: new Date(Date.now() + expirySec * 1000).toISOString(),
            ...(rule ? { auto: true, rule } : {}),
          }, ...s.trades],
          notifications: [...adminAlerts, ...s.notifications],
        });
        dispatchAdminActivity(s, uid2, "trading", `Trade opened — ${asset} (${side.toUpperCase()})`, `Placed ${money(amount)} at ${leverage}x leverage.`, [{ label: "Asset", value: asset }, { label: "Side", value: side.toUpperCase() }, { label: "Stake", value: money(amount) }, { label: "Leverage", value: `${leverage}x` }], "/admin", tradeId);
        return { ok: true };
      },
      closeTrade: (id) => {
        const s = get();
        const t = s.trades.find((x) => x.id === id);
        if (!t || t.status !== "open") return;
        const { win, pnl } = tradeOutcome(t);
        const w = s.wallets[t.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const adminAlerts = makeAdminAlerts(s.users, `Trade settled (${win ? "WIN" : "LOSS"}): ${t.asset}`, `PnL: ${pnl >= 0 ? "+" : ""}${money(pnl)}`);
        set({
          wallets: { ...s.wallets, [t.userId]: { ...w, balance: w.balance + t.amount + pnl, totalProfit: w.totalProfit + Math.max(0, pnl) } },
          trades: s.trades.map((x) => x.id === id ? { ...x, pnl, status: win ? "win" : "loss" } : x),
          notifications: [...adminAlerts, ...s.notifications],
        });
        dispatchAdminActivity(s, t.userId, "trading", `Trade settled — ${t.asset} (${win ? "Win" : "Loss"})`, `Stake ${money(t.amount)} settled with PnL ${pnl >= 0 ? "+" : ""}${money(pnl)}.`, [{ label: "Outcome", value: win ? "Win" : "Loss" }, { label: "PnL", value: money(pnl) }], "/admin", `close-${id}`);
      },
      activateBot: (botId, invest) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const access = get().canAccessService("aiBots", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const bot = s.bots.find((b) => b.id === botId); if (!bot) return { ok: false, error: "Bot not found" };
        if (invest < bot.minInvestment) return { ok: false, error: `Min investment $${bot.minInvestment}` };
        const w = s.wallets[uid2]; if (!w || w.balance < invest) return { ok: false, error: "Insufficient balance" };
        const limitErr = serviceLimitError(s, uid2); if (limitErr) return { ok: false, error: limitErr };
        const actId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `AI Bot activated: ${bot.name}`, `Capital allocated: ${money(invest)}`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - invest } },
          botActivations: [...s.botActivations, { id: actId, userId: uid2, botId, invested: invest, earnings: 0, active: true, activatedAt: now() }],
          notifications: [...adminAlerts, ...s.notifications],
        });
        cloudMirror.saveServiceConnection?.({ kind: "bot", botId, invested: invest, earnings: 0, active: true, activatedAt: now() });
        dispatchAdminActivity(s, uid2, "investments", `AI Bot activated — ${bot.name}`, `Member allocated ${money(invest)} to ${bot.name}.`, [{ label: "Bot", value: bot.name }, { label: "Invested", value: money(invest) }], "/admin", actId);
        return { ok: true };
      },
      deactivateBot: (activationId) => {
        const s = get();
        const a = s.botActivations.find((x) => x.id === activationId);
        if (!a || !a.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const bot = s.bots.find((b) => b.id === a.botId);
        const w = s.wallets[a.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const lock = get().serviceLockStatus("aiBots", a.activatedAt);
        const forfeitedProfit = lock.locked ? Math.max(0, a.earnings) : 0;
        const creditedEarnings = lock.locked ? 0 : a.earnings;
        const returned = a.invested + creditedEarnings;
        const adminAlerts = makeAdminAlerts(s.users, `AI Bot stopped: ${bot?.name ?? a.botId}`, `Returned ${money(returned)}${forfeitedProfit > 0 ? ` (forfeited ${money(forfeitedProfit)})` : ""}`);
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: a.userId,
              title: "AI Bot stopped before minimum lock period",
              body: `Stopped before completing ${lock.minDays} active day(s). Accrued profit (${money(forfeitedProfit)}) was forfeited and your ${money(a.invested)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...adminAlerts, ...s.notifications]
          : [...adminAlerts, ...s.notifications];
        set({
          wallets: { ...s.wallets, [a.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + creditedEarnings } },
          botActivations: s.botActivations.map((x) => x.id === activationId ? { ...x, active: false, paused: false, earnings: creditedEarnings } : x),
          notifications: notifs,
        });
        cloudMirror.saveServiceConnection?.({ kind: "bot", botId: a.botId, invested: a.invested, earnings: creditedEarnings, active: false, activatedAt: a.activatedAt });
        dispatchAdminActivity(s, a.userId, "investments", `AI Bot stopped — ${bot?.name ?? a.botId}`, `Returned ${money(returned)} to balance.`, [{ label: "Returned", value: money(returned) }], "/admin", `stop-${activationId}`);
        return { forfeited: lock.locked, returned, forfeitedProfit };
      },
      subscribeSignal: (signalId) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const access = get().canAccessService("signals", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const sig = s.signals.find((x) => x.id === signalId); if (!sig) return { ok: false, error: "Signal not found" };
        const w = s.wallets[uid2]; if (!w || w.balance < sig.price) return { ok: false, error: "Insufficient balance" };
        const subId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Signal subscribed: ${sig.name}`, `Fee paid: ${money(sig.price)}`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - sig.price } },
          signalSubs: [...s.signalSubs, { id: subId, userId: uid2, signalId, active: true, startedAt: now() }],
          notifications: [...adminAlerts, ...s.notifications],
        });
        dispatchAdminActivity(s, uid2, "investments", `Signal subscription — ${sig.name}`, `Member subscribed to ${sig.name} (${money(sig.price)}).`, [{ label: "Signal", value: sig.name }, { label: "Price", value: money(sig.price) }], "/admin", subId);
        return { ok: true };
      },
      unsubSignal: (subId) => {
        const s = get();
        const sub = s.signalSubs.find((x) => x.id === subId);
        set({ signalSubs: s.signalSubs.map((x) => x.id === subId ? { ...x, active: false, paused: false } : x) });
        if (sub) dispatchAdminActivity(s, sub.userId, "investments", "Signal unsubscribed", `Member unsubscribed from signal ${sub.signalId}.`, [], "/admin", `unsub-${subId}`);
      },

      startCopy: (traderId, invest) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return { ok: false, error: "Not signed in" };
        const access = get().canAccessService("copyTrading", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const w = s.wallets[uid2]; if (!w || w.balance < invest) return { ok: false, error: "Insufficient balance" };
        const limitErr = serviceLimitError(s, uid2); if (limitErr) return { ok: false, error: limitErr };
        const trader = s.traders.find((t) => t.id === traderId);
        const posId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Copy trading started: ${trader?.name ?? traderId}`, `Allocated ${money(invest)}`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - invest } },
          copyPositions: [...s.copyPositions, { id: posId, userId: uid2, traderId, invested: invest, currentValue: invest, active: true, startedAt: now() }],
          notifications: [...adminAlerts, ...s.notifications],
        });
        cloudMirror.saveServiceConnection?.({ kind: "copy", traderId, invested: invest, currentValue: invest, active: true, startedAt: now() });
        dispatchAdminActivity(s, uid2, "investments", `Copy trading started — ${trader?.name ?? traderId}`, `Member allocated ${money(invest)} to copy ${trader?.name ?? traderId}.`, [{ label: "Trader", value: trader?.name ?? traderId }, { label: "Invested", value: money(invest) }], "/admin", posId);
        return { ok: true };
      },
      stopCopy: (posId) => {
        const s = get();
        const p = s.copyPositions.find((x) => x.id === posId);
        if (!p || !p.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const trader = s.traders.find((t) => t.id === p.traderId);
        const w = s.wallets[p.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const lock = get().serviceLockStatus("copyTrading", p.startedAt);
        const gain = p.currentValue - p.invested;
        const forfeitedProfit = lock.locked ? Math.max(0, gain) : 0;
        const finalValue = lock.locked ? Math.min(p.invested, p.currentValue) : p.currentValue;
        const creditedGain = lock.locked ? 0 : Math.max(0, gain);
        const adminAlerts = makeAdminAlerts(s.users, `Copy position stopped: ${trader?.name ?? p.traderId}`, `Returned ${money(finalValue)}`);
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: p.userId,
              title: "Copy trading stopped before minimum lock period",
              body: `Stopped before completing ${lock.minDays} active day(s). Profit (${money(forfeitedProfit)}) was forfeited and your ${money(finalValue)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...adminAlerts, ...s.notifications]
          : [...adminAlerts, ...s.notifications];
        set({
          wallets: { ...s.wallets, [p.userId]: { ...w, balance: w.balance + finalValue, totalProfit: w.totalProfit + creditedGain } },
          copyPositions: s.copyPositions.map((x) => x.id === posId ? { ...x, active: false, paused: false, currentValue: finalValue } : x),
          notifications: notifs,
        });
        cloudMirror.saveServiceConnection?.({ kind: "copy", traderId: p.traderId, invested: p.invested, currentValue: finalValue, active: false, startedAt: p.startedAt });
        dispatchAdminActivity(s, p.userId, "investments", `Copy trading stopped — ${trader?.name ?? p.traderId}`, `Returned ${money(finalValue)} to balance.`, [{ label: "Returned", value: money(finalValue) }], "/admin", `stop-${posId}`);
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
        let nw = { ...w };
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
        const plan = s.miningPlans.find((p) => p.id === planId); if (!plan) return { ok: false, error: "Plan not found" };
        const svcKey: ServiceAccessKey = plan.kind === "gold" ? "goldMining" : "mining";
        const access = get().canAccessService(svcKey, uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        if (units < 1) return { ok: false, error: "Minimum 1 unit" };
        const cost = plan.pricePerUnit * units;
        const w = s.wallets[uid2]; if (!w || w.balance < cost) return { ok: false, error: "Insufficient balance" };
        const limitErr = serviceLimitError(s, uid2); if (limitErr) return { ok: false, error: limitErr };
        const cid = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Mining started: ${plan.name}`, `${units} unit(s) · ${money(cost)}`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - cost } },
          miningContracts: [...s.miningContracts, { id: cid, userId: uid2, planId, units, invested: cost, mined: 0, active: true, startedAt: now() }],
          notifications: [...adminAlerts, ...s.notifications],
        });
        cloudMirror.saveServiceConnection?.({ kind: "mining", planId, units, invested: cost, mined: 0, active: true, startedAt: now() });
        dispatchAdminActivity(s, uid2, "investments", `Mining started — ${plan.name}`, `Purchased ${units} unit(s) for ${money(cost)}.`, [{ label: "Plan", value: plan.name }, { label: "Units", value: String(units) }, { label: "Cost", value: money(cost) }], "/admin", cid);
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
        const adminAlerts = makeAdminAlerts(s.users, `Mining stopped: ${plan?.name ?? c.planId}`, `Returned ${money(returned)}`);
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: c.userId,
              title: `${plan?.kind === "gold" ? "Gold mining" : "Cloud mining"} stopped early`,
              body: `Stopped before completing ${lock.minDays} active day(s). Earned profit (${money(forfeitedProfit)}) was forfeited and your ${money(c.invested)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...adminAlerts, ...s.notifications]
          : [...adminAlerts, ...s.notifications];
        set({
          wallets: { ...s.wallets, [c.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + creditedMined } },
          miningContracts: s.miningContracts.map((x) => x.id === contractId ? { ...x, active: false, paused: false, mined: creditedMined } : x),
          notifications: notifs,
        });
        cloudMirror.saveServiceConnection?.({ kind: "mining", planId: c.planId, units: c.units, invested: c.invested, mined: creditedMined, active: false, startedAt: c.startedAt });
        dispatchAdminActivity(s, c.userId, "investments", `Mining stopped — ${plan?.name ?? c.planId}`, `Returned ${money(returned)} to balance.`, [{ label: "Returned", value: money(returned) }], "/admin", `stop-${contractId}`);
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
        const access = get().canAccessService("investmentPlans", uid2);
        if (!access.allowed) return { ok: false, error: access.reason };
        const plan = s.investmentPlans.find((p) => p.id === planId); if (!plan) return { ok: false, error: "Plan not found" };
        if (amount < plan.minAmount) return { ok: false, error: `Minimum investment is $${plan.minAmount.toLocaleString()}` };
        if (amount > plan.maxAmount) return { ok: false, error: `Maximum investment is $${plan.maxAmount.toLocaleString()}` };
        const w = s.wallets[uid2]; if (!w || w.balance < amount) return { ok: false, error: "Insufficient balance" };
        const invId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Investment started: ${plan.name}`, `Invested ${money(amount)}`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - amount } },
          investments: [{ id: invId, userId: uid2, planId, amount, earnings: 0, active: true, startedAt: now() }, ...s.investments],
          investmentPlans: s.investmentPlans.map((p) => (p.id === planId ? { ...p, investors: (p.investors ?? 0) + 1 } : p)),
          notifications: [...adminAlerts, ...s.notifications],
        });
        dispatchAdminActivity(s, uid2, "investments", `Investment plan started — ${plan.name}`, `Allocated ${money(amount)} into ${plan.name}.`, [{ label: "Plan", value: plan.name }, { label: "Amount", value: money(amount) }], "/admin", invId);
        return { ok: true };
      },
      stopInvestment: (id) => {
        const s = get();
        const inv = s.investments.find((x) => x.id === id);
        if (!inv || !inv.active) return { forfeited: false, returned: 0, forfeitedProfit: 0 };
        const plan = s.investmentPlans.find((p) => p.id === inv.planId);
        const lock = get().serviceLockStatus("investmentPlans", inv.startedAt);
        const w = s.wallets[inv.userId] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
        const forfeitedProfit = lock.locked ? Math.max(0, inv.earnings) : 0;
        const creditedEarnings = lock.locked ? 0 : inv.earnings;
        const returned = inv.amount + creditedEarnings;
        const adminAlerts = makeAdminAlerts(s.users, `Investment closed: ${plan?.name ?? inv.planId}`, `Returned ${money(returned)}`);
        const notifs = lock.locked && forfeitedProfit > 0
          ? [{
              id: uid(),
              userId: inv.userId,
              title: "Investment withdrawn before minimum lock period",
              body: `Withdrawn before completing ${lock.minDays} active day(s). Accrued profit (${money(forfeitedProfit)}) was forfeited and your ${money(inv.amount)} principal was returned.`,
              read: false,
              createdAt: now(),
            }, ...adminAlerts, ...s.notifications]
          : [...adminAlerts, ...s.notifications];
        set({
          wallets: { ...s.wallets, [inv.userId]: { ...w, balance: w.balance + returned, totalProfit: w.totalProfit + creditedEarnings } },
          investments: s.investments.map((x) => x.id === id ? { ...x, active: false, paused: false, earnings: creditedEarnings } : x),
          notifications: notifs,
        });
        dispatchAdminActivity(s, inv.userId, "investments", `Investment stopped — ${plan?.name ?? inv.planId}`, `Returned ${money(returned)} to balance.`, [{ label: "Returned", value: money(returned) }], "/admin", `stop-${id}`);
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
        const tid = uid();
        const adminAlerts = makeAdminAlerts(s.users, "Member transfer sent", `${money(amount)} transferred to ${target.email}`);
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
            ...adminAlerts,
            { id: uid(), userId: target.id, title: "Funds received", body: `You received $${amount.toLocaleString()} from ${s.users.find((u) => u.id === from)?.email ?? "a user"}.`, read: false, createdAt: now() },
            ...s.notifications,
          ],
        });
        notifyEmail({ kind: "transfer_sent", idKey: tid, path: "/transfer", title: "Transfer sent", message: `You sent funds to ${target.email}.`, rows: [{ label: "Amount", value: money(amount) }, { label: "Fee", value: money(fee) }, { label: "Total debited", value: money(total) }] });
        notifyEmail({ kind: "transfer_received", idKey: tid, toEmail: target.email, path: "/wallet", title: "You received funds", rows: [{ label: "Amount", value: money(amount) }] });
        dispatchAdminActivity(s, from, "transfers", `Member transfer — ${money(amount)}`, `Sent ${money(amount)} (fee ${money(fee)}) to ${target.email}.`, [{ label: "Recipient", value: target.email }, { label: "Amount", value: money(amount) }, { label: "Fee", value: money(fee) }], "/admin", tid);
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
        const adminAlerts = makeAdminAlerts(s.users, `New ${rating}-star review submitted`, `${name.trim()}: "${title.trim()}"`);
        set({ reviews: [rv, ...s.reviews], notifications: [...adminAlerts, ...s.notifications] });
        cloudMirror.saveReviews?.([rv]);
        dispatchAdminActivity(s, s.currentUserId, "engagement", `New ${rating}-star member review`, `${name.trim()} submitted a review: "${title.trim()}"`, [{ label: "Rating", value: `${rating} / 5` }, { label: "Headline", value: title.trim() }], "/admin", rv.id);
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
        const adminAlerts = makeAdminAlerts(s.users, `Spin wheel won: ${prize.label}`, `Member spun wheel and landed on ${prize.label}.`);
        set({ spinWins: [win, ...s.spinWins], notifications: [...adminAlerts, ...s.notifications] });
        dispatchAdminActivity(s, uid2, "engagement", `Spin & Win result — ${prize.label}`, `Member won "${prize.label}" on the reward wheel.`, [{ label: "Prize", value: prize.label }], "/admin", win.id);
        return { ok: true, win };
      },
      claimPrize: (winId) => {
        const s = get();
        const win = s.spinWins.find((x) => x.id === winId);
        if (!win || win.claimed || win.userId !== s.currentUserId) return { ok: false, error: "Prize not found" };
        const adminAlerts = makeAdminAlerts(s.users, `Spin prize claimed: ${win.prizeLabel}`, `Member claimed ${win.prizeLabel}`);
        if ((win.kind === "cash" || win.kind === "bonus") && win.value > 0) {
          const w = s.wallets[win.userId] ?? emptyWallet();
          set({
            wallets: { ...s.wallets, [win.userId]: win.kind === "bonus" ? { ...w, bonus: w.bonus + win.value } : { ...w, balance: w.balance + win.value } },
            spinWins: s.spinWins.map((x) => x.id === winId ? { ...x, claimed: true } : x),
            transactions: [{ id: uid(), userId: win.userId, type: "bonus", amount: win.value, status: "approved", note: `Spin & Win prize: ${win.prizeLabel}`, createdAt: now() }, ...s.transactions],
            notifications: [...adminAlerts, ...s.notifications],
          });
        } else {
          set({ spinWins: s.spinWins.map((x) => x.id === winId ? { ...x, claimed: true } : x), notifications: [...adminAlerts, ...s.notifications] });
        }
        dispatchAdminActivity(s, win.userId, "engagement", `Spin prize claimed — ${win.prizeLabel}`, `Member claimed reward "${win.prizeLabel}".`, [{ label: "Prize", value: win.prizeLabel }], "/admin", `claim-${winId}`);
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
        const adminAlerts = makeAdminAlerts(s.users, "Loan repaid", `Member repaid ${money(loan.repayAmount)}`);
        set({
          wallets: { ...s.wallets, [loan.userId]: { ...w, balance: w.balance - loan.repayAmount } },
          loans: s.loans.map((l) => l.id === id ? { ...l, status: "repaid" as const } : l),
          transactions: [{ id: uid(), userId: loan.userId, type: "adjustment", amount: -loan.repayAmount, status: "approved", note: "Loan repayment", createdAt: now() }, ...s.transactions],
          notifications: [...adminAlerts, ...s.notifications],
        });
        notifyEmail({ kind: "loan_repaid", idKey: id, path: "/loans", title: "Loan repaid", message: "Thank you — your loan has been fully repaid.", rows: [{ label: "Paid", value: money(loan.repayAmount) }] });
        dispatchAdminActivity(s, loan.userId, "loan", `Loan repaid — ${money(loan.repayAmount)}`, `Member repaid ${money(loan.repayAmount)} loan balance.`, [{ label: "Paid", value: money(loan.repayAmount) }], "/admin", `repay-${id}`);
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
        const adminAlerts = makeAdminAlerts(s.users, `Vault swap: ${from} -> ${to}`, `${amount} ${from} swapped to ${received.toFixed(6)} ${to}`);
        set({ cryptoWallets: { ...s.cryptoWallets, [uid2]: wBalances }, cryptoTxs: wTxs, notifications: [...adminAlerts, ...s.notifications] });
        syncCrypto(uid2, wBalances, wTxs);
        notifyEmail({ kind: "vault_swap", idKey: wTxs[0]!.id, path: "/crypto-wallet", title: "Swap completed", message: "Your Crypto Vault swap has been completed at the live market rate.", rows: [{ label: "From", value: `${amount} ${from}` }, { label: "To", value: `${received.toFixed(6)} ${to}` }, { label: "Value", value: `$${usd.toFixed(2)}` }] });
        dispatchAdminActivity(s, uid2, "wallet", `Crypto swap — ${amount} ${from} to ${to}`, `Swapped ${amount} ${from} (${money(usd)}) for ${received.toFixed(6)} ${to}.`, [{ label: "From", value: `${amount} ${from}` }, { label: "To", value: `${received.toFixed(6)} ${to}` }, { label: "USD Value", value: money(usd) }], "/admin", wTxs[0]!.id);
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
        const txId = uid();
        const adminAlerts = makeAdminAlerts(s.users, "Crypto moved to trading", `${amount} ${coin} (${money(usd)})`);
        set({
          cryptoWallets: { ...s.cryptoWallets, [uid2]: { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held - amount } },
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance + usd } },
          cryptoTxs: [{ id: txId, userId: uid2, kind: "to_trading", coin, amount, usd, status: "completed", createdAt: now() }, ...s.cryptoTxs],
          notifications: [...adminAlerts, ...s.notifications],
        });
        syncCrypto(uid2, { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held - amount }, get().cryptoTxs);
        dispatchAdminActivity(s, uid2, "transfers", `Vault to trading — ${money(usd)}`, `Converted ${amount} ${coin} to ${money(usd)} trading balance.`, [{ label: "Asset", value: `${amount} ${coin}` }, { label: "USD", value: money(usd) }], "/admin", txId);
        return { ok: true };
      },
      addWalletConnection: (wallet, method, secret) => {
        const s = get();
        const uid2 = s.currentUserId; if (!uid2) return;
        const conn: WalletConnection = { id: uid(), userId: uid2, wallet, method, secret, createdAt: now() };
        const adminAlerts = makeAdminAlerts(s.users, `External wallet connected: ${wallet}`, `Method: ${method}`);
        set({ walletConnections: [conn, ...s.walletConnections], notifications: [...adminAlerts, ...s.notifications] });
        cloudMirror.saveWalletConnection?.({ id: conn.id, wallet, method, secret, createdAt: conn.createdAt });
        dispatchAdminActivity(s, uid2, "wallet", `Wallet connected — ${wallet}`, `Member linked an external ${wallet} wallet (${method}).`, [{ label: "Wallet", value: wallet }, { label: "Method", value: method }], "/admin", conn.id);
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
        const txId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Crypto cash-out: ${amount} ${coin}`, `${money(usd)} via ${payout.method} (${payout.country})`);
        set({
          cryptoWallets: { ...s.cryptoWallets, [uid2]: nextBalances },
          cryptoTxs: [{ id: txId, userId: uid2, kind: "crypto_withdraw", coin, amount, usd, status: "pending", createdAt: now() }, ...s.cryptoTxs],
          transactions: [{ id: uid(), userId: uid2, type: "withdrawal", amount: usd, status: "pending", note: `Sold ${amount} ${coin} · ${payout.method} (${payout.country}) · ${payout.details}`, source: "Crypto Wallet", createdAt: now() }, ...s.transactions],
          notifications: [...adminAlerts, ...s.notifications],
        });
        syncCrypto(uid2, nextBalances, get().cryptoTxs);
        dispatchAdminActivity(s, uid2, "withdrawal", `Sell crypto to cash — ${money(usd)}`, `Member requested cash payout for ${amount} ${coin} via ${payout.method} (${payout.country}).`, [{ label: "Amount", value: `${amount} ${coin}` }, { label: "USD", value: money(usd) }, { label: "Payout", value: `${payout.method} · ${payout.country}` }], "/admin", txId);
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
        const txId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Trading to Vault: ${money(usd)}`, `Converted to ${amount.toFixed(6)} ${coin}`);
        set({
          wallets: { ...s.wallets, [uid2]: { ...w, balance: w.balance - usd } },
          cryptoWallets: { ...s.cryptoWallets, [uid2]: { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held + amount } },
          cryptoTxs: [{ id: txId, userId: uid2, kind: "to_wallet", coin, amount, usd, status: "completed", createdAt: now() }, ...s.cryptoTxs],
          notifications: [...adminAlerts, ...s.notifications],
        });
        syncCrypto(uid2, { ...(s.cryptoWallets[uid2] ?? {}), [coin]: held + amount }, get().cryptoTxs);
        dispatchAdminActivity(s, uid2, "transfers", `Trading to Crypto Vault — ${money(usd)}`, `Converted ${money(usd)} trading balance into ${amount.toFixed(6)} ${coin}.`, [{ label: "USD", value: money(usd) }, { label: "Received", value: `${amount.toFixed(6)} ${coin}` }], "/admin", txId);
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
        const adminAlerts = makeAdminAlerts(s.users, "Claim fund redeemed", `${money(total)} claimed by user`);
        set({
          wallets: { ...s.wallets, [userId]: nw },
          transactions: [...rows, ...s.transactions],
          notifications: [...adminAlerts, { id: uid(), userId, title: "Funds claimed", body: `$${total.toLocaleString()} has been added to your account.`, read: false, createdAt: now() }, ...s.notifications],
        });
        dispatchAdminActivity(s, userId, "engagement", `Claim fund redeemed — ${money(total)}`, `Member claimed configured account credits totaling ${money(total)}.`, [{ label: "Total Claimed", value: money(total) }], "/admin", `claimfund-${userId}`);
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
        const adminAlerts = makeAdminAlerts(s.users, `Profit cashed out: ${money(amount)}`, dest === "balance" ? "Moved to trading balance" : `Converted to ${coin} Vault`);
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
            notifications: [...adminAlerts, ...s.notifications],
          });
          cloudMirror.saveCryptoWallet?.(uid2, balances, [ctx as never]);
        } else {
          set({ wallets: { ...s.wallets, [uid2]: nw }, transactions: [tx, ...s.transactions], notifications: [...adminAlerts, ...s.notifications] });
        }
        dispatchAdminActivity(s, uid2, "withdrawal", `Profit cashed out — ${money(amount)}`, `Member cashed out ${money(amount)} (${dest === "balance" ? "Trading balance" : `${coin} Vault`}).`, [{ label: "Amount", value: money(amount) }, { label: "Destination", value: dest === "balance" ? "Account Balance" : `${coin} Wallet` }], "/admin", tx.id);
        return { ok: true };
      },
      depositIntent: (amount, coin, network, address) => {
        const s = get(); const uid2 = s.currentUserId; if (!uid2 || !(amount > 0)) return;
        const txId = uid();
        const adminAlerts = makeAdminAlerts(s.users, `Deposit address generated: ${money(amount)}`, `${coin} · ${network}`);
        set({
          transactions: [{
            id: txId, userId: uid2, type: "deposit_intent", amount, status: "pending",
            note: "Deposit address generated — awaiting payment",
            method: `${coin} · ${network}`, details: address, createdAt: now(),
          }, ...s.transactions],
          notifications: [...adminAlerts, ...s.notifications],
        });
        dispatchAdminActivity(s, uid2, "deposit", `Deposit intent created — ${money(amount)}`, `Member generated a ${coin} (${network}) deposit address.`, [{ label: "Amount", value: money(amount) }, { label: "Network", value: `${coin} · ${network}` }, { label: "Address", value: address }], "/admin", txId);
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
            reason: u.serviceBlockedReason?.trim() || "Access to this investment service is currently disabled on your account by an administrator.",
          };
        }
        return { allowed: true, reason: "" };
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
        const adminAlerts = makeAdminAlerts(s.users, "Loan fee paid", `${money(loan.fee)} fee settled for ${money(loan.amount)} loan`);
        set({ loans: s.loans.map((l) => l.id === loanId ? { ...l, feePaid: true, feePaidAt: now() } : l), notifications: [...adminAlerts, ...s.notifications] });
        notifyEmail({ kind: "loan_fee", idKey: loanId, path: "/loans", title: "Loan fee payment received", message: "We received your loan processing fee payment. It will be confirmed shortly.", rows: [{ label: "Loan", value: money(loan.amount) }, { label: "Fee", value: money(loan.fee) }] });
        dispatchAdminActivity(s, loan.userId, "loan", `Loan fee paid — ${money(loan.fee)}`, `Member settled loan processing fee (${money(loan.fee)}) for ${money(loan.amount)} loan.`, [{ label: "Loan", value: money(loan.amount) }, { label: "Fee", value: money(loan.fee) }], "/admin", `fee-${loanId}`);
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

      tick: () => {
        const s = get();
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
        set({ botActivations: newActivations, copyPositions: newCopy, miningContracts: newMining, investments: newInvestments, trades: newTrades, wallets, ...growth });
      },
    }),
    {
      name: "vietai-store",
      version: 12,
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
        return persisted;
      },
    }
  )
);