import { beforeEach, describe, expect, it } from "vitest";
import { cryptoRate, useCurrency } from "./currency";
import { useStore } from "./store";

beforeEach(() => {
  useCurrency.setState({ crypto: { BTC: { price: 100000, change24h: 0 }, ETH: { price: 2500, change24h: 0 } }, market: {} });
  useStore.setState({ currentUserId: "quote-test", cryptoWallets: { "quote-test": { BTC: 1, ETH: 0 } }, cryptoTxs: [], wallets: { "quote-test": { balance: 500, totalDeposit: 0, totalProfit: 0, totalWithdrawal: 0, bonus: 0 } } });
});

describe("live payment quotes", () => {
  it("uses configured quotes ahead of backup prices", () => {
    useCurrency.setState({ market: { BTC: { price: 80000, change24h: 0 } } });
    expect(cryptoRate("BTC")).toBe(100000);
  });
  it("does not substitute a static price when quotes are missing", () => {
    expect(cryptoRate("SOL")).toBe(0);
    expect(useStore.getState().withdrawTradingToCrypto("SOL", 100).ok).toBe(false);
  });
  it("funds the vault using the same quote as the payment preview", () => {
    expect(useStore.getState().withdrawTradingToCrypto("BTC", 500).ok).toBe(true);
    expect(useStore.getState().cryptoWallets["quote-test"]?.["BTC"]).toBe(1.005);
  });
  it("swaps both sides using live quotes", () => {
    expect(useStore.getState().swapCrypto("BTC", "ETH", 0.01).ok).toBe(true);
    expect(useStore.getState().cryptoWallets["quote-test"]?.["ETH"]).toBe(0.4);
  });
  it("updates calculations when the provider quote changes", () => {
    useCurrency.setState({ crypto: { BTC: { price: 50000, change24h: 0 } } });
    expect(useStore.getState().withdrawTradingToCrypto("BTC", 500).ok).toBe(true);
    expect(useStore.getState().cryptoWallets["quote-test"]?.["BTC"]).toBe(1.01);
  });
});