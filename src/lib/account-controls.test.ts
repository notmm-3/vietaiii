import { beforeEach, describe, expect, it } from "vitest";
import { useStore, type User, type Transaction } from "./store";
const user: User = { id: "controls-test", fullName: "Control Test", email: "controls@example.test", password: "", role: "user", suspended: false, verified: false, twoFA: false, referralCode: "CONTROL", createdAt: "2026-11-21T00:00:00Z" };
const wallet = { balance: 500, totalProfit: 100, totalDeposit: 0, totalWithdrawal: 0, bonus: 0 };
beforeEach(() => useStore.setState({ currentUserId: user.id, users: [user], wallets: { [user.id]: wallet }, transactions: [], trades: [], botActivations: [], copyPositions: [], miningContracts: [], investments: [] }));
describe("account availability and retained history", () => {
  it("disabled withdrawals do not deduct money", () => {
    useStore.setState({ users: [{ ...user, withdrawalsEnabled: false }] });
    expect(useStore.getState().requestWithdrawal(50).ok).toBe(false);
    expect(useStore.getState().wallets[user.id]?.balance).toBe(500);
    expect(useStore.getState().transactions.length).toBe(0);
  });
  it("disabled cashout creates no transfer or wallet credit", () => {
    useStore.setState({ users: [{ ...user, cashoutEnabled: false }] });
    expect(useStore.getState().cashOutProfit("balance", "USDT", 50).ok).toBe(false);
    expect(useStore.getState().wallets[user.id]?.balance).toBe(500);
    expect(useStore.getState().transactions.length).toBe(0);
  });
  it.each(["deposit", "withdrawal"])("retains a confirmed %s transaction", type => {
    const transaction: Transaction = { id: "history-test", userId: user.id, type, amount: 50, status: "approved", createdAt: user.createdAt };
    useStore.setState({ transactions: [transaction] });
    useStore.getState().deleteTx(transaction.id);
    expect(useStore.getState().transactions).toEqual([transaction]);
  });
  it("deposit approval cannot credit the same transaction twice", () => {
    useStore.setState({ transactions: [{ id: "approve-test", userId: user.id, type: "deposit", amount: 50, status: "pending", createdAt: user.createdAt }] });
    useStore.getState().approveTx("approve-test");
    const balance = useStore.getState().wallets[user.id]?.balance;
    useStore.getState().approveTx("approve-test");
    expect(useStore.getState().wallets[user.id]?.balance).toBe(balance);
    expect(useStore.getState().transactions.length).toBe(1);
  });
  it("declining a reserved withdrawal returns its money once and keeps every submitted detail", () => {
    const details = "Bank name: Example Bank • Account holder: Control Test • Account / IBAN number: GB00TEST123456 • SWIFT / routing: TESTSWIFT";
    useStore.setState({ transactions: [{ id: "decline-test", userId: user.id, type: "withdrawal", amount: 50, status: "pending", method: "Bank transfer", details, createdAt: user.createdAt }] });
    useStore.getState().rejectTx("decline-test");
    useStore.getState().rejectTx("decline-test");
    useStore.getState().deleteTx("decline-test");
    expect(useStore.getState().wallets[user.id]?.balance).toBe(550);
    expect(useStore.getState().transactions).toHaveLength(1);
    expect(useStore.getState().transactions[0]).toMatchObject({ status: "rejected", method: "Bank transfer", details });
  });
  it("cloud hydration removes copied admins with the same email", () => {
    useStore.setState({ users: [{ ...user, id: "copied-admin", email: "admin@example.test", role: "admin" }] });
    const admin = { ...user, id: "actual-admin", email: "admin@example.test", role: "admin" as const };
    useStore.getState().hydrateCloud({ userId: admin.id, isAdmin: true, users: [admin], wallets: [], transactions: [] });
    expect(useStore.getState().users.map(u => u.id)).toEqual(["actual-admin"]);
  });
  it("submitting the same deposit twice keeps one payment record", () => {
    const submission = { clientKey: "same-payment", method: "USDT", address: "test-address" };
    useStore.getState().requestDeposit(50, submission);
    useStore.getState().requestDeposit(50, submission);
    expect(useStore.getState().transactions.length).toBe(1);
  });
  it("generating an address records an intent rather than a payable deposit", () => {
    useStore.getState().depositIntent(50, "USDT", "TRC20", "test-address");
    expect(useStore.getState().transactions[0]?.type).toBe("deposit_intent");
    expect(useStore.getState().wallets[user.id]?.balance).toBe(500);
  });
});