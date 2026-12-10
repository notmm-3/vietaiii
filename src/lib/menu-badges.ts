import { create } from "zustand";
import type { MenuBadges } from "./admin-control.functions";

export const DEFAULT_TAGS = ["New", "AI", "Pro", "Live", "Gold", "Recommended", "Premium", "Web3", "Loan", "ID", "Win", "5%", "Hot"];

export const useMenuBadges = create<{ data: MenuBadges | null; set: (d: MenuBadges | null) => void }>((set) => ({
  data: null,
  set: (data) => set({ data }),
}));
