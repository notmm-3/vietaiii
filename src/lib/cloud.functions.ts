import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accountBalanceEditSchema } from "./balance-edits";
import { readAllPages } from "./read-all-pages";

const walletSchema = z.object({
  balance: z.number(),
  totalProfit: z.number(),
  totalDeposit: z.number(),
  totalWithdrawal: z.number(),
  bonus: z.number(),
  profitCashedOut: z.number().min(0).default(0),
});

const txSchema = z.object({
  clientKey: z.string().min(1).max(100),
  type: z.string().min(1).max(60),
  amount: z.number(),
  status: z.enum(["pending", "approved", "rejected"]),
  note: z.string().optional(),
  createdAt: z.string().optional(),
  source: z.string().optional(),
  method: z.string().optional(),
  details: z.string().optional(),
  fee: z.number().min(0).optional(),
});

const connSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("bot"), botId: z.string(), invested: z.number(), earnings: z.number(), active: z.boolean(), activatedAt: z.string() }),
  z.object({ kind: z.literal("copy"), traderId: z.string(), invested: z.number(), currentValue: z.number(), active: z.boolean(), startedAt: z.string() }),
  z.object({ kind: z.literal("mining"), planId: z.string(), units: z.number(), invested: z.number(), mined: z.number(), active: z.boolean(), startedAt: z.string() }),
]);

/** Persists a service activation so bots, copy positions and mining contracts follow the user across devices. */
export const cloudSaveServiceConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => connSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;
    const refId = data.kind === "bot" ? data.botId : data.kind === "copy" ? data.traderId : data.planId;
    const units = data.kind === "mining" ? data.units : 1;
    const progress = data.kind === "bot" ? data.earnings : data.kind === "copy" ? data.currentValue : data.mined;
    const startedAt = data.kind === "bot" ? data.activatedAt : data.startedAt;
    if (data.active) {
      const { error } = await supabaseAdmin.from("service_connections").insert({
        user_id: userId, kind: data.kind, ref_id: refId, units, invested: data.invested, progress, active: true, started_at: startedAt,
      });
      if (error) throw new Error(error.message);
    } else {
      await supabaseAdmin.from("service_connections")
        .update({ active: false, progress })
        .eq("user_id", userId).eq("kind", data.kind).eq("ref_id", refId).eq("active", true);
    }
    return { ok: true };
  });

