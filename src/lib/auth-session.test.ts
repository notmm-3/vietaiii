import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("./session-guard", () => ({ enforceBrowserSession: vi.fn() }));
import { matchesSession } from "./auth-session";

describe("protected account identity", () => {
  it("rejects a cached account without a signed-in session", () => {
    expect(matchesSession("cached-member", undefined)).toBe(false);
  });
  it("rejects another member's cached account", () => {
    expect(matchesSession("old-member", "signed-in-member")).toBe(false);
  });
  it("accepts only the current signed-in member", () => {
    expect(matchesSession("signed-in-member", "signed-in-member")).toBe(true);
  });
});