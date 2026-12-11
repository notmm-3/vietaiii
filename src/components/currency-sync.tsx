import { useEffect, type ReactNode } from "react";
import { useCurrency, CURRENCY_KEY } from "@/lib/currency";
import { getFxRates } from "@/lib/fx.functions";
import { supabase } from "@/integrations/supabase/client";

/** Loads rates + saved currency after hydration; remounts children when the display currency changes. */
export function CurrencySync({ children }: { children: ReactNode }) {
  const currency = useCurrency((s) => s.currency);
  const enabled = useCurrency((s) => s.enabled);
  const hasRate = useCurrency((s) => !!s.rates[s.currency]);

  useEffect(() => {
    let local: string | null = null;
    try { local = localStorage.getItem(CURRENCY_KEY); if (local) useCurrency.setState({ currency: local }); } catch { /* ignore */ }
    const load = () => getFxRates().then((r) => {
      useCurrency.setState({ enabled: r.enabled, rates: r.rates, crypto: r.crypto ?? {}, defaultCurrency: r.defaultCurrency || "USD" });
      if (!local && !useCurrency.getState().currency.match(/^[A-Z]{3}$/)) useCurrency.setState({ currency: r.defaultCurrency });
      if (!local && useCurrency.getState().currency === "USD" && r.defaultCurrency) useCurrency.setState({ currency: r.defaultCurrency });
    }).catch(() => {});
    load();
    const t = setInterval(load, 60_000);

    // Account preference (saved on the profile) wins and follows the user across devices.
    const applyUser = (meta: any) => {
      const c = meta?.preferred_currency;
      if (typeof c === "string" && /^[A-Z]{3}$/.test(c)) { local = c; useCurrency.getState().setCurrency(c); }
    };
    let unsubscribeAuth: (() => void) | undefined;
    const onFocus = () => {
      try {
        void supabase.auth.getSession().then(({ data }) => { if (data.session) void fresh(); }).catch(() => {});
      } catch { /* ignore */ }
    };
    // Fetch fresh account data so a change made on another device is picked up.
    const fresh = () => {
      try {
        return supabase.auth.getUser().then(({ data }) => applyUser(data.user?.user_metadata)).catch(() => {});
      } catch {
        return Promise.resolve();
      }
    };
    try {
      void supabase.auth.getSession().then(({ data }) => { if (data.session) { applyUser(data.session.user?.user_metadata); void fresh(); } }).catch(() => {});
      const { data: sub } = supabase.auth.onAuthStateChange((e, s) => { applyUser(s?.user?.user_metadata); if (e === "SIGNED_IN") void fresh(); });
      unsubscribeAuth = () => sub.subscription.unsubscribe();
      window.addEventListener("focus", onFocus);
    } catch { /* ignore in standalone mode */ }

    // Other tabs.
    const onStorage = (e: StorageEvent) => { if (e.key === CURRENCY_KEY && e.newValue) useCurrency.setState({ currency: e.newValue }); };
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(t); unsubscribeAuth?.(); window.removeEventListener("storage", onStorage); window.removeEventListener("focus", onFocus); };
  }, []);

  const key = enabled && hasRate ? currency : "USD";
  return <div key={key} className="contents">{children}</div>;
}