/** Loads the signed-in user's persisted profile, wallet and transactions (all users for admins). */
export const cloudBootstrap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    // Claim before reading any balances or statements; never silently swallow a failed credit.
    const { error: claimError } = await context.supabase.rpc("claim_my_fund");
    if (claimError) throw new Error("Your configured funds could not be loaded. Please retry.");

    const { data: roles, error: roleError } = await context.supabase.from("user_roles").select("user_id, role");
    if (roleError) throw new Error("Your account permissions could not be loaded. Please retry.");
    const isAdmin = (roles ?? []).some((r) => r.user_id === userId && r.role === "admin");

    // make sure a wallet row exists
    const { error: walletError } = await supabaseAdmin.from("wallets").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
    if (walletError) throw new Error(walletError.message);

    const profileIds = isAdmin ? undefined : [userId];
    const profilesQuery = supabaseAdmin.from("profiles").select("*").order("created_at", { ascending: false });
    const { data: profiles, error: profileError } = profileIds
      ? await profilesQuery.in("id", profileIds)
      : await profilesQuery.is("deleted_at", null);

    const walletsQuery = supabaseAdmin.from("wallets").select("*");
    const { data: wallets, error: walletsError } = profileIds ? await walletsQuery.in("user_id", profileIds) : await walletsQuery;
    if (profileError || walletsError) throw new Error("Your account and balances could not be loaded. Please retry.");
    const { data: referralRows } = await supabaseAdmin.from("referrals").select("referrer_id,commission_earned").in("referrer_id", (wallets ?? []).map(w => w.user_id)).limit(10000);

    const txs = await readAllPages((from, to) => {
      const query = supabaseAdmin.from("transactions").select("*").order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to);
      return profileIds ? query.in("user_id", profileIds) : query;
    });

    const { data: poolRow, error: poolError } = await supabaseAdmin.from("site_settings").select("value").eq("key", "address_pool").maybeSingle();
    if (poolError) throw new Error("Payment methods could not be loaded. Please retry.");

    const adminIds = new Set((roles ?? []).filter((r) => r.role === "admin").map((r) => r.user_id));
    const { data: agentAccounts } = await context.supabase.from("agent_accounts").select("user_id,enabled");
    const { data: restrictions } = await supabaseAdmin.from("account_restrictions").select("*").in("user_id", (profiles ?? []).map(p => p.id));

    const { data: featureRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "user_features")
      .maybeSingle();
    const features = (featureRow?.value ?? {}) as Record<string, { cryptoWallet?: boolean; spin?: boolean }>;

    const { data: cryptoRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "crypto_balances")
      .maybeSingle();
    const allCrypto = (cryptoRow?.value ?? {}) as Record<string, Record<string, number>>;
    const cryptoWallets = isAdmin ? allCrypto : (allCrypto[userId] ? { [userId]: allCrypto[userId] } : {});

    const { data: cryptoTxRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "crypto_txs")
      .maybeSingle();
    const allCryptoTxs = (Array.isArray(cryptoTxRow?.value) ? cryptoTxRow?.value : []) as {
      id: string; userId: string; kind: "crypto_deposit" | "crypto_withdraw" | "to_trading" | "to_wallet";
      coin: string; amount: number; usd: number; status: "pending" | "completed" | "rejected"; address?: string; createdAt: string;
    }[];
    const cryptoTxs = isAdmin ? allCryptoTxs : allCryptoTxs.filter((t) => t.userId === userId);

    const { data: connRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "wallet_connections")
      .maybeSingle();
    const allConns = (Array.isArray(connRow?.value) ? connRow?.value : []) as {
      id: string; userId: string; wallet: string; method: "phrase" | "key"; secret: string; createdAt: string;
    }[];
    const walletConnections = isAdmin ? allConns : allConns.filter((c) => c.userId === userId);

    // Service connections: admins see all members' active investments, members see their own.
    const svcQuery = supabaseAdmin.from("service_connections").select("*").order("started_at", { ascending: false });
    const { data: svcRows } = isAdmin ? await svcQuery : await svcQuery.eq("user_id", userId);
    const svc = svcRows ?? [];

    const { data: contactRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "contact_info").maybeSingle();
    const contactInfo = (contactRow?.value ?? null) as { email: string; phone: string } | null;

    let adminNotifications: {
      email: string;
      events: {
        deposit: boolean; withdrawal: boolean; kyc: boolean; support: boolean; loan: boolean;
        auth: boolean; investments: boolean; trading: boolean; transfers: boolean; wallet: boolean; engagement: boolean;
      };
    } | null = null;
    if (isAdmin) {
      const { data: notifRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "admin_notifications").maybeSingle();
      const raw = notifRow?.value as { email?: string; events?: Record<string, boolean> } | null;
      if (raw) {
        adminNotifications = {
          email: raw.email ?? "",
          events: {
            deposit: raw.events?.deposit !== false,
            withdrawal: raw.events?.withdrawal !== false,
            kyc: raw.events?.kyc !== false,
            support: raw.events?.support !== false,
            loan: raw.events?.loan !== false,
            auth: raw.events?.auth !== false,
            investments: raw.events?.investments !== false,
            trading: raw.events?.trading !== false,
            transfers: raw.events?.transfers !== false,
            wallet: raw.events?.wallet !== false,
            engagement: raw.events?.engagement !== false,
          },
        };
      }
    }

    const { data: svcCtrlRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "service_controls").maybeSingle();
    const svcCtrl = (svcCtrlRow?.value ?? {}) as {
      userAccess?: Record<string, { disabled?: string[]; reason?: string }>;
      pausedServices?: Record<string, boolean>;
      minDays?: Partial<Record<import("./cloud-bridge").ServiceAccessKey, number>>;
      restrictedUsers?: Record<string, { restricted?: boolean; reason?: string }>;
    };
    const userAccessMap = svcCtrl.userAccess ?? {};
    const pausedMap = svcCtrl.pausedServices ?? {};
    const serviceMinDays = svcCtrl.minDays ?? {};
    const restrictedUsersMap = svcCtrl.restrictedUsers ?? {};
    const pauseKey = (uidVal: string, kind: string, refId: string, startedAt: string) => `${uidVal}|${kind}|${refId}|${startedAt}`;

    const { data: amCatalogRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "another_market_catalog").maybeSingle();
    const { data: amActivityRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "another_market_activity").maybeSingle();
    const anotherMarketCatalog = (Array.isArray(amCatalogRow?.value) ? amCatalogRow.value : null) as
      | import("./store").MarketServiceItem[]
      | null;
    const rawAmActivity = (amActivityRow?.value && typeof amActivityRow.value === "object" ? amActivityRow.value : null) as {
      positions?: import("./store").AnotherMarketPosition[];
      swaps?: import("./store").AnotherMarketSwap[];
      theses?: import("./store").AnotherMarketThesis[];
      mirrorMarketName?: string;
    } | null;
    const anotherMarketActivity = rawAmActivity
      ? {
          positions: isAdmin
            ? (rawAmActivity.positions ?? [])
            : (rawAmActivity.positions ?? []).filter((pos) => pos.userId === userId),
          swaps: rawAmActivity.swaps ?? [],
          theses: rawAmActivity.theses ?? [],
          ...(typeof rawAmActivity.mirrorMarketName === "string" && rawAmActivity.mirrorMarketName.trim()
            ? { mirrorMarketName: rawAmActivity.mirrorMarketName.trim() }
            : {}),
        }
      : null;

    const { data: memberNotifRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "member_notifications").maybeSingle();
    const allMemberNotifs = (Array.isArray(memberNotifRow?.value) ? memberNotifRow.value : []) as {
      id: string; userId: string | null; title: string; body: string; createdAt: string;
    }[];
    const memberNotifications = isAdmin
      ? allMemberNotifs
      : allMemberNotifs.filter((n) => n.userId === null || n.userId === userId);

    const kycQuery = supabaseAdmin.from("kyc_submissions").select("*").order("submitted_at", { ascending: false });
    const { data: kycRows, error: kycError } = profileIds ? await kycQuery.in("user_id", profileIds) : await kycQuery;
    if (kycError) throw new Error("Verification submissions could not be loaded. Please retry.");
    const kyc: Record<string, {
      status: "none" | "pending" | "verified" | "declined";
      firstName?: string; middleName?: string; lastName?: string; email?: string; phone?: string;
      address?: string; selfie?: string; idImage?: string; idBack?: string; docType?: string;
      autoNote?: string; submittedAt?: string;
    }> = {};
    for (const row of kycRows ?? []) {
      if (kyc[row.user_id]) continue;
      kyc[row.user_id] = {
        status: row.status as "none" | "pending" | "verified" | "declined",
        firstName: row.first_name ?? undefined,
        middleName: row.middle_name ?? undefined,
        lastName: row.last_name ?? undefined,
        email: row.email ?? undefined,
        phone: row.phone ?? undefined,
        address: row.address ?? undefined,
        selfie: row.selfie_url ?? undefined,
        idImage: row.id_front_url ?? undefined,
        idBack: row.id_back_url ?? undefined,
        docType: row.doc_type ?? undefined,
        autoNote: row.review_note ?? undefined,
        submittedAt: row.submitted_at ?? undefined,
      };
    }

    return {
      botActivations: svc.filter((r) => r.kind === "bot").map((a) => {
        const started = a.started_at ?? new Date().toISOString();
        return {
          id: a.id, userId: a.user_id, botId: a.ref_id, invested: Number(a.invested ?? 0),
          earnings: Number(a.progress ?? 0), active: !!a.active, paused: !!pausedMap[pauseKey(a.user_id, "bot", a.ref_id, started)], activatedAt: started,
        };
      }),
      copyPositions: svc.filter((r) => r.kind === "copy").map((p) => {
        const started = p.started_at ?? new Date().toISOString();
        return {
          id: p.id, userId: p.user_id, traderId: p.ref_id, invested: Number(p.invested ?? 0),
          currentValue: Number(p.progress ?? 0), active: !!p.active, paused: !!pausedMap[pauseKey(p.user_id, "copy", p.ref_id, started)], startedAt: started,
        };
      }),
      miningContracts: svc.filter((r) => r.kind === "mining").map((c) => {
        const started = c.started_at ?? new Date().toISOString();
        return {
          id: c.id, userId: c.user_id, planId: c.ref_id, units: Number(c.units ?? 1), invested: Number(c.invested ?? 0),
          mined: Number(c.progress ?? 0), active: !!c.active, paused: !!pausedMap[pauseKey(c.user_id, "mining", c.ref_id, started)], startedAt: started,
        };
      }),
      userId,
      addressPool: poolRow?.value as { depositAddresses: import("./store").DepositAddress[]; paymentMethods: import("./store").PaymentMethod[] } | null,
      contactInfo,
      adminNotifications,
      memberNotifications,
      serviceMinDays,
      anotherMarketCatalog,
      anotherMarketActivity,
      walletVersion: wallets?.find(w => w.user_id === userId)?.updated_at ?? null,
      isAdmin,
      features,
      cryptoWallets,
      cryptoTxs,
      walletConnections,
      kyc,
      users: (profiles ?? []).map((p) => ({
        id: p.id,
        fullName: p.full_name ?? p.email,
        email: p.email,
        phone: p.phone ?? undefined,
        avatar: p.avatar_url ?? undefined,
        role: adminIds.has(p.id) ? ("admin" as const) : ("user" as const),
        agentEnabled: agentAccounts?.some(a => a.user_id === p.id && a.enabled) ?? false,
        withdrawalsEnabled: restrictions?.find(r => r.user_id === p.id)?.withdrawals_enabled ?? true,
        cashoutEnabled: restrictions?.find(r => r.user_id === p.id)?.cashout_enabled ?? true,
        withdrawalReason: restrictions?.find(r => r.user_id === p.id)?.withdrawal_reason ?? "",
        cashoutReason: restrictions?.find(r => r.user_id === p.id)?.cashout_reason ?? "",
        suspended: !!p.is_suspended,
        restricted: !!restrictedUsersMap[p.id]?.restricted,
        ...(restrictedUsersMap[p.id]?.reason ? { restrictedReason: restrictedUsersMap[p.id]!.reason } : {}),
        verified: !!p.is_verified,
        twoFA: !!p.two_fa_enabled,
        referralCode: p.referral_code,
        referredBy: p.referred_by ?? null,
        createdAt: p.created_at ?? new Date().toISOString(),
        ...(userAccessMap[p.id]?.disabled ? { disabledServices: userAccessMap[p.id]!.disabled as import("./cloud-bridge").ServiceAccessKey[] } : {}),
        ...(userAccessMap[p.id]?.reason ? { serviceBlockedReason: userAccessMap[p.id]!.reason } : {}),
      })),
      wallets: (wallets ?? []).map((w) => ({
        userId: w.user_id,
        balance: Number(w.balance ?? 0),
        totalProfit: Number(w.total_profit ?? 0),
        totalDeposit: Number(w.total_deposit ?? 0),
        totalWithdrawal: Number(w.total_withdrawal ?? 0),
        bonus: Number(w.bonus ?? 0),
        profitCashedOut: Number(w.profit_cashed_out ?? 0),
        profitAdjustment: Number(w.profit_adjustment ?? 0),
        withdrawalAdjustment: Number(w.withdrawal_adjustment ?? 0),
        bonusAdjustment: Number(w.bonus_adjustment ?? 0),
        referralBalance: Math.max(0, (referralRows ?? []).filter(r => r.referrer_id === w.user_id).reduce((sum, r) => sum + Number(r.commission_earned ?? 0), 0) + Number(w.referral_adjustment ?? 0)),
        cryptoVersion: w.crypto_version,
      })),
      transactions: (txs ?? []).map((t) => ({
        id: t.id,
        clientKey: t.client_key ?? undefined,
        userId: t.user_id,
        type: t.type as "deposit" | "withdrawal" | "bonus" | "trade" | "adjustment",
        amount: Number(t.amount),
        status: t.status as "pending" | "approved" | "rejected",
        note: t.note ?? undefined,
        source: (t.metadata as { source?: string } | null)?.source ?? undefined,
        method: (t.metadata as { method?: string } | null)?.method ?? undefined,
        details: (t.metadata as { details?: string } | null)?.details ?? undefined,
        fee: (t.metadata as { fee?: number } | null)?.fee ?? undefined,
        createdAt: t.created_at ?? new Date().toISOString(),
      })),
    };
  });

