import { createClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";

const noStore = { "Cache-Control": "no-store, max-age=0" };

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: noStore });
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function amount(value: unknown) {
  const result = typeof value === "number" ? value : Number(value);
  return Number.isFinite(result) && result > 0 && result <= 1_000_000_000 ? result : null;
}

async function authorize(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Server authentication is not configured.");
  if (!token || token.split(".").length !== 3) throw new Error("Sign in to continue.");

  const client = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string") throw new Error("Your session has expired. Sign in again.");
  return { client, userId };
}

export const Route = createFileRoute("/api/mobile")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (Number(request.headers.get("content-length") ?? 0) > 32_768) {
          return json({ error: "Request is too large." }, 413);
        }

        try {
          const input = await request.json() as Record<string, unknown>;
          const operation = text(input.operation, 32);
          const { client, userId } = await authorize(request);

          if (operation === "bootstrap") {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { error: walletCreateError } = await supabaseAdmin
              .from("wallets")
              .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
            if (walletCreateError) throw new Error("Your wallet could not be loaded.");

            const [profileResult, walletResult, transactionResult, servicesResult, restrictionsResult, addressResult] = await Promise.all([
              supabaseAdmin.from("profiles")
                .select("id,email,full_name,phone,is_verified,is_suspended,two_fa_enabled,referral_code")
                .eq("id", userId).maybeSingle(),
              supabaseAdmin.from("wallets")
                .select("user_id,balance,total_profit,total_deposit,total_withdrawal,bonus,profit_cashed_out,updated_at")
                .eq("user_id", userId).maybeSingle(),
              supabaseAdmin.from("transactions")
                .select("id,client_key,type,amount,status,note,metadata,created_at")
                .eq("user_id", userId).order("created_at", { ascending: false }).limit(100),
              supabaseAdmin.from("service_connections")
                .select("kind,ref_id,units,invested,progress,active,started_at")
                .eq("user_id", userId).order("started_at", { ascending: false }).limit(100),
              supabaseAdmin.from("account_restrictions")
                .select("withdrawals_enabled,cashout_enabled,withdrawal_reason")
                .eq("user_id", userId).maybeSingle(),
              supabaseAdmin.from("site_settings")
                .select("value").eq("key", "address_pool").maybeSingle(),
            ]);

            if (profileResult.error || walletResult.error || transactionResult.error || servicesResult.error || restrictionsResult.error || addressResult.error) {
              throw new Error("Your account data could not be loaded. Please retry.");
            }
            const profile = profileResult.data;
            const wallet = walletResult.data;
            if (!profile || !wallet) throw new Error("Your account is not ready yet. Please contact support.");

            const transactions = (transactionResult.data ?? []).map((item) => {
              const metadata = item.metadata && typeof item.metadata === "object" ? item.metadata as Record<string, unknown> : {};
              return {
                id: item.id,
                clientKey: item.client_key,
                type: item.type,
                amount: Number(item.amount),
                status: item.status,
                note: item.note ?? "",
                source: text(metadata.source, 80),
                method: text(metadata.method, 80),
                createdAt: item.created_at,
              };
            });

            return json({
              user: {
                id: profile.id,
                email: profile.email,
                fullName: profile.full_name ?? profile.email,
                phone: profile.phone,
                verified: !!profile.is_verified,
                suspended: !!profile.is_suspended,
                twoFa: !!profile.two_fa_enabled,
                referralCode: profile.referral_code,
              },
              wallet: {
                balance: Number(wallet.balance ?? 0),
                totalProfit: Number(wallet.total_profit ?? 0),
                totalDeposit: Number(wallet.total_deposit ?? 0),
                totalWithdrawal: Number(wallet.total_withdrawal ?? 0),
                bonus: Number(wallet.bonus ?? 0),
                profitCashedOut: Number(wallet.profit_cashed_out ?? 0),
                updatedAt: wallet.updated_at,
              },
              transactions,
              services: servicesResult.data ?? [],
              withdrawalsEnabled: restrictionsResult.data?.withdrawals_enabled !== false,
              withdrawalReason: restrictionsResult.data?.withdrawal_reason ?? "",
              cashoutEnabled: restrictionsResult.data?.cashout_enabled !== false,
              addressPool: addressResult.data?.value ?? null,
            });
          }

          if (operation === "funding") {
            const kind = text(input.type, 20);
            const value = amount(input.amount);
            const clientKey = text(input.clientKey, 100);
            const method = text(input.method, 80);
            const details = text(input.details, 2000);
            if ((kind !== "deposit" && kind !== "withdrawal") || value === null || !clientKey || !method || !details) {
              return json({ error: "Enter a valid amount, method and payment details." }, 400);
            }

            const { data, error } = await client.rpc("submit_member_funding", {
              _items: [{
                clientKey,
                type: kind,
                amount: value,
                status: "pending",
                note: `${kind === "deposit" ? "Deposit" : "Withdrawal"} request from Android`,
                source: "Android app",
                method,
                details,
                fee: 0,
                createdAt: new Date().toISOString(),
              }],
            });
            if (error) return json({ error: error.message }, 400);
            return json({ ok: true, result: data });
          }

          if (operation === "transfer") {
            const email = text(input.email, 254).toLowerCase();
            const value = amount(input.amount);
            const requestId = text(input.requestId, 36);
            if (!email.includes("@") || value === null || !/^[0-9a-f-]{36}$/i.test(requestId)) {
              return json({ error: "Enter a valid recipient, amount and request ID." }, 400);
            }
            const { data, error } = await client.rpc("transfer_account_funds", {
              _email: email,
              _amount: value,
              _request: requestId,
            });
            if (error) return json({ error: error.message }, 400);
            return json({ ok: true, result: data });
          }

          if (operation === "transferQuote") {
            const email = text(input.email, 254).toLowerCase();
            const value = amount(input.amount);
            if (!email.includes("@") || value === null) {
              return json({ error: "Enter a valid recipient and amount." }, 400);
            }
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { data: row, error } = await supabaseAdmin.from("site_settings")
              .select("value").eq("key", "transfer_fees").maybeSingle();
            if (error) return json({ error: "The transfer fee could not be calculated." }, 500);
            const feeSettings = row?.value && typeof row.value === "object" ? row.value as Record<string, unknown> : {};
            const pct = Number(feeSettings.pct ?? 1.5);
            const flat = Number(feeSettings.flat ?? 2);
            const fee = Math.round((value * (Number.isFinite(pct) ? pct : 1.5) / 100 + (Number.isFinite(flat) ? flat : 2)) * 100) / 100;
            return json({ amount: value, fee, total: Math.round((value + fee) * 100) / 100 });
          }

          return json({ error: "Unknown operation." }, 404);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Request failed.";
          const status = /sign in|session has expired/i.test(message) ? 401 : 500;
          return json({ error: message }, status);
        }
      },
    },
  },
});
