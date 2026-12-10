import { describe, expect, it } from "vitest";
import { hasAgentPermission } from "./agent-permissions";
describe("explicit agent grants", () => {
  it("disabled agents cannot view balances even with a balance grant", () => {
    expect(hasAgentPermission(false, { balances: true }, "balances")).toBe(false);
  });
  it("an email grant does not grant balance access", () => {
    expect(hasAgentPermission(true, { email: true }, "balances")).toBe(false);
  });
  it("an enabled agent with a balance grant can view balances", () => {
    expect(hasAgentPermission(true, { balances: true }, "balances")).toBe(true);
  });
});