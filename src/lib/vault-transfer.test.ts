import { describe, expect, it } from "vitest";
import { useStore } from "./store";
import { useCurrency } from "./currency";

describe("vault internal transfers", () => {
  it("does not count vault funds as a new account deposit", () => {
    useCurrency.setState({ crypto: { USDT: { price: 1, change24h: 0 } } });
    useStore.setState({ currentUserId: "test", wallets: { test: { balance: 100, totalDeposit: 50, totalWithdrawal: 0, totalProfit: 0, bonus: 0 } }, cryptoWallets: { test: { USDT: 20 } }, cryptoTxs: [] });
    expect(useStore.getState().fundTradingFromCrypto("USDT", 10).ok).toBe(true);
    expect(useStore.getState().wallets.test.totalDeposit).toBe(50);
    expect(useStore.getState().cryptoWallets.test.USDT).toBe(10);
  });
  it("does not count a transfer to the vault as an external withdrawal", () => {
    useCurrency.setState({ crypto: { USDT: { price: 1, change24h: 0 } } });
    useStore.setState({ currentUserId: "test", wallets: { test: { balance: 100, totalDeposit: 50, totalWithdrawal: 0, totalProfit: 0, bonus: 0 } }, cryptoWallets: { test: { USDT: 20 } }, cryptoTxs: [] });
    expect(useStore.getState().withdrawTradingToCrypto("USDT", 10).ok).toBe(true);
    expect(useStore.getState().wallets.test.totalWithdrawal).toBe(0);
    expect(useStore.getState().cryptoWallets.test.USDT).toBe(30);
  });
});