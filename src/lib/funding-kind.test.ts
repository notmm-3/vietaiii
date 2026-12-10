import { describe, expect, it } from "vitest";
import { isAddressActivity } from "./funding-kind";
import type { Transaction } from "./store";

const deposit: Transaction = { id: "request", userId: "member", type: "deposit", amount: 47, status: "pending", createdAt: "2026-12-08T05:34:00Z" };
describe("funding request separation", () => {
  it("keeps a real $47 deposit in account deposits", () => {
    expect(isAddressActivity(deposit)).toBe(false);
  });
  it("separates old address-generation activity without deleting it", () => {
    expect(isAddressActivity({ ...deposit, note: "Deposit address generated — awaiting payment" })).toBe(true);
  });
  it("never hides settled deposits as address activity", () => {
    expect(isAddressActivity({ ...deposit, status: "approved", note: "Deposit address generated — awaiting payment" })).toBe(false);
  });
});