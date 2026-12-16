// Safe Supabase browser/SSR client with automatic standalone fallback when
// Supabase environment variables are not configured.
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function readRuntimeEnv(viteKey: string, serverKey: string): string | undefined {
  const fromVite =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env[viteKey] as string | undefined)
      : undefined;
  if (fromVite) return fromVite;
  if (typeof process !== 'undefined' && process.env) {
    return process.env[serverKey] || process.env[viteKey];
  }
  return undefined;
}

// The public URL can be reachable only from the browser, so server requests go to the runtime URL of the same backend.
function serverSupabaseUrl(publicUrl: string, supabaseKey: string): string | undefined {
  if (typeof window !== 'undefined' || typeof process === 'undefined') return undefined;
  const serverUrl = process.env['SUPABASE_URL']?.replace(/\/+$/, '');
  if (!serverUrl || serverUrl === publicUrl || process.env['SUPABASE_PUBLISHABLE_KEY'] !== supabaseKey) return undefined;
  return serverUrl;
}

function createSupabaseFetch(supabaseUrl: string, supabaseKey: string): typeof fetch {
  const publicUrl = supabaseUrl.replace(/\/+$/, '');
  const serverUrl = serverSupabaseUrl(publicUrl, supabaseKey);
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    if (serverUrl) {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(`${publicUrl}/`)) {
        const target = serverUrl + url.slice(publicUrl.length);
        const request = typeof input === 'string' || input instanceof URL ? target : new Request(target, input);
        return fetch(request, { ...init, headers });
      }
    }
    return fetch(input, { ...init, headers });
  };
}

let warnedStandalone = false;

function createStandaloneFallbackClient(): ReturnType<typeof createClient<Database>> {
  if (!warnedStandalone) {
    warnedStandalone = true;
    console.warn('[Supabase] Supabase credentials are not configured; running in standalone local mode.');
  }

  const queryBuilder = () => {
    const result = Promise.resolve({ data: [], error: null });
    const singleResult = Promise.resolve({ data: null, error: null });
    const builder: any = {
      select: () => builder,
      insert: () => builder,
      upsert: () => builder,
      update: () => builder,
      delete: () => builder,
      eq: () => builder,
      neq: () => builder,
      in: () => builder,
      is: () => builder,
      not: () => builder,
      order: () => builder,
      range: () => builder,
      limit: () => builder,
      maybeSingle: () => singleResult,
      single: () => singleResult,
      then: result.then.bind(result),
      catch: result.catch.bind(result),
    };
    return builder;
  };

  const noopChannel = () => {
    const ch: any = {
      on: () => ch,
      subscribe: () => ch,
      unsubscribe: () => Promise.resolve('ok'),
    };
    return ch;
  };

  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      getClaims: async () => ({ data: null, error: { message: 'Standalone mode' } }),
      onAuthStateChange: () => ({
        data: { subscription: { id: 'standalone', callback: () => {}, unsubscribe: () => {} } },
      }),
      signInWithPassword: async () => ({
        data: { user: null, session: null },
        error: { message: 'Standalone mode' },
      }),
      signUp: async () => ({
        data: { user: null, session: null },
        error: { message: 'Standalone mode' },
      }),
      signOut: async () => ({ error: null }),
      resetPasswordForEmail: async () => ({
        data: {},
        error: { message: 'Password reset emails require backend configuration.' },
      }),
      updateUser: async () => ({ data: { user: null }, error: null }),
    },
    from: () => queryBuilder(),
    rpc: async () => ({ data: null, error: null }),
    channel: () => noopChannel(),
    removeChannel: async () => 'ok',
    realtime: {
      setAuth: async () => {},
    },
  } as unknown as ReturnType<typeof createClient<Database>>;
}

function createSupabaseClient() {
  const SUPABASE_URL = readRuntimeEnv('VITE_SUPABASE_URL', 'SUPABASE_URL');
  const SUPABASE_PUBLISHABLE_KEY = readRuntimeEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_PUBLISHABLE_KEY');

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    return createStandaloneFallbackClient();
  }

  const sessionOnlyStorage =
    typeof window !== 'undefined'
      ? {
          getItem: (key: string) => {
            try { return window.sessionStorage.getItem(key); } catch { return null; }
          },
          setItem: (key: string, value: string) => {
            try { window.sessionStorage.setItem(key, value); } catch { /* ignore */ }
          },
          removeItem: (key: string) => {
            try { window.sessionStorage.removeItem(key); } catch { /* ignore */ }
          },
        }
      : undefined;

  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY),
    },
    auth: {
      storage: sessionOnlyStorage,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