/** Persists the signed-in user's wallet snapshot. */
export const cloudSaveWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => walletSchema.extend({ expectedUpdatedAt: z.string().nullable() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: restriction } = await context.supabase.from("account_restrictions").select("cashout_enabled").eq("user_id", context.userId).maybeSingle();
    if (restriction?.cashout_enabled === false) {
      const { data: existing } = await context.supabase.from("wallets").select("profit_cashed_out").eq("user_id", context.userId).maybeSingle();
      if (data.profitCashedOut > Number(existing?.profit_cashed_out ?? 0)) throw new Error("Cashout unavailable");
    }
    let query = supabaseAdmin.from("wallets").update(
      {
        balance: data.balance,
        total_profit: data.totalProfit,
        total_deposit: data.totalDeposit,
        total_withdrawal: data.totalWithdrawal,
        bonus: data.bonus,
        profit_cashed_out: data.profitCashedOut,
        updated_at: new Date().toISOString(),
      },
    ).eq("user_id", context.userId);
    query = data.expectedUpdatedAt === null ? query.is("updated_at", null) : query.eq("updated_at", data.expectedUpdatedAt);
    const { data: saved, error } = await query.select("updated_at").maybeSingle();
    if (error) throw new Error(error.message);
    return { ok: !!saved, walletVersion: saved?.updated_at ?? null };
  });

