import { supabase } from "@/integrations/supabase/client";

const FLAG = "vietai-session-alive";
const LOCAL_USER_KEY = "vietai-local-session-uid";
const IMPERSONATE_KEY = "vietai-silent-access";

export function setSilentImpersonation(active: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (active) sessionStorage.setItem(IMPERSONATE_KEY, "1");
    else sessionStorage.removeItem(IMPERSONATE_KEY);
  } catch { /* ignore */ }
}

export function isSilentImpersonation(): boolean {
  if (typeof window === "undefined") return false;
  try { return sessionStorage.getItem(IMPERSONATE_KEY) === "1"; } catch { return false; }
}

/** Marks this browser tab visit as having an active sign-in (call after successful sign-in). */
export function markSessionAlive() {
  if (typeof window === "undefined") return;
  try { sessionStorage.setItem(FLAG, "1"); } catch { /* ignore */ }
}

export function setLocalSession(userId: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(LOCAL_USER_KEY, userId);
    localStorage.removeItem(LOCAL_USER_KEY);
  } catch { /* ignore */ }
  markSessionAlive();
}

export function getLocalSession(): string | null {
  if (typeof window === "undefined") return null;
  try {
    localStorage.removeItem(LOCAL_USER_KEY);
    if (sessionStorage.getItem(FLAG) !== "1") return null;
    return sessionStorage.getItem(LOCAL_USER_KEY);
  } catch { return null; }
}

export function clearLocalSession() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LOCAL_USER_KEY);
    sessionStorage.removeItem(LOCAL_USER_KEY);
    sessionStorage.removeItem(FLAG);
    sessionStorage.removeItem(IMPERSONATE_KEY);
  } catch { /* ignore */ }
}

let listenersBound = false;

/**
 * Enforce strict per-visit authentication:
 * - No cross-tab auto-sign-in or localStorage session resurrection.
 * - Leaving the website / returning via bfcache / opening a fresh tab or visit always requires sign-in again.
 */
export async function enforceBrowserSession(): Promise<void> {
  if (typeof window === "undefined") return;

  if (!listenersBound) {
    listenersBound = true;
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        clearLocalSession();
        void supabase.auth.signOut().catch(() => {});
        if (window.location.pathname !== "/auth" && window.location.pathname !== "/") {
          window.location.replace("/auth");
        }
      }
    });
  }

  // If the visitor came from an external website, always require a fresh sign-in
  const externalReferrer =
    typeof document !== "undefined" &&
    !!document.referrer &&
    !document.referrer.startsWith(window.location.origin);

  const hasVisitFlag = (() => {
    try { return sessionStorage.getItem(FLAG) === "1"; } catch { return false; }
  })();

  if (!hasVisitFlag || externalReferrer) {
    clearLocalSession();
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session) await supabase.auth.signOut().catch(() => {});
    } catch { /* ignore */ }
  }
}
