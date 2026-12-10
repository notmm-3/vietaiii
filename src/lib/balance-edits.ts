import { z } from "zod";

export const ACCOUNT_BALANCE_TARGETS = ["balance", "profit", "withdrawal", "bonus", "referral", "crypto"] as const;
export type AccountBalanceTarget = (typeof ACCOUNT_BALANCE_TARGETS)[number];

export const accountBalanceEditSchema = z.object({
  userId: z.string().uuid(), target: z.enum(ACCOUNT_BALANCE_TARGETS),
  amount: z.number().finite().min(0).max(1e12),
  coin: z.string().regex(/^[A-Z0-9]{2,12}$/).optional(),
}).refine(input => input.target !== "crypto" || !!input.coin, { message: "Select a token" });