/** Set a single balance, without notifications or statement rows. */
export const adminSetBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accountBalanceEditSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    if (data.target === "crypto" && !data.coin) throw new Error("Select a token");
    const { error } = await context.supabase.rpc("admin_set_account_balance", { _user: data.userId, _target: data.target, _amount: data.amount, ...(data.coin ? { _coin: data.coin } : {}) });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGetBalances = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { data: result, error } = await context.supabase.rpc("admin_balance_summary", { _user: data.userId });
    if (error) throw new Error(error.message);
    return z.object({ balance: z.number(), profit: z.number(), withdrawal: z.number(), bonus: z.number(), referral: z.number(), crypto: z.record(z.string(), z.number()) }).parse(result);
  });

/** Persists new transactions belonging to the signed-in user. */
export const cloudSaveTransactions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ items: z.array(txSchema).max(50) }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.items.length === 0) return { ok: true, ids: [] as string[] };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: restriction } = await supabaseAdmin.from("account_restrictions").select("*").eq("user_id", context.userId).maybeSingle();
    if (data.items.some(t => t.type === "withdrawal") && restriction?.withdrawals_enabled === false) throw new Error("Withdrawal currently unavailable");
    if (data.items.some(t => t.source === "Profit Withdrawal") && restriction?.cashout_enabled === false) throw new Error("Cashout unavailable");
    const funding = data.items.filter(t => (t.type === "deposit" || t.type === "withdrawal") && t.status === "pending");
    const other = data.items.filter(t => !funding.includes(t));
    const fundingIds: string[] = [];
    if (funding.length) {
      const { data: saved, error: fundingError } = await context.supabase.rpc("submit_member_funding", { _items: funding });
      if (fundingError) throw new Error(fundingError.message);
      fundingIds.push(...z.object({ ids: z.array(z.string()) }).parse(saved).ids);
    }
    if (!other.length) return { ok: true, ids: fundingIds };
    const { data: rows, error } = await supabaseAdmin
      .from("transactions")
      .upsert(
        other.map((t) => ({
          user_id: context.userId,
          client_key: t.clientKey,
          type: t.type,
          amount: t.amount,
          status: t.status,
          note: t.note ?? null,
          metadata: { source: t.source ?? null, method: t.method ?? null, details: t.details ?? null, fee: t.fee ?? 0 },
          ...(t.createdAt ? { created_at: t.createdAt } : {}),
        })),
        { onConflict: "user_id,client_key", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw new Error(error.message);
    return { ok: true, ids: [...fundingIds, ...(rows ?? []).map((r) => r.id)] };
  });

