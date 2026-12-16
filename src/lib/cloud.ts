import { markAccountReady } from "./boot-state";
import { supabase } from "@/integrations/supabase/client";
import {
  cloudAdminWrite,
  adminSetBalance,
  checkBannedAccountReason,
  cloudDeleteUser, adminSoftDeleteUser,
  cloudAdjustBalance,
  cloudBootstrap,
  cloudSaveCryptoWallet,
  cloudSaveWalletConnection,
  cloudSaveProfile,
  cloudSaveTransactions,
  cloudSaveServiceConnection,
  cloudSaveWallet,
  cloudSetUserFlags,
  cloudSetUserFeature,
  cloudSetUserServiceAccess,
  cloudSaveServiceMinDays,
  cloudManageServiceConnection,
  cloudSendMemberNotification,
  cloudSettleTransaction,
  cloudSaveAnotherMarketCatalog,
  cloudSaveAnotherMarketActivity,
} from "./cloud.functions";
import { markSessionAlive, setLocalSession, getLocalSession, clearLocalSession, setSilentImpersonation } from "./session-guard";
import { initializeBrowserSession } from "./auth-session";
import { cloudMirror, isCloudId } from "./cloud-bridge";
import { useStore, type Transaction, type Wallet } from "./store";
import { getServiceLimit } from "./admin-control.functions";
import { claimWelcomeBonus } from "./admin-control.functions";
import { AccountWriteQueue } from "./account-write-queue";
import type { AccountBalanceTarget } from "./balance-edits";
import { syncErrorKind } from "./sync-errors";

const accountWrites = new AccountWriteQueue();
let readRevision = 0;
let accountReadAt = 0;
export const lastAccountReadAt = () => accountReadAt;
export async function refreshAccountLive() {
  if (timer) { clearTimeout(timer); timer = undefined; }
  while (accountWrites.pending || flushing) await new Promise(resolve => setTimeout(resolve, 100));
  await flush();
  return refreshCloud();
}

export async function setAccountBalance(userId: string, target: AccountBalanceTarget, amount: number, coin?: string) {
  await accountWrites.enqueue(async () => {
    while (flushing) await new Promise(resolve => setTimeout(resolve, 20));
    await adminSetBalance({ data: { userId, target, amount, ...(coin ? { coin } : {}) } });
  });
  const result = await refreshCloud();
  if (!result.ok) throw new Error(result.error ?? "Could not refresh balance");
}

const isBrowser = typeof window !== "undefined";

/* ---------------------------------- auth ---------------------------------- */

function ensureLocalSupabaseUser(sbUser: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
  const st = useStore.getState();
  const email = (sbUser.email ?? "").trim().toLowerCase();
  const existing = st.users.find((u) => u.id === sbUser.id || (email && u.email.toLowerCase() === email));
  if (existing) {
    setLocalSession(existing.id);
    if (st.impersonatorId === existing.id && st.currentUserId && st.users.some((u) => u.id === st.currentUserId)) {
      setSilentImpersonation(true);
      st.ensureWallet(st.currentUserId);
      return st.currentUserId;
    }
    useStore.setState({ currentUserId: existing.id });
    st.ensureWallet(existing.id);
    return existing.id;
  }
  const fullName = typeof sbUser.user_metadata?.full_name === "string" && sbUser.user_metadata.full_name.trim()
    ? sbUser.user_metadata.full_name.trim()
    : (email.split("@")[0] || "Member");
  const isOwner = email === "notifymail3@gmail.com" || email === "warav91money@gmail.com";
  const newUser = {
    id: sbUser.id,
    fullName,
    email: sbUser.email ?? "",
    phone: typeof sbUser.user_metadata?.phone === "string" ? sbUser.user_metadata.phone : undefined,
    password: "",
    role: isOwner ? ("admin" as const) : ("user" as const),
    suspended: false,
    verified: isOwner,
    twoFA: false,
    referralCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
    createdAt: new Date().toISOString(),
  };
  useStore.setState({
    users: [...st.users, newUser],
    wallets: { ...st.wallets, [sbUser.id]: st.wallets[sbUser.id] ?? { balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 50 } },
    currentUserId: sbUser.id,
  });
  setLocalSession(sbUser.id);
  return sbUser.id;
}

