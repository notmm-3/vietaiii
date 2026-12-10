import { create } from "zustand";

/** Display-only currency conversion. Stored amounts stay in USD. */
type CurrencyState = {
  currency: string;
  rates: Record<string, number>;
  enabled: boolean;
  defaultCurrency: string;
  /** CoinMarketCap USD reference prices by symbol (empty = original pricing system). */
  crypto: Record<string, { price: number; change24h: number }>;
  market: Record<string, { price: number; change24h: number }>;
  setCurrency: (c: string) => void;
  setRates: (enabled: boolean, rates: Record<string, number>) => void;
};

export const CURRENCY_KEY = "vietai-currency";

export const useCurrency = create<CurrencyState>((set) => ({
  currency: "USD",
  rates: {},
  enabled: false,
  defaultCurrency: "USD",
  crypto: {},
  market: {},
  setCurrency: (currency) => {
    try { localStorage.setItem(CURRENCY_KEY, currency); } catch { /* ignore */ }
    set({ currency });
  },
  setRates: (enabled, rates) => set({ enabled, rates }),
}));

/** Returns the active display currency and USD->currency rate (USD/1 when unavailable). */
export function activeFx(): { code: string; rate: number } {
  const s = useCurrency.getState();
  const rate = s.rates[s.currency];
  if (!s.enabled || s.currency === "USD" || !rate) return { code: "USD", rate: 1 };
  return { code: s.currency, rate };
}

export function convertUsd(n: number) {
  return n * activeFx().rate;
}

/** Shared actionable quote: configured provider first, last fetched market quote second. Never use sample rates. */
export function cryptoRate(coin: string): number {
  const state = useCurrency.getState();
  const price = state.crypto[coin]?.price ?? state.market[coin]?.price ?? 0;
  return Number.isFinite(price) && price > 0 ? price : 0;
}

/** Human details for a currency code (name, symbol, flag emoji). */
export function currencyInfo(code: string) {
  let name = code, symbol = code;
  try { name = new Intl.DisplayNames(["en"], { type: "currency" }).of(code) ?? code; } catch { /* ignore */ }
  try { symbol = new Intl.NumberFormat("en", { style: "currency", currency: code }).formatToParts(0).find((p) => p.type === "currency")?.value ?? code; } catch { /* ignore */ }
  const special: Record<string, string> = { EUR: "🇪🇺", XAF: "🌍", XOF: "🌍", XCD: "🌎", XPF: "🌏", XDR: "🌐" };
  const cc = code.slice(0, 2);
  const flag = special[code] ?? (/^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "");
  return { name, symbol, flag };
}
