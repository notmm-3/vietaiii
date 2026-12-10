import { describe, it, expect } from "vitest";
import { accountTier } from "./account-tier";

describe("accountTier", () => {
  it("new account is Classic", () => {
    expect(accountTier({ deposits: 0, capital: 0, services: 0, activeDays: 0 }).tier.name).toBe("Classic");
  });
  it("maxed account is Diamond", () => {
    expect(accountTier({ deposits: 50_000, capital: 50_000, services: 6, activeDays: 180 }).tier.name).toBe("Diamond");
  });
  it("mid account is Gold", () => {
    expect(accountTier({ deposits: 25_000, capital: 25_000, services: 3, activeDays: 30 }).tier.name).toBe("Gold");
  });
});
