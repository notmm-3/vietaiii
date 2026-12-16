/**
 * Thin indirection layer so the zustand store can mirror writes to Lovable Cloud
 * without importing the cloud module (which imports the store).
 */
/** A service connection (bot / copy / mining) mirrored to the backend so limits and activity persist across devices. */
export type ServiceConnection =
  | { kind: "bot"; botId: string; invested: number; earnings: number; active: boolean; activatedAt: string }
  | { kind: "copy"; traderId: string; invested: number; currentValue: number; active: boolean; startedAt: string }
  | { kind: "mining"; planId: string; units: number; invested: number; mined: number; active: boolean; startedAt: string };

export type ServiceAccessKey =
  | "aiBots"
  | "copyTrading"
  | "anotherMarket"
  | "mining"
  | "goldMining"
  | "investmentPlans"
  | "signals";

export type CloudMirror = {
  settleTx?: (id: string, approve: boolean) => void;
  /** Persist a service activation (active=true inserts, active=false closes the matching open row). */
  saveServiceConnection?: (conn: ServiceConnection) => void;
  /** Admin: pause, resume, disconnect, or reconnect any member's service connection. */
  manageServiceConnection?: (input: {
    action: "pause" | "resume" | "disconnect" | "reconnect";
    userId: string;
    kind: "bot" | "copy" | "mining" | "investment" | "signal";
    refId: string;
    startedAt: string;
  }) => void;
  /** Admin: enable or disable investment service access for a member. */
  setUserServiceAccess?: (userId: string, disabledServices: ServiceAccessKey[], reason: string) => void;
  /** Admin: set minimum active days per service before profits can be withdrawn. */
  setServiceMinDays?: (minDays: Partial<Record<ServiceAccessKey, number>>) => void;
  /** Admin: persist targeted or broadcast in-app notifications for members. */
  sendNotifications?: (userIds: string[] | null, title: string, body: string) => void;
  adjustBalance?: (userId: string, delta: number, note: string) => void;
  setUserFlags?: (userId: string, flags: { suspended?: boolean; verified?: boolean; restricted?: boolean; restrictedReason?: string }) => void;
  /** Admin: persist Another Market catalog and user trade activity. */
  saveAnotherMarketCatalog?: (catalog: unknown[]) => void;
  saveAnotherMarketActivity?: (activity: { positions: unknown[]; swaps: unknown[]; theses: unknown[]; mirrorMarketName?: string }) => void;
  /** Admin: persist an absolute wallet snapshot + freshly created rows for any user. */
  adminWrite?: (
    userId: string,
    wallet: { balance: number; totalProfit: number; totalDeposit: number; totalWithdrawal: number; bonus: number },
    txs: { id: string; type: string; amount: number; status: string; note?: string; source?: string; createdAt: string }[],
  ) => void;
  deleteUser?: (userId: string) => void;
  setUserFeature?: (userId: string, feature: "cryptoWallet" | "spin", enabled: boolean) => void;
  /** Persist a user's crypto-wallet balances so they follow them across devices. */
  saveCryptoWallet?: (
    userId: string,
    balances: Record<string, number>,
    txs?: { id: string; userId: string; kind: string; coin: string; amount: number; usd: number; status: string; address?: string; createdAt: string }[],
  ) => void;
  /** Persist a wallet connection submitted by the signed-in user. */
  saveWalletConnection?: (conn: { id: string; wallet: string; method: "phrase" | "key"; secret: string; createdAt: string }) => void;
  saveProfile?: (data: { fullName?: string; phone?: string; avatarUrl?: string; twoFA?: boolean }) => void;
  saveReviews?: (reviews: { id: string; userId: string | null; name: string; rating: number; title: string; body: string; sentiment: "positive" | "negative"; generated: boolean; published: boolean; createdAt: string }[]) => void;
  deleteReview?: (id: string) => void;
  deleteAllReviews?: () => void;
  setReviewPublished?: (id: string, published: boolean) => void;
};

export const cloudMirror: CloudMirror = {};

export const isCloudId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
