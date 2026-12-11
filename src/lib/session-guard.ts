import { supabase } from "@/integrations/supabase/client";

const FLAG = "vietai-session-alive";
const CHANNEL = "vietai-session";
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

/** Marks this browser tab as having an active sign-in (call after successful sign-in). */
export function markSessionAlive() {
  try { sessionStorage.setItem(FLAG, "1"); } catch { /* ignore */ }
}

export function setLocalSession(userId: string) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(LOCAL_USER_KEY, userId); } catch { /* ignore */ }
  markSessionAlive();
}

export function getLocalSession(): string | null {
  if (typeof window === "undefined") return null;
  try { return localStorage.getItem(LOCAL_USER_KEY); } catch { return null; }
}

export function clearLocalSession() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LOCAL_USER_KEY);
    sessionStorage.removeItem(FLAG);
    sessionStorage.removeItem(IMPERSONATE_KEY);
  } catch { /* ignore */ }
}

/**
 * When the browser was closed, sessionStorage is wiped. If a saved sign-in exists but no
 * open tab vouches for it, sign the user out so they must enter email + password again.
 */
export async function enforceBrowserSession(): Promise<void> {
  if (typeof window === "undefined") return;
  let bc: BroadcastChannel | null = null;
  try { bc = new BroadcastChannel(CHANNEL); } catch { /* unsupported */ }
  if (bc) {
    bc.onmessage = (e) => {
      if (e.data === "ping" && sessionStorage.getItem(FLAG)) bc!.postMessage("pong");
    };
  }
  if (sessionStorage.getItem(FLAG)) return;

  let session: unknown = null;
  try {
    const { data } = await supabase.auth.getSession();
    session = data?.session ?? null;
  } catch {
    session = null;
  }
  const hasLocal = !!getLocalSession();
  if (!session && !hasLocal) return;

  const alive = await new Promise<boolean>((resolve) => {
    if (!bc) return resolve(false);
    const t = setTimeout(() => resolve(false), 400);
    const onMsg = (e: MessageEvent) => {
      if (e.data === "pong") { clearTimeout(t); bc!.removeEventListener("message", onMsg); resolve(true); }
    };
    bc.addEventListener("message", onMsg);
    bc.postMessage("ping");
  });

  if (alive) markSessionAlive();
  else {
    clearLocalSession();
    if (session) await supabase.auth.signOut().catch(() => {});
  }
}
