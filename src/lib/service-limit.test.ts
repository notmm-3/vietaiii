import { describe, expect, it } from "vitest";
import { activeServiceCount } from "./store";

const state = (bots: number, mining: number, copy: number) => ({
  botActivations: Array.from({ length: bots }, (_, i) => ({ userId: "u1", active: i % 2 === 0 })),
  miningContracts: Array.from({ length: mining }, (_, i) => ({ userId: "u1", active: i % 2 === 0 })),
  copyPositions: Array.from({ length: copy }, (_, i) => ({ userId: "u1", active: i % 2 === 0 })),
});

describe("activeServiceCount", () => {
  it("counts only active connections across all service types", () => {
    // 4 of each kind, half active -> 2 + 2 + 2 = 6
    expect(activeServiceCount(state(4, 4, 4), "u1")).toBe(6);
  });
  it("a user with 4 copied traders is at the default limit of 4", () => {
    const s = state(0, 0, 8); // 4 active copy positions
    expect(activeServiceCount(s, "u1")).toBe(4);
  });
  it("does not count other users' connections", () => {
    const s = state(2, 2, 2);
    expect(activeServiceCount(s, "someone-else")).toBe(0);
  });
});
