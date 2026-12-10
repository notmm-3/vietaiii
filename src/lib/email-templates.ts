/** Branded HTML email templates used across VietAi notifications. */
import { emailContentTitle } from "./email-presentation";
export type EmailTemplate = {
  id: string;
  name: string;
  trigger: string;
  subject: string;
  /** Renders the full branded HTML body. */
  render: (v: Record<string, string>) => string;
  sample: Record<string, string>;
};

const BRAND = {
  name: "VietAi",
  url: "https://www.vietai.dev",
  support: "support@vietai.dev",
  primary: "#2563eb",
  accent: "#0ea5e9",
};

function shell(title: string, intro: string, body: string, cta?: { label: string; href: string }) {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f4f6fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px rgba(15,23,42,.08)">
        <tr><td style="background:linear-gradient(135deg,${BRAND.primary},${BRAND.accent});padding:24px 28px">
          <div style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-.3px">${BRAND.name}</div>
          <div style="font-size:12px;color:rgba(255,255,255,.85);margin-top:2px">AI-powered trading &amp; investing</div>
        </td></tr>
        <tr><td style="padding:28px">
          ${title ? `<h1 style="margin:0 0 8px;font-size:20px;font-weight:700">${title}</h1>` : ""}
          <p style="margin:0 0 18px;font-size:14px;line-height:22px;color:#475569">${intro}</p>
          ${body}
          ${cta ? `<div style="margin-top:24px"><a href="${cta.href}" style="display:inline-block;background:${BRAND.primary};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:14px;font-weight:600">${cta.label}</a></div>` : ""}
        </td></tr>
        <tr><td style="padding:20px 28px;background:#f8fafc;font-size:12px;color:#64748b;line-height:18px">
          Need help? Contact <a href="mailto:${BRAND.support}" style="color:${BRAND.primary}">${BRAND.support}</a>.<br />
          © ${new Date().getFullYear()} ${BRAND.name}. Trading involves risk.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function rows(pairs: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;font-size:14px">
    ${pairs
      .map(
        ([k, v], i) =>
          `<tr style="background:${i % 2 ? "#f8fafc" : "#ffffff"}"><td style="padding:10px 14px;color:#64748b">${k}</td><td style="padding:10px 14px;text-align:right;font-weight:600">${v}</td></tr>`,
      )
      .join("")}
  </table>`;
}

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "welcome",
    name: "Welcome / account created",
    trigger: "Sent right after a new account is registered.",
    subject: "Welcome to VietAi — your account is ready",
    sample: { name: "Alex Nguyen", email: "alex@example.com" },
    render: (v) =>
      shell(
        `Welcome aboard, ${v.name}`,
        "Your VietAi account is live. You can now fund your wallet, activate AI trading bots, copy expert traders and start mining.",
        rows([
          ["Account email", v.email ?? ""],
          ["Status", "Active"],
        ]),
        { label: "Open my dashboard", href: `${BRAND.url}/dashboard` },
      ),
  },
  {
    id: "verify",
    name: "Email verification",
    trigger: "Sent when a user must confirm their email address.",
    subject: "Confirm your VietAi email address",
    sample: { name: "Alex Nguyen", code: "418302" },
    render: (v) =>
      shell(
        "Confirm your email",
        `Hi ${v.name}, use the code below to confirm your email address. It expires in 15 minutes.`,
        `<div style="font-size:30px;letter-spacing:8px;font-weight:700;text-align:center;padding:18px;border:1px dashed #cbd5e1;border-radius:12px">${v.code}</div>`,
      ),
  },
  {
    id: "reset",
    name: "Password reset",
    trigger: "Sent when a user requests a new password.",
    subject: "Reset your VietAi password",
    sample: { name: "Alex Nguyen" },
    render: (v) =>
      shell(
        "Reset your password",
        `Hi ${v.name}, we received a request to reset your password. If this wasn't you, you can safely ignore this email.`,
        `<p style="font-size:13px;color:#64748b;margin:0">This link expires in 60 minutes and can only be used once.</p>`,
        { label: "Choose a new password", href: `${BRAND.url}/auth` },
      ),
  },
  {
    id: "deposit",
    name: "Deposit confirmed",
    trigger: "Sent when an admin approves a deposit.",
    subject: "Your deposit has been credited",
    sample: { name: "Alex Nguyen", amount: "$2,500.00", method: "USDT (TRC20)", balance: "$7,340.12" },
    render: (v) =>
      shell(
        "Deposit confirmed",
        `Hi ${v.name}, your deposit has cleared and your trading balance has been updated.`,
        rows([
          ["Amount", v.amount ?? ""],
          ["Method", v.method ?? ""],
          ["New balance", v.balance ?? ""],
        ]),
        { label: "View wallet", href: `${BRAND.url}/wallet` },
      ),
  },
  {
    id: "withdrawal",
    name: "Withdrawal processed",
    trigger: "Sent when a withdrawal is approved and paid out.",
    subject: "Your withdrawal is on its way",
    sample: { name: "Alex Nguyen", amount: "$1,200.00", method: "Bank transfer", eta: "1–3 business days" },
    render: (v) =>
      shell(
        "Withdrawal processed",
        `Hi ${v.name}, your withdrawal has been approved and sent to your selected payout method.`,
        rows([
          ["Amount", v.amount ?? ""],
          ["Payout method", v.method ?? ""],
          ["Estimated arrival", v.eta ?? ""],
        ]),
      ),
  },
  {
    id: "kyc",
    name: "Verification result",
    trigger: "Sent when an admin approves or declines a KYC submission.",
    subject: "Your identity verification result",
    sample: { name: "Alex Nguyen", status: "Approved", note: "All documents matched." },
    render: (v) =>
      shell(
        `Verification ${String(v.status ?? "").toLowerCase()}`,
        `Hi ${v.name}, our compliance team has reviewed the documents you submitted.`,
        rows([
          ["Status", v.status ?? ""],
          ["Reviewer note", v.note ?? "—"],
        ]),
        { label: "Open verification centre", href: `${BRAND.url}/kyc` },
      ),
  },
];

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Branded HTML for a custom admin message, exactly as the recipient sees it. */
export function renderCustomEmail(subject: string, body: string, name?: string, showSubject = true) {
  const paras = esc(body || "Your message will appear here.")
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;font-size:14px;line-height:22px;color:#334155">${p.replace(/\n/g, "<br />")}</p>`)
    .join("");
  const title = emailContentTitle(subject || "(no subject)", showSubject);
  return shell(title ? esc(title) : "", `Hi ${esc(name || "there")},`, paras, { label: "Open VietAi", href: `${BRAND.url}/dashboard` });
}
