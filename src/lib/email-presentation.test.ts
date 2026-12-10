import { describe, expect, it } from "vitest";
import { emailContentTitle, emailPresentationKind } from "./email-presentation";

describe("email subject visibility", () => {
  it("shows the repeated subject when enabled", () => {
    expect(emailContentTitle("Deposit approved", true)).toBe("Deposit approved");
  });
  it("omits the repeated subject when disabled", () => {
    expect(emailContentTitle("Deposit approved", false)).toBeNull();
  });
  it("retains disabled visibility in sent-email history", () => {
    expect(emailPresentationKind(false)).toBe("account_update_no_subject");
  });
  it("keeps existing emails visible by default", () => {
    expect(emailContentTitle("Withdrawal approved")).toBe("Withdrawal approved");
  });
});