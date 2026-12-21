import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { DEMO_USER, disableDemoMode, enableDemoMode, isDemoMode } from "@/lib/demoMode";
import {
  fetchAuthProviderSettings,
  getSupabase,
  isSupabaseConfigured,
  type AuthProviderSettings,
} from "@/lib/supabase";
import { ahaDb } from "@/services/ahaDb";
import type { AuthenticatedUser, ExplanationStyle } from "@/types/database";

export interface AuthQueryResult {
  user: AuthenticatedUser | null;
  error: { type: string; message: string } | null;
}

function hasPendingAuthCallback(): boolean {
  if (typeof window === "undefined") return false;
  const search = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  return search.has("code") || search.has("token_hash") || hash.includes("access_token=");
}

async function resolveCurrentUser(): Promise<AuthQueryResult> {
  if (isDemoMode()) {
    return { user: DEMO_USER, error: null };
  }

  if (!isSupabaseConfigured) {
    return { user: null, error: null };
  }

  const supabase = getSupabase();

  if (hasPendingAuthCallback() && typeof supabase.auth.initialize === "function") {
    try {
      await supabase.auth.initialize();
    } catch {
      /* handled below or on /auth/callback */
    }
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { user: null, error: null };
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    const status = typeof userErr?.status === "number" ? userErr.status : 0;
    const msg = userErr?.message ?? "";
    if (status === 401 || status === 403 || /user.*not.*found|session.*not.*found|invalid jwt/i.test(msg)) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    }
    return { user: null, error: null };
  }

  const authUser = userData.user;
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = typeof meta.full_name === "string" ? meta.full_name : "";

  let profile = null;
  try {
    profile = await ahaDb.getProfile(authUser.id);
  } catch {
    profile = null;
  }

  const user: AuthenticatedUser = {
    id: authUser.id,
    email: authUser.email ?? "",
    full_name: fullName,
    first_name:
      profile?.first_name ||
      (typeof meta.first_name === "string" ? meta.first_name : "") ||
      fullName.split(" ")[0] ||
      "",
    grade_level: profile?.grade_level ?? "",
    preferred_subjects: profile?.preferred_subjects ?? [],
    explanation_style: (profile?.explanation_style ?? "simple") as ExplanationStyle,
    learning_goals: profile?.learning_goals ?? "",
    onboarded: Boolean(profile?.onboarded),
    age_bracket: profile?.age_bracket ?? null,
    parental_consent_attested: Boolean(profile?.parental_consent_attested),
    parental_consent_attested_at: profile?.parental_consent_attested_at ?? null,
    guardian_email: profile?.guardian_email ?? "",
    accepted_terms_version: profile?.accepted_terms_version ?? null,
    accepted_terms_at: profile?.accepted_terms_at ?? null,
    accepted_privacy_version: profile?.accepted_privacy_version ?? null,
    accepted_privacy_at: profile?.accepted_privacy_at ?? null,
  };

  return { user, error: null };
}

export const authQuery = queryOptions({
  queryKey: ["auth", "me"] as const,
  queryFn: resolveCurrentUser,
  staleTime: 60_000,
  retry: false,
});

export const authProvidersQuery = queryOptions({
  queryKey: ["auth", "providers"] as const,
  queryFn: fetchAuthProviderSettings,
  staleTime: 5 * 60_000,
  retry: false,
});

export function useAuthProviders(): AuthProviderSettings {
  const { data } = useQuery(authProvidersQuery);
  return data ?? { email: true, google: false, autoconfirm: false };
}

interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isDemo: boolean;
  isLoadingAuth: boolean;
  authError: { type: string; message: string } | null;
  refresh: () => Promise<AuthQueryResult>;
  enterDemo: (targetPath?: string) => void;
  exitDemo: (targetPath?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = getSupabase();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (isDemoMode()) return;
      if (event === "SIGNED_OUT") {
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
      } else if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED" ||
        event === "PASSWORD_RECOVERY"
      ) {
        void queryClient.invalidateQueries({ queryKey: authQuery.queryKey });
      }
    });
    return () => subscription.unsubscribe();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: Boolean(data?.user),
      isDemo: Boolean(data?.user?.isDemo),
      isLoadingAuth: isPending,
      authError:
        data?.error ??
        (error
          ? { type: "unknown", message: error instanceof Error ? error.message : "Failed to load session" }
          : null),
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      enterDemo: (targetPath = "/dashboard") => {
        enableDemoMode();
        queryClient.clear();
        queryClient.setQueryData(authQuery.queryKey, { user: DEMO_USER, error: null });
        window.location.assign(targetPath);
      },
      exitDemo: (targetPath = "/") => {
        disableDemoMode();
        queryClient.clear();
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        window.location.replace(targetPath);
      },
      logout: async () => {
        const wasDemo = isDemoMode();
        disableDemoMode();
        await queryClient.cancelQueries();
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        if (!wasDemo && isSupabaseConfigured) {
          await getSupabase()
            .auth.signOut({ scope: "local" })
            .catch(() => {});
        }
        window.location.replace("/");
      },
    }),
    [data, error, isPending, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
