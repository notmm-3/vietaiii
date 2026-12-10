import { create } from "zustand";
/** Which second-menu panel is open (keyed by page url), shared by the sidebar and in-page arrow buttons. */
export const useSubmenu = create<{ panel: string | null; setPanel: (p: string | null | ((p: string | null) => string | null)) => void }>((set) => ({
  panel: null,
  setPanel: (p) => set((s) => ({ panel: typeof p === "function" ? p(s.panel) : p })),
}));
