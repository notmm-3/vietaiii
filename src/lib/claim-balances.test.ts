import { describe, expect, it } from "vitest";
import { accountBalanceEditSchema } from "./balance-edits";
import { isMemberTransaction } from "./member-transactions";
import { computeWalletStats, useStore } from "./store";

describe("claim credits and direct balance changes", () => {
  it("keeps claim credits available in member history", () => {
    expect(isMemberTransaction({ type: "profit", source: "Claim Fund" })).toBe(true);
  });
  it("does not expose address intents as payments", () => {
    expect(isMemberTransaction({ type: "deposit_intent" })).toBe(false);
  });
  it("uses saved claim profit when legacy history is missing", () => {
    expect(computeWalletStats({ transactions: [], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] }, "claim-member", { balance: 187996, totalProfit: 973.32, totalDeposit: 1302.16, totalWithdrawal: 125500, bonus: 32 }).totalProfit).toBe(973.32);
  });
  it("subtracts a profit cashout once from saved claim profit", () => {
    expect(computeWalletStats({ transactions: [], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] }, "claim-member", { balance: 187996, totalProfit: 973.32, totalDeposit: 1302.16, totalWithdrawal: 125500, bonus: 32, profitCashedOut: 100 }).totalProfit).toBeCloseTo(873.32);
  });
  it("sets an absolute trading balance without a notice or statement change", () => {
    const before = useStore.getState();
    const id = "a9379a65-a918-42af-97a9-d20938f742af";
    const edit = accountBalanceEditSchema.parse({ userId: id, target: "balance", amount: 10048.78 });
    useStore.getState().hydrateCloud({ userId: id, isAdmin: false, users: [], wallets: [{ userId: id, balance: edit.amount, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 }], transactions: before.transactions });
    expect(useStore.getState().wallets[id]?.balance).toBe(10048.78);
    expect(useStore.getState().transactions).toEqual(before.transactions);
    expect(useStore.getState().notifications).toBe(before.notifications);
  });
  it.each([-1, Infinity, NaN])("rejects invalid balance %s", amount => {
    expect(() => accountBalanceEditSchema.parse({ userId: "a9379a65-a918-42af-97a9-d20938f742af", target: "balance", amount })).toThrow();
  });
  it("lets admin lower profit without rewriting its original claim record", () => {
    const tx = { id: "claim-profit", userId: "member", type: "profit", amount: 100, status: "approved" as const, source: "Claim Fund", createdAt: "2026-12-04T00:00:00Z" };
    const state = { transactions: [tx], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] };
    expect(computeWalletStats(state, "member", { balance: 500, totalProfit: 100, totalDeposit: 0, totalWithdrawal: 0, bonus: 0, profitAdjustment: -75 }).totalProfit).toBe(25);
    expect(tx.amount).toBe(100);
  });
  it("lets admin lower withdrawal totals while retaining declined history", () => {
    const state = { transactions: [{ id: "old-withdrawal", userId: "member", type: "withdrawal", amount: 100, status: "approved" as const, createdAt: "2026-12-04T00:00:00Z" }], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] };
    expect(computeWalletStats(state, "member", { balance: 500, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 100, bonus: 0, withdrawalAdjustment: -75 }).totalWithdrawal).toBe(25);
    expect(state.transactions).toHaveLength(1);
  });
  it("lets admin lower bonus totals below historical bonus credits", () => {
    const state = { transactions: [{ id: "old-bonus", userId: "member", type: "bonus", amount: 100, status: "approved" as const, createdAt: "2026-12-04T00:00:00Z" }], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] };
    expect(computeWalletStats(state, "member", { balance: 500, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 100, bonusAdjustment: -75 }).bonus).toBe(25);
  });
  it("keeps later profit additive after a direct total edit", () => {
    const state = { transactions: [], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] };
    expect(computeWalletStats(state, "member", { balance: 500, totalProfit: 110, totalDeposit: 0, totalWithdrawal: 0, bonus: 0, profitAdjustment: -75 }).totalProfit).toBe(35);
  });
  it("does not count claim balance and bonus credits as earned profit", () => {
    const transactions = [
      { id: "claim-balance", userId: "member", type: "balance", amount: 123.45, status: "approved" as const, source: "Claim Fund", createdAt: "2026-12-04T00:00:00Z" },
      { id: "claim-profit", userId: "member", type: "profit", amount: 67.89, status: "approved" as const, source: "Claim Fund", createdAt: "2026-12-04T00:00:00Z" },
      { id: "claim-bonus", userId: "member", type: "bonus", amount: 5, status: "approved" as const, source: "Claim Fund", createdAt: "2026-12-04T00:00:00Z" },
    ];
    expect(computeWalletStats({ transactions, trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] }, "member").totalProfit).toBe(67.89);
  });
  it("hydrates the saved referral balance without creating a statement", () => {
    useStore.setState({ transactions: [] });
    useStore.getState().hydrateCloud({ userId: "ref-member", isAdmin: false, users: [], wallets: [{ userId: "ref-member", balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0, referralBalance: 42 }], transactions: [] });
    expect(useStore.getState().wallets["ref-member"]?.referralBalance).toBe(42);
    expect(useStore.getState().transactions).toHaveLength(0);
  });
  it("does not resurrect tokens after admin sets their balance to zero", () => {
    useStore.setState({ cryptoWallets: { "token-member": { USDT: 100 } } });
    useStore.getState().hydrateCloud({ userId: "token-member", isAdmin: false, users: [], wallets: [], transactions: [], cryptoWallets: { "token-member": { USDT: 0 } } });
    expect(useStore.getState().cryptoWallets["token-member"]?.["USDT"]).toBe(0);
  });
  it("accepts a cloud zero balance instead of resurrecting old funds", () => {
    const id = "zero-test";
    useStore.setState({ wallets: { [id]: { balance: 100, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 } } });
    useStore.getState().hydrateCloud({ userId: id, isAdmin: false, users: [], wallets: [{ userId: id, balance: 0, totalProfit: 0, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 }], transactions: [] });
    expect(useStore.getState().wallets[id]?.balance).toBe(0);
  });
});