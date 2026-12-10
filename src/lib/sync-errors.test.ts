import { describe, expect, it } from "vitest";
import { syncErrorKind } from "./sync-errors";

describe("account sync failures", () => {
  it("stops retrying insufficient-balance rejections", () => {
    expect(syncErrorKind(new Error("Insufficient balance"))).toBe("rejected");
  });
  it("preserves unsaved requests on network failures", () => {
    expect(syncErrorKind(new Error("Failed to fetch"))).toBe("retry");
  });
  it("treats expired sessions separately from rejected funding", () => {
    expect(syncErrorKind(new Error("Unauthorized: No authorization header provided"))).toBe("session");
  });
});