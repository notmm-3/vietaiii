import type { Transaction } from "./store";

/** Older address-generation events were labelled deposit before a payment was submitted. */
export function isAddressActivity(transaction: Transaction): boolean {
  return transaction.type === "deposit_intent" || (transaction.type === "deposit" && transaction.status === "pending" && transaction.note === "Deposit address generated — awaiting payment");
}