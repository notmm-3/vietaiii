import { useEffect, useState } from "react";
import { activeFx, useCurrency } from "@/lib/currency";

export type PriceInfo = { symbol: string; price: number; change24h: number };

const FALLBACK: Record<string, PriceInfo> = {
  bitcoin: { symbol: "BTC", price: 64820, change24h: 1.2 },
  ethereum: { symbol: "ETH", price: 1937, change24h: -0.4 },
  binancecoin: { symbol: "BNB", price: 592, change24h: 0.8 },
  solana: { symbol: "SOL", price: 148, change24h: 2.3 },
  ripple: { symbol: "XRP", price: 0.62, change24h: 1.1 },
  cardano: { symbol: "ADA", price: 0.44, change24h: -0.7 },
};

export function useCryptoPrices() {
  const [prices, setPrices] = useState<Record<string, PriceInfo>>(FALLBACK);
  const cmc = useCurrency((s) => s.crypto);

  useEffect(() => {
    let cancelled = false;
    const ids = Object.keys(FALLBACK).join(",");
    const fetchPrices = async () => {
      try {
        const res = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const next: Record<string, PriceInfo> = { ...FALLBACK };
        for (const key of Object.keys(FALLBACK)) {
          if (data[key]) {
            next[key] = { symbol: FALLBACK[key].symbol, price: data[key].usd, change24h: data[key].usd_24h_change ?? 0 };
          }
        }
        setPrices(next);
      } catch { /* keep fallback */ }
    };
    fetchPrices();
    const t = setInterval(fetchPrices, 60000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  // CoinMarketCap reference prices take over when the admin enables them.
  if (!Object.keys(cmc).length) return prices;
  const out = { ...prices };
  for (const [id, p] of Object.entries(prices)) { const q = cmc[p.symbol]; if (q) out[id] = { symbol: p.symbol, price: q.price, change24h: q.change24h }; }
  return out;
}

/** CoinGecko ids for the coins supported in the crypto wallet. */
export const COIN_IDS: Record<string, string> = {
  BTC: "bitcoin", ETH: "ethereum", USDT: "tether", SOL: "solana", LTC: "litecoin", DOGE: "dogecoin",
  USDC: "usd-coin", BNB: "binancecoin", XRP: "ripple", TRX: "tron", ADA: "cardano",
  MATIC: "matic-network", AVAX: "avalanche-2", DOT: "polkadot", LINK: "chainlink",
  TON: "the-open-network", ATOM: "cosmos", SHIB: "shiba-inu",
};

export type LiveRate = { price: number; change24h: number; dir: 1 | -1 | 0 };

/**
 * Shared real quotes refreshed every 60s. Base values identify symbols only;
 * sample prices are never used for payment calculations.
 */
export function useLiveRates(base: Record<string, number>) {
  const market = useCurrency(s => s.market);
  const cmc = useCurrency(s => s.crypto);

  useEffect(() => {
    let cancelled = false;
    const symbols = Object.keys(base).filter((c) => COIN_IDS[c]);
    const ids = symbols.map((c) => COIN_IDS[c]).join(",");

    const load = async () => {
      if (symbols.every(c => useCurrency.getState().crypto[c]?.price)) return;
      try {
        const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        useCurrency.setState((prev) => {
          const next = { ...prev.market };
          for (const c of symbols) {
            const id = COIN_IDS[c];
            if (!id) continue;
            const row = data[id];
            if (!Number.isFinite(row?.usd) || row.usd <= 0) continue;
            const price = row.usd as number;
            next[c] = { price, change24h: row.usd_24h_change ?? 0 };
          }
          return { market: next };
        });
      } catch { /* keep last known values */ }
    };

    void load();
    const unsub = useCurrency.subscribe((s, p) => { if (s.crypto !== p.crypto) void load(); });
    const refresh = setInterval(() => void load(), 60000);
    return () => { cancelled = true; unsub(); clearInterval(refresh); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rates: Record<string, LiveRate> = {};
  for (const c of Object.keys(base)) {
    const quote = cmc[c] ?? market[c];
    if (quote && Number.isFinite(quote.price) && quote.price > 0) rates[c] = { ...quote, dir: 0 };
  }
  return rates;
}

/** Formats a USD amount in the member's chosen display currency (central conversion). */
export const fmtUsd = (n: number, digits = 2) => {
  const { code, rate } = activeFx();
  try {
    return (n * rate).toLocaleString("en-US", { style: "currency", currency: code, maximumFractionDigits: digits, minimumFractionDigits: digits });
  } catch {
    return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits, minimumFractionDigits: digits });
  }
};

export const fmtNum = (n: number, digits = 2) =>
  n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

/**
 * Picks a font-size class for a money figure so very large balances shrink
 * instead of overflowing their card or dialog.
 */
export const moneySizeClass = (n: number, base = "text-3xl"): string => {
  const len = fmtUsd(Math.abs(n)).length;
  if (len <= 12) return base;
  if (len <= 16) return "text-2xl";
  if (len <= 20) return "text-xl";
  return "text-lg";
};