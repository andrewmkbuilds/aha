import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, "") ?? "";
export const supabaseKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let client: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  client = createClient(supabaseUrl, supabaseKey, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export function getSupabase(): SupabaseClient {
  if (!client) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your environment.",
    );
  }
  return client;
}

/**
 * Always prefer the active browser origin so PKCE code_verifier stored in localStorage
 * matches the exact origin receiving Supabase's OAuth / email callback.
 */
export function getAppOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  const configured = (import.meta.env.VITE_APP_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return "";
}

export interface AuthProviderSettings {
  email: boolean;
  google: boolean;
  autoconfirm: boolean;
}

const DEFAULT_PROVIDER_SETTINGS: AuthProviderSettings = {
  email: true,
  google: false,
  autoconfirm: false,
};

export async function fetchAuthProviderSettings(): Promise<AuthProviderSettings> {
  if (!isSupabaseConfigured) return DEFAULT_PROVIDER_SETTINGS;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
    });
    if (!res.ok) return DEFAULT_PROVIDER_SETTINGS;
    const data = (await res.json()) as {
      external?: { email?: boolean; google?: boolean };
      mailer_autoconfirm?: boolean;
    };
    return {
      email: data.external?.email !== false,
      google: data.external?.google === true,
      autoconfirm: data.mailer_autoconfirm === true,
    };
  } catch {
    return DEFAULT_PROVIDER_SETTINGS;
  }
}
