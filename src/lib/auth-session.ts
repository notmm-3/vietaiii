import { supabase } from "@/integrations/supabase/client";
import { enforceBrowserSession, getLocalSession } from "./session-guard";
import { useStore } from "./store";

let browserSession: Promise<void> | undefined;
/** Share browser-close enforcement between startup and the protected route gate. */
export function initializeBrowserSession() {
  browserSession ??= enforceBrowserSession().catch(() => {});
  return browserSession;
}

export function matchesSession(accountId: string | null, sessionId: string | undefined, impersonatorId?: string | null) {
  if (!sessionId) return false;
  return accountId === sessionId || (!!impersonatorId && impersonatorId === sessionId);
}

export async function authenticatedIdentity() {
  await initializeBrowserSession();
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) return data.user;
  } catch {
    // Fall back to local standalone session if Supabase auth is unavailable
  }
  const localId = getLocalSession();
  if (localId && useStore.getState().users.some((u) => u.id === localId && !u.suspended)) {
    return { id: localId };
  }
  return null;
}