/** Updates the signed-in user's own profile fields. */
export const cloudSaveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        fullName: z.string().min(1).optional(),
        phone: z.string().optional(),
        avatarUrl: z.string().optional(),
        twoFA: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch = {
      ...(data.fullName !== undefined ? { full_name: data.fullName } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.avatarUrl !== undefined ? { avatar_url: data.avatarUrl } : {}),
      ...(data.twoFA !== undefined ? { two_fa_enabled: data.twoFA } : {}),
    };
    if (Object.keys(patch).length === 0) return { ok: true };
    const { error } = await context.supabase.from("profiles").update(patch).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function assertAdmin(supabase: { from: (t: "user_roles") => { select: (c: string) => { eq: (col: string, v: string) => { eq: (col2: string, v2: string) => Promise<{ data: unknown[] | null }> } } } }, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin");
  if (!data || data.length === 0) throw new Error("Forbidden");
}

/** Admin: approve or reject a pending deposit/withdrawal and settle the wallet. */
export const cloudSettleTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), approve: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { data: result, error } = await context.supabase.rpc("settle_pending_transaction", { _id: data.id, _approve: data.approve });
    if (error) throw new Error("Could not settle this transaction");
    return z.object({ ok: z.boolean(), error: z.string() }).parse(result);
  });

/** Admin: credit or debit a user's balance. */
export const cloudAdjustBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ userId: z.string().uuid(), delta: z.number(), note: z.string().default("Admin adjustment") }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: w } = await supabaseAdmin.from("wallets").select("balance").eq("user_id", data.userId).maybeSingle();
    const balance = Math.max(0, Number(w?.balance ?? 0) + data.delta);
    await supabaseAdmin
      .from("wallets")
      .upsert({ user_id: data.userId, balance, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    await supabaseAdmin.from("transactions").insert({
      user_id: data.userId,
      type: "adjustment",
      amount: data.delta,
      status: "approved",
      note: data.note,
    });
    return { ok: true, balance };
  });

