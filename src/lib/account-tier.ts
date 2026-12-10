export type TierInput = {
  deposits: number;
  capital: number;
  services: number;
  activeDays: number;
};

export const TIERS = [
  { name: "Classic", min: 0, gradient: "from-slate-400 to-slate-600" },
  { name: "Silver", min: 20, gradient: "from-zinc-300 to-zinc-500" },
  { name: "Gold", min: 40, gradient: "from-amber-300 to-yellow-600" },
  { name: "Platinum", min: 65, gradient: "from-cyan-200 to-slate-400" },
  { name: "Diamond", min: 85, gradient: "from-sky-300 to-indigo-500" },
] as const;

/** Score 0–100: deposits 35, invested capital 35, services used 20, account consistency 10. */
export function tierScore(i: TierInput) {
  const part = (v: number, full: number, w: number) => Math.min(1, Math.max(0, v) / full) * w;
  return Math.round(part(i.deposits, 50_000, 35) + part(i.capital, 50_000, 35) + part(i.services, 6, 20) + part(i.activeDays, 180, 10));
}

export function accountTier(i: TierInput) {
  const score = tierScore(i);
  let idx = 0;
  TIERS.forEach((t, k) => { if (score >= t.min) idx = k; });
  const next = TIERS[idx + 1];
  const progress = next ? Math.round(((score - TIERS[idx].min) / (next.min - TIERS[idx].min)) * 100) : 100;
  return { tier: TIERS[idx], next, score, progress };
}