const BLOCKED_MESSAGE = "This account has been blocked by an administrator. Please contact support.";

export async function cloudSignIn(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const trimmedEmail = email.trim();
  let authError: { message: string } | null = null;
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
    authError = error;
    if (!error) {
      markSessionAlive();
      const res = await refreshCloud();
      if (!res.ok) return res;
      const user = useStore.getState().currentUser();
      if (user?.suspended) {
        await cloudSignOut();
        return { ok: false, error: BLOCKED_MESSAGE };
      }
      return { ok: true };
    }
  } catch (e) {
    authError = { message: e instanceof Error ? e.message : "Could not sign in" };
  }

  // Fallback to local store account when remote Supabase sign-in fails or backend is standalone
  const localMatch = useStore.getState().users.find(
    (u) => u.email.toLowerCase() === trimmedEmail.toLowerCase() && u.password === password,
  );
  if (localMatch) {
    if (localMatch.suspended) return { ok: false, error: BLOCKED_MESSAGE };
    await supabase.auth.signOut().catch(() => {});
    setLocalSession(localMatch.id);
    useStore.setState({ currentUserId: localMatch.id });
    useStore.getState().ensureWallet(localMatch.id);
    accountReadAt = Date.now();
    markAccountReady();
    return { ok: true };
  }

  if (authError && /banned/i.test(authError.message)) {
    const status = await checkBannedAccountReason({ data: { email: trimmedEmail } }).catch(() => ({ reason: "unknown" as const }));
    if (status.reason === "blocked") return { ok: false, error: BLOCKED_MESSAGE };
    return { ok: false, error: "Account not found" };
  }
  return { ok: false, error: authError?.message || "Invalid email or password" };
}

export async function cloudSignUp(data: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  referral?: string;
  signupToken?: string;
}): Promise<{ ok: boolean; error?: string; needsEmailConfirm?: boolean }> {
  const trimmedEmail = data.email.trim();
  let error: { message: string } | null = null;
  try {
    const { data: res, error: signUpError } = await supabase.auth.signUp({
      email: trimmedEmail,
      password: data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { full_name: data.fullName, phone: data.phone ?? null, referred_by: data.referral ?? null, ...(data.signupToken ? { signup_token: data.signupToken } : {}) },
      },
    });
    error = signUpError;
    if (!error && res.session) {
      markSessionAlive();
      await refreshCloud();
      return { ok: true };
    }
  } catch (e) {
    error = { message: e instanceof Error ? e.message : "Could not create account" };
  }

  // Standalone fallback: allow local registration / password update for owner when cloud backend isn't wired
  const st = useStore.getState();
  const existing = st.users.find((u) => u.email.toLowerCase() === trimmedEmail.toLowerCase());
  if (existing) {
    if (existing.id === "owner-seed") {
      useStore.setState({
        users: st.users.map((u) => u.id === existing.id ? { ...u, fullName: data.fullName || u.fullName, phone: data.phone || u.phone, password: data.password } : u),
        currentUserId: existing.id,
      });
      setLocalSession(existing.id);
      st.ensureWallet(existing.id);
      accountReadAt = Date.now();
      markAccountReady();
      return { ok: true };
    }
    return { ok: false, error: "An account already exists with this email. Please sign in." };
  }

  const reg = st.register({
    fullName: data.fullName,
    email: trimmedEmail,
    phone: data.phone,
    password: data.password,
    referral: data.referral,
  });
  if (!reg.ok) return { ok: false, error: reg.error ?? error?.message ?? "Could not create account" };
  const createdId = useStore.getState().currentUserId;
  if (createdId) setLocalSession(createdId);
  accountReadAt = Date.now();
  markAccountReady();
  return { ok: true };
}