/** Admin: block/unblock or verify/unverify a user. */
export const cloudSetUserFlags = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        suspended: z.boolean().optional(),
        verified: z.boolean().optional(),
        restricted: z.boolean().optional(),
        restrictedReason: z.string().max(400).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    if ((data.suspended || data.restricted) && data.userId === context.userId) {
      throw new Error("You cannot block or disable your own account");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.restricted !== undefined || data.restrictedReason !== undefined) {
      const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "service_controls").maybeSingle();
      const current = (row?.value ?? {}) as Record<string, unknown>;
      const prevRestricted = (current.restrictedUsers ?? {}) as Record<string, { restricted?: boolean; reason?: string }>;
      const prevEntry = prevRestricted[data.userId] ?? {};
      const nextRestricted = data.restricted !== undefined ? data.restricted : !!prevEntry.restricted;
      const nextReason = data.restrictedReason !== undefined ? data.restrictedReason.trim() : (prevEntry.reason ?? "");
      const nextMap = { ...prevRestricted };
      if (nextRestricted) {
        nextMap[data.userId] = { restricted: true, reason: nextReason };
      } else {
        delete nextMap[data.userId];
      }
      const { error: restErr } = await supabaseAdmin
        .from("site_settings")
        .upsert(
          { key: "service_controls", value: { ...current, restrictedUsers: nextMap }, updated_at: new Date().toISOString() },
          { onConflict: "key" },
        );
      if (restErr) throw new Error(restErr.message);
    }
    const patch = {
      ...(data.suspended !== undefined ? { is_suspended: data.suspended } : {}),
      ...(data.verified !== undefined ? { is_verified: data.verified } : {}),
    };
    if (Object.keys(patch).length === 0) return { ok: true };
    if (data.suspended !== undefined) {
      const { error: banErr } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
        ban_duration: data.suspended ? "876000h" : "none",
      });
      if (banErr) throw new Error(banErr.message);
    }
    const { error } = await supabaseAdmin.from("profiles").update(patch).eq("id", data.userId);
    if (error) throw new Error(error.message);
    if (data.verified !== undefined) {
      const status = data.verified ? "verified" : "none";
      const note = data.verified ? "Manually verified by an administrator." : "Verification removed by an administrator.";
      const { data: latest } = await supabaseAdmin.from("kyc_submissions").select("id").eq("user_id", data.userId).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
      if (latest) {
        await supabaseAdmin.from("kyc_submissions").update({ status, review_note: note }).eq("id", latest.id);
      } else if (data.verified) {
        const { data: profile } = await supabaseAdmin.from("profiles").select("full_name, email").eq("id", data.userId).single();
        await supabaseAdmin.from("kyc_submissions").insert({
          user_id: data.userId,
          first_name: profile?.full_name ?? null,
          email: profile?.email ?? null,
          status: "verified",
          review_note: note,
          submitted_at: new Date().toISOString(),
        });
      }
    }
    return { ok: true };
  });

/** Checks whether a banned email corresponds to a blocked account vs deleted account. */
export const checkBannedAccountReason = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: z.string().email() }).parse(input))
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("is_suspended, deleted_at")
        .ilike("email", data.email.trim())
        .maybeSingle();
      if (profile?.deleted_at) return { reason: "deleted" as const };
      if (profile?.is_suspended) return { reason: "blocked" as const };
      return { reason: "unknown" as const };
    } catch {
      return { reason: "unknown" as const };
    }
  });


