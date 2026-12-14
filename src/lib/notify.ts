/** Fire-and-forget account emails. Never blocks or breaks the UI flow. */
import { notifyAdminEvent, sendAccountEmail, sendSupportReceipt } from "./notify.functions";
import { isSilentImpersonation } from "./session-guard";
export type NotifyRow = { label: string; value: string };
export type NotifyOpts = {
  kind: string; title: string; message?: string; rows?: NotifyRow[]; path?: string;
  toEmail?: string; toName?: string; idKey?: string;
};

export function notifyEmail(opts: NotifyOpts) {
  if (typeof window === "undefined" || isSilentImpersonation()) return;
  sendAccountEmail({ data: { message: "", rows: [], ...opts } })
    .catch(() => { /* email is best-effort */ });
}

export type AdminEventKind =
  | "deposit"
  | "withdrawal"
  | "kyc"
  | "support"
  | "loan"
  | "auth"
  | "investments"
  | "trading"
  | "transfers"
  | "wallet"
  | "engagement";
export function notifyAdmin(opts: {
  event: AdminEventKind;
  title: string;
  message?: string;
  rows?: NotifyRow[];
  path?: string;
  idKey?: string;
  fallbackEmail?: string;
}) {
  if (typeof window === "undefined") return;
  notifyAdminEvent({ data: { message: "", rows: [], ...opts } })
    .catch(() => { /* best-effort */ });
}

export function supportReceipt(email: string, name: string, subject: string, chatId?: string) {
  if (typeof window === "undefined" || !email || isSilentImpersonation()) return;
  sendSupportReceipt({ data: { email, name, subject, chatId } })
    .catch(() => {});
}

export const usd = (n: number) => `$${(Number.isFinite(n) ? n : 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