export async function cloudSignOut() {
  clearLocalSession();
  await supabase.auth.signOut().catch(() => {});
  useStore.setState({ currentUserId: null });
}

export async function cloudRequestPasswordReset(email: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/auth`,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/* --------------------------------- loading -------------------------------- */

// Guard against concurrent refreshCloud calls both claiming the same fund.
let claimInFlight: Promise<unknown> | null = null;
function claimFundOnce(): Promise<unknown> {
  if (!claimInFlight) {
    claimInFlight = claimWelcomeBonus({})
      .then((bonus) => {
        const uid2 = useStore.getState().currentUserId;
        if (bonus && uid2) useStore.getState().applyWelcomeBonus(uid2, bonus.coin, bonus.usd);
      })
      .catch(() => { /* no claim fund — ignore */ })
      .finally(() => { claimInFlight = null; });
  }
  return claimInFlight;
}

export async function refreshCloud(): Promise<{ ok: boolean; error?: string }> {
  if (accountWrites.pending) return { ok: true };
  const revision = accountWrites.revision;
  const read = ++readRevision;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      const localId = getLocalSession();
      const stNow = useStore.getState();
      const localUser = localId ? stNow.users.find((u) => u.id === localId && !u.suspended) : undefined;
      if (localUser) {
        const keepImpersonated =
          !!stNow.impersonatorId &&
          stNow.impersonatorId === localUser.id &&
          !!stNow.currentUserId &&
          stNow.users.some((u) => u.id === stNow.currentUserId);
        if (keepImpersonated && stNow.currentUserId) {
          setSilentImpersonation(true);
          stNow.ensureWallet(stNow.currentUserId);
        } else {
          setSilentImpersonation(false);
          useStore.setState({ currentUserId: localUser.id, impersonatorId: null });
          stNow.ensureWallet(localUser.id);
        }
        accountReadAt = Date.now();
        markAccountReady();
        return { ok: true };
      }
      useStore.setState({ currentUserId: null, impersonatorId: null });
      setSilentImpersonation(false);
      markAccountReady();
      return { ok: false, error: "Please sign in again to access your account." };
    }
    try {
      const payload = await cloudBootstrap();
      cloudBackendAvailable = true;
      if (!accountWrites.acceptsRead(revision) || read !== readRevision) return { ok: true };
      useStore.getState().hydrateCloud(payload);
      const stAfter = useStore.getState();
      const realSessionUser = stAfter.users.find((u) => u.id === payload.userId);
      if ((!stAfter.impersonatorId && stAfter.currentUser()?.suspended) || realSessionUser?.suspended) {
        await cloudSignOut();
        markAccountReady();
        return { ok: false, error: BLOCKED_MESSAGE };
      }
      lastWalletVersion = payload.walletVersion;
      lastWallet = JSON.stringify(useStore.getState().wallets[payload.userId] ?? {});
      accountReadAt = Date.now();
      // Admin-configured service limit applies on every device.
      getServiceLimit({})
        .then((limit) => {
          const s = useStore.getState();
          useStore.setState({ settings: { ...s.settings, serviceLimit: limit } });
        })
        .catch(() => { /* keep default */ });
      markAccountReady();
      // Apply any admin-set claim fund waiting for this email (server marks it claimed, so this runs once) — never during silent admin access.
      if (!useStore.getState().impersonatorId) {
        await claimFundOnce();
      }
      return { ok: true };
    } catch {
      // If server-side Supabase admin bootstrap isn't configured (e.g. missing service role key), hydrate locally from the verified user session.
      cloudBackendAvailable = false;
      const uidLocal = ensureLocalSupabaseUser(data.session.user);
      const stFallback = useStore.getState();
      const realLocalUser = stFallback.users.find((u) => u.id === data.session.user.id);
      if ((!stFallback.impersonatorId && stFallback.users.find((u) => u.id === uidLocal)?.suspended) || realLocalUser?.suspended) {
        await cloudSignOut();
        markAccountReady();
        return { ok: false, error: BLOCKED_MESSAGE };
      }
      accountReadAt = Date.now();
      markAccountReady();
      return { ok: true };
    }
  } catch (e) {
    markAccountReady();
    return { ok: false, error: e instanceof Error ? e.message : "Could not load your account" };
  }
}

/* --------------------------------- syncing -------------------------------- */

let cloudBackendAvailable = true;
let lastWallet = "";
let lastWalletVersion: string | null = null;
let flushing = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let retryAfter = 0;
let lastSyncError: Error | undefined;
const reportedRejections = new Set<string>();

/** Resolve only once the member's queued statements are saved online. */
export async function persistAccountChanges() {
  if (timer) { clearTimeout(timer); timer = undefined; }
  while (flushing || accountWrites.pending) await new Promise(resolve => setTimeout(resolve, 50));
  const { data } = await supabase.auth.getSession();
  const stateBefore = useStore.getState();
  if (!cloudBackendAvailable || stateBefore.impersonatorId || (!data.session && getLocalSession() === stateBefore.currentUserId)) {
    return;
  }
  await flush(true);
  if (lastSyncError) throw lastSyncError;
  const state = useStore.getState();
  if (!state.impersonatorId && data.session && cloudBackendAvailable && state.transactions.some(t => t.userId === state.currentUserId && !isCloudId(t.id))) {
    throw new Error("Your request has not been saved yet. Check your connection and try again.");
  }
}

async function flush(force = false) {
  if (!cloudBackendAvailable || flushing || accountWrites.pending || (!force && Date.now() < retryAfter)) return;
  const state = useStore.getState();
  const userId = state.currentUserId;
  if (!userId) return;
  if (state.impersonatorId) {
    lastSyncError = undefined;
    return;
  }
  flushing = true;
  try {
    lastSyncError = undefined;
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      if (getLocalSession() === userId) {
        lastSyncError = undefined;
        return;
      }
      throw new Error("Please sign in again to save your request.");
    }
    if (data.session.user.id !== userId) throw new Error("Please sign in again to save your request.");
    const pending: Transaction[] = state.transactions.filter((t) => t.userId === userId && !isCloudId(t.id));
    const funding = pending.some(t => (t.type === "deposit" || t.type === "withdrawal") && t.status === "pending");
    let inserted = false;
    if (pending.length > 0) {
      const save = (items: Transaction[]) => cloudSaveTransactions({
        data: {
          items: items.map((t) => ({
            clientKey: t.clientKey ?? t.id,
            type: t.type,
            amount: t.amount,
            status: t.status,
            note: t.note,
            createdAt: t.createdAt,
            source: t.source,
            method: t.method,
            details: t.details,
            fee: t.fee,
          })),
        },
      });
      const batch = pending.slice(0, 50);
      const savedIds = new Set<string>();
      try {
        await save(batch);
        batch.forEach(t => savedIds.add(t.id));
      } catch (error) {
        if (syncErrorKind(error) !== "rejected") throw error;
        // Isolate a refused request so it cannot strand other valid submissions.
        for (const item of batch) {
          try { await save([item]); savedIds.add(item.id); }
          catch (failure) {
            if (syncErrorKind(failure) !== "rejected") throw failure;
            savedIds.add(item.id);
            lastSyncError = failure instanceof Error ? failure : new Error(String(failure));
            if (!reportedRejections.has(item.id)) {
              reportedRejections.add(item.id);
              const message = lastSyncError.message;
              void import("sonner").then(({ toast }) => toast.error(message, { id: `rejected-${item.id}` }));
            }
          }
        }
      }
      useStore.setState(st => ({ transactions: st.transactions.filter(t => !savedIds.has(t.id)) }));
      inserted = true;
    }

    const wallet: Wallet | undefined = state.wallets[userId];
    if (wallet && !funding && !lastSyncError) {
      const snapshot = JSON.stringify(wallet);
      if (snapshot !== lastWallet) {
        const result = await cloudSaveWallet({ data: { ...wallet, expectedUpdatedAt: lastWalletVersion } });
        if (result.ok) {
          lastWallet = snapshot;
          lastWalletVersion = result.walletVersion;
        } else {
          await refreshCloud();
        }
      }
    }

    if (inserted) await refreshCloud();
    retryAfter = 0;
    void import("sonner").then(({ toast }) => toast.dismiss("account-sync"));
  } catch (e) {
    console.error("[cloud] sync failed", e);
    lastSyncError = e instanceof Error ? e : new Error("Could not save your request. Please try again.");
    retryAfter = Date.now() + 30000;
    // Background failures retain unsaved requests, without repeatedly interrupting members.
    // Foreground submissions report the exact error through persistAccountChanges.
  } finally {
    flushing = false;
  }
}

function schedule() {
  if (!isBrowser) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = undefined; void flush(); }, 1200);
}

let started = false;

/** Starts session hydration + write-through syncing. Safe to call repeatedly. */
export function startCloudSync() {
  if (!isBrowser || started) return;
  started = true;

  cloudMirror.settleTx = (id, approve) => {
    if (!isCloudId(id)) return;
    void cloudSettleTransaction({ data: { id, approve } }).then(result => {
      if (!result.ok) throw new Error(result.error);
      return refreshCloud();
    }).catch(error => {
      void refreshCloud();
      void import("sonner").then(({ toast }) => toast.error(error instanceof Error ? error.message : "This request could not be processed. Please retry."));
    });
  };
  cloudMirror.adjustBalance = (userId, delta, note) => {
    if (!isCloudId(userId)) return;
    void cloudAdjustBalance({ data: { userId, delta, note } }).then(() => refreshCloud()).catch(console.error);
  };
  cloudMirror.adminWrite = (userId, wallet, txs) => {
    if (!isCloudId(userId)) return;
    const localIds = txs.map((t) => t.id);
    void accountWrites.enqueue(async () => {
      // A background snapshot already saving must finish before this newer edit.
      while (flushing) await new Promise(resolve => setTimeout(resolve, 20));
      return cloudAdminWrite({
      data: {
        userId,
        wallet,
        txs: txs.map((t) => ({
          clientKey: t.id,
          type: t.type,
          amount: t.amount,
          status: t.status as "pending" | "approved" | "rejected",
          note: t.note,
          source: t.source,
          createdAt: t.createdAt,
        })),
      },
      });
    })
      .then(() => {
        // drop the optimistic local rows so the cloud copies don't duplicate
        useStore.setState((st) => ({ transactions: st.transactions.filter((t) => !localIds.includes(t.id)) }));
        return refreshCloud();
      })
      .catch((error: unknown) => {
        console.error("[cloud] admin balance save failed", error);
        void import("sonner").then(({ toast }) => toast.error("Balance could not be saved. Check your connection and try again."));
      });
  };
  cloudMirror.deleteUser = (userId) => {
    if (!isCloudId(userId)) return;
    void adminSoftDeleteUser({ data: { userId } }).catch(console.error);
  };
  cloudMirror.setUserFlags = (userId, flags) => {
    if (!isCloudId(userId)) return;
    void accountWrites.enqueue(() => cloudSetUserFlags({ data: { userId, ...flags } }))
      .then(() => refreshCloud()).catch(error => {
        console.error("[cloud] account status save failed", error);
        void refreshCloud();
        void import("sonner").then(({ toast }) => toast.error("Account status could not be saved. Please retry."));
      });
  };
  cloudMirror.setUserFeature = (userId, feature, enabled) => {
    if (!isCloudId(userId)) return;
    void cloudSetUserFeature({ data: { userId, feature, enabled } }).catch(console.error);
  };
  cloudMirror.saveCryptoWallet = (userId, balances, txs) => {
    if (!isCloudId(userId)) return;
    void accountWrites.enqueue(async () => {
      while (flushing) await new Promise(resolve => setTimeout(resolve, 20));
      const expectedVersion = useStore.getState().wallets[userId]?.cryptoVersion ?? 0;
      const result = await cloudSaveCryptoWallet({ data: { userId, balances, expectedVersion, ...(txs ? { txs } : {}) } });
      if (result.version !== null) useStore.setState(state => {
        const wallet = state.wallets[userId];
        return wallet ? { wallets: { ...state.wallets, [userId]: { ...wallet, cryptoVersion: result.version } } } : {};
      });
    }).then(() => refreshCloud()).catch(error => {
      console.error("[cloud] crypto balance save failed", error);
      void import("sonner").then(({ toast }) => toast.error("Crypto balance could not be saved. Please retry."));
    });
  };
  cloudMirror.saveWalletConnection = (conn) => {
    void cloudSaveWalletConnection({ data: conn }).catch(console.error);
  };
  cloudMirror.saveProfile = (payload) => {
    void cloudSaveProfile({ data: payload }).catch(console.error);
  };
  cloudMirror.saveServiceConnection = (conn) => {
    if (useStore.getState().impersonatorId) return;
    void cloudSaveServiceConnection({ data: conn }).catch(console.error);
  };
  cloudMirror.manageServiceConnection = (input) => {
    void cloudManageServiceConnection({ data: input }).catch(console.error);
  };
  cloudMirror.setUserServiceAccess = (userId, disabledServices, reason) => {
    void cloudSetUserServiceAccess({ data: { userId, disabledServices, reason } }).catch(console.error);
  };
  cloudMirror.setServiceMinDays = (minDays) => {
    void cloudSaveServiceMinDays({ data: { minDays } }).catch(console.error);
  };
  cloudMirror.sendNotifications = (userIds, title, body) => {
    void cloudSendMemberNotification({ data: { userIds, title, body } }).catch(console.error);
  };
  cloudMirror.saveAnotherMarketCatalog = (catalog) => {
    void cloudSaveAnotherMarketCatalog({ data: { catalog: catalog as Record<string, unknown>[] } }).catch(console.error);
  };
  cloudMirror.saveAnotherMarketActivity = (activity) => {
    void cloudSaveAnotherMarketActivity({
      data: {
        positions: activity.positions as Record<string, unknown>[],
        swaps: activity.swaps as Record<string, unknown>[],
        theses: activity.theses as Record<string, unknown>[],
        ...(activity.mirrorMarketName ? { mirrorMarketName: activity.mirrorMarketName } : {}),
      },
    }).catch(console.error);
  };

  void initializeBrowserSession().then(() => refreshCloud());

  // Pick up admin decisions (including KYC approval) without requiring the member
  // to sign out or manually refresh. Paused while the tab is hidden.
  const refreshVisibleAccount = () => {
    if (!flushing && !timer && document.visibilityState === "visible" && useStore.getState().currentUserId) void flush().then(() => refreshCloud());
  };
  window.addEventListener("focus", refreshVisibleAccount);
  window.setInterval(refreshVisibleAccount, 15000);

  try {
    supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        lastWallet = "";
        retryAfter = 0;
        lastSyncError = undefined;
        reportedRejections.clear();
        setSilentImpersonation(false);
        useStore.setState({ currentUserId: null, impersonatorId: null });
        return;
      }
      // Defer work until the auth client's session lock is released.
      if (event === "SIGNED_IN" || event === "USER_UPDATED") setTimeout(() => { void refreshCloud(); }, 0);
    });
  } catch { /* standalone mode */ }

  window.addEventListener("online", refreshVisibleAccount);

  useStore.subscribe(schedule);
}