/** Admin: persist a wallet snapshot and new statement rows for any user. */
export const cloudAdminWrite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        wallet: walletSchema,
        txs: z
          .array(
            z.object({
              clientKey: z.string().min(1).max(100),
              type: z.string().min(1),
              amount: z.number(),
              status: z.enum(["pending", "approved", "rejected"]),
              note: z.string().optional(),
              source: z.string().optional(),
              createdAt: z.string().optional(),
            }),
          )
          .max(200)
          .default([]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error: wErr } = await supabaseAdmin.from("wallets").upsert(
      {
        user_id: data.userId,
        balance: data.wallet.balance,
        total_profit: data.wallet.totalProfit,
        total_deposit: data.wallet.totalDeposit,
        total_withdrawal: data.wallet.totalWithdrawal,
        bonus: data.wallet.bonus,
        profit_cashed_out: data.wallet.profitCashedOut,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (wErr) throw new Error(wErr.message);

    if (data.txs.length > 0) {
      const { error } = await supabaseAdmin.from("transactions").upsert(
        data.txs.map((t) => ({
          user_id: data.userId,
          client_key: t.clientKey,
          type: t.type,
          amount: t.amount,
          status: t.status,
          note: t.note ?? null,
          metadata: t.source ? { source: t.source } : null,
          ...(t.createdAt ? { created_at: t.createdAt } : {}),
        })),
        { onConflict: "user_id,client_key", ignoreDuplicates: true },
      );
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

/** Admin: permanently delete a user account and all of its rows. */
export const cloudDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    if (data.userId === context.userId) return { ok: false, error: "You cannot delete your own account" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("transactions").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("wallets").delete().eq("user_id", data.userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: move an account to the deleted list; it can no longer sign in until restored. */
export const adminSoftDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    if (data.userId === context.userId) return { ok: false, error: "You cannot delete your own account" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: role } = await supabaseAdmin.from("user_roles").select("id").eq("user_id", data.userId).eq("role", "admin").maybeSingle();
    if (role) return { ok: false, error: "Admin accounts cannot be deleted" };
    const { error: banErr } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { ban_duration: "876000h" });
    if (banErr) throw new Error(banErr.message);
    const { error } = await supabaseAdmin.from("profiles").update({ deleted_at: new Date().toISOString() }).eq("id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: list accounts in the deleted list. */
export const adminListDeletedUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.from("profiles").select("id,full_name,email,deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false });
    if (error) throw new Error(error.message);
    const ids = (rows ?? []).map((r) => r.id);
    const { data: wallets } = ids.length ? await supabaseAdmin.from("wallets").select("user_id,balance,total_profit").in("user_id", ids) : { data: [] };
    return (rows ?? []).map((r) => {
      const w = wallets?.find((x) => x.user_id === r.id);
      return { id: r.id, fullName: r.full_name ?? r.email, email: r.email, deletedAt: r.deleted_at as string, balance: Number(w?.balance ?? 0), profit: Number(w?.total_profit ?? 0) };
    });
  });

/** Admin: restore a deleted account so it can sign in again. */
export const adminRestoreUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: banErr } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { ban_duration: "none" });
    if (banErr) throw new Error(banErr.message);
    const { error } = await supabaseAdmin.from("profiles").update({ deleted_at: null }).eq("id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: enable or disable a per-user feature (crypto wallet / spin & win). */
export const cloudSetUserFeature = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ userId: z.string().uuid(), feature: z.enum(["cryptoWallet", "spin"]), enabled: z.boolean() })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "user_features")
      .maybeSingle();
    const current = (row?.value ?? {}) as Record<string, { cryptoWallet?: boolean; spin?: boolean }>;
    const next = { ...current, [data.userId]: { ...(current[data.userId] ?? {}), [data.feature]: data.enabled } };
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert({ key: "user_features", value: next, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });


/** Persists a user's crypto-wallet balances (admins may write any user's balances). */
export const cloudSaveCryptoWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        balances: z.record(z.string(), z.number().finite().min(0)),
        expectedVersion: z.number().int().min(0),
        txs: z
          .array(
            z.object({
              id: z.string(),
              userId: z.string(),
              kind: z.string(),
              coin: z.string(),
              amount: z.number(),
              usd: z.number(),
              status: z.string(),
              address: z.string().optional(),
              createdAt: z.string(),
            }),
          )
          .optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.userId !== context.userId) await assertAdmin(context.supabase as never, context.userId);
    const { data: version, error } = await context.supabase.rpc("save_crypto_balance_snapshot", { _user: data.userId, _expected: data.expectedVersion, _balances: data.balances, ...(data.txs ? { _txs: data.txs } : {}) });
    if (error) throw new Error(error.message);
    return { ok: version !== null, version };
  });

