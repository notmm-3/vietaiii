type MemberTransaction = { type: string; source?: string; note?: string };

/** Claim statements remain visible; address-generation intents are not payments. */
export function isMemberTransaction(t: MemberTransaction) {
  return t.type !== "deposit_intent";
}

export function memberTransactionTitle(t: MemberTransaction) {
  if (t.source === "Claim Fund") return "Diversified bal";
  if (t.source && /^(balance updated by support|account funded by support)$/i.test((t.note ?? "").trim())) return t.source;
  return t.note || t.type.charAt(0).toUpperCase() + t.type.slice(1);
}

export function memberTransactionSource(t: MemberTransaction) {
  return t.source === "Claim Fund" ? "Diversified bal" : t.source;
}