export const AGENT_PERMISSIONS = [
  { key: "invites", label: "Generate signup links" },
  { key: "balances", label: "View member balances" },
  { key: "history", label: "View transaction history" },
  { key: "profit", label: "Record manual profit adjustments" },
  { key: "transactions", label: "Record balance adjustments" },
  { key: "services", label: "Assign services" },
  { key: "email", label: "Send individual account emails" },
  { key: "chat", label: "Reply to assigned members' chats" },
  { key: "payments", label: "Create payment pages" },
  { key: "restrictions", label: "Manage member availability" },
] as const;
export type AgentPermission = typeof AGENT_PERMISSIONS[number]["key"];
export const ADMIN_ONLY_FEATURES = ["Admin rights and agent permissions", "KYC approval and identity documents", "Deposit and withdrawal settlement", "Account deletion and impersonation", "Global products and investment plans", "Auto Trade AI outcome rules", "Claim Funds and welcome bonuses", "Address pools and payment-method settings", "Loans and lending rates", "Spin & Win", "Reviews and bulk generators", "Site notifications and menu tags", "Email templates and all delivery logs", "All-account activity and agent audit records", "Market news and exchange-rate keys", "System settings"];
export function hasAgentPermission(enabled: boolean, permissions: Record<string, unknown>, key: AgentPermission) {
  return enabled && permissions[key] === true;
}