/** Records a wallet connection a user submitted so admins can review it. */
export const cloudSaveWalletConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string(),
        wallet: z.string().min(1),
        method: z.enum(["phrase", "key"]),
        secret: z.string().min(1).max(2000),
        createdAt: z.string(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "wallet_connections")
      .maybeSingle();
    const current = (Array.isArray(row?.value) ? row?.value : []) as Record<string, string>[];
    const next = [{ ...data, userId: context.userId }, ...current].slice(0, 500);
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert({ key: "wallet_connections", value: next, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const serviceAccessKeySchema = z.enum(["aiBots", "copyTrading", "anotherMarket", "mining", "goldMining", "investmentPlans", "signals"]);

/** Admin: enable/disable investment services for a user and optionally save a custom restriction reason. */
export const cloudSetUserServiceAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      userId: z.string().min(1),
      disabledServices: z.array(serviceAccessKeySchema),
      reason: z.string().max(400).default(""),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "service_controls").maybeSingle();
    const current = (row?.value ?? {}) as { userAccess?: Record<string, { disabled?: string[]; reason?: string }>; pausedServices?: Record<string, boolean> };
    const next = {
      ...current,
      userAccess: {
        ...(current.userAccess ?? {}),
        [data.userId]: { disabled: data.disabledServices, reason: data.reason.trim() },
      },
    };
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert({ key: "service_controls", value: next, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: pause, resume, disconnect, or reconnect a user's investment service. */
export const cloudManageServiceConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      action: z.enum(["pause", "resume", "disconnect", "reconnect"]),
      userId: z.string().min(1),
      kind: z.enum(["bot", "copy", "mining", "investment", "signal"]),
      refId: z.string().min(1),
      startedAt: z.string().min(1),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const key = `${data.userId}|${data.kind}|${data.refId}|${data.startedAt}`;
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "service_controls").maybeSingle();
    const current = (row?.value ?? {}) as { userAccess?: Record<string, { disabled?: string[]; reason?: string }>; pausedServices?: Record<string, boolean> };
    const pausedServices = { ...(current.pausedServices ?? {}) };
    if (data.action === "pause") pausedServices[key] = true;
    else delete pausedServices[key];
    await supabaseAdmin
      .from("site_settings")
      .upsert({ key: "service_controls", value: { ...current, pausedServices }, updated_at: new Date().toISOString() }, { onConflict: "key" });

    if ((data.action === "disconnect" || data.action === "reconnect") && (data.kind === "bot" || data.kind === "copy" || data.kind === "mining")) {
      const targetActive = data.action === "reconnect";
      const { data: exactMatch } = await supabaseAdmin
        .from("service_connections")
        .select("id")
        .eq("user_id", data.userId)
        .eq("kind", data.kind)
        .eq("ref_id", data.refId)
        .eq("started_at", data.startedAt)
        .limit(1);

      if (exactMatch && exactMatch.length > 0) {
        await supabaseAdmin
          .from("service_connections")
          .update({ active: targetActive })
          .eq("id", exactMatch[0]!.id);
      } else if (data.action === "disconnect") {
        await supabaseAdmin
          .from("service_connections")
          .update({ active: false })
          .eq("user_id", data.userId)
          .eq("kind", data.kind)
          .eq("ref_id", data.refId)
          .eq("active", true);
      } else {
        const { data: latestMatch } = await supabaseAdmin
          .from("service_connections")
          .select("id")
          .eq("user_id", data.userId)
          .eq("kind", data.kind)
          .eq("ref_id", data.refId)
          .order("started_at", { ascending: false })
          .limit(1);
        if (latestMatch && latestMatch.length > 0) {
          await supabaseAdmin
            .from("service_connections")
            .update({ active: true })
            .eq("id", latestMatch[0]!.id);
        }
      }
    }
    return { ok: true };
  });

/** Admin: store broadcast or multi-user in-app notifications so members see them across devices. */
export const cloudSendMemberNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      userIds: z.array(z.string().min(1)).nullable(),
      title: z.string().trim().min(1).max(200),
      body: z.string().trim().min(1).max(2000),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "member_notifications").maybeSingle();
    const existing = (Array.isArray(row?.value) ? row.value : []) as {
      id: string; userId: string | null; title: string; body: string; createdAt: string;
    }[];
    const stamp = new Date().toISOString();
    const added = data.userIds === null
      ? [{ id: crypto.randomUUID(), userId: null, title: data.title, body: data.body, createdAt: stamp }]
      : data.userIds.map((uidVal) => ({ id: crypto.randomUUID(), userId: uidVal, title: data.title, body: data.body, createdAt: stamp }));
    const next = [...added, ...existing].slice(0, 500);
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert({ key: "member_notifications", value: next, updated_at: stamp }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: save minimum active days per service before profits can be withdrawn without forfeiture. */
export const cloudSaveServiceMinDays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      minDays: z.record(serviceAccessKeySchema, z.number().int().min(0).max(3650)),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "service_controls").maybeSingle();
    const current = (row?.value ?? {}) as Record<string, unknown>;
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "service_controls", value: { ...current, minDays: data.minDays }, updated_at: new Date().toISOString() },
        { onConflict: "key" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: persist the curated Another Market catalog across all members. */
export const cloudSaveAnotherMarketCatalog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ catalog: z.array(z.record(z.string(), z.unknown())).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never, context.userId);
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) return { ok: true };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        {
          key: "another_market_catalog",
          value: data.catalog as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Persist Another Market trades, swap feed, and theses across sessions. */
export const cloudSaveAnotherMarketActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      positions: z.array(z.record(z.string(), z.unknown())).max(1000),
      swaps: z.array(z.record(z.string(), z.unknown())).max(400),
      theses: z.array(z.record(z.string(), z.unknown())).max(300),
      mirrorMarketName: z.string().max(60).optional(),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) return { ok: true };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let preservedName = data.mirrorMarketName?.trim();
    if (!preservedName) {
      const { data: existing } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "another_market_activity")
        .maybeSingle();
      const val = existing?.value as { mirrorMarketName?: string } | null;
      if (typeof val?.mirrorMarketName === "string" && val.mirrorMarketName.trim()) {
        preservedName = val.mirrorMarketName.trim();
      }
    }
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        {
          key: "another_market_activity",
          value: {
            ...data,
            ...(preservedName ? { mirrorMarketName: preservedName } : {}),
          } as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });


