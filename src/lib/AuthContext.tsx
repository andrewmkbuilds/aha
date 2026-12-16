import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { ahaDb } from "@/services/ahaDb";
import type { AuthenticatedUser, ExplanationStyle } from "@/types/database";

export interface AuthQueryResult {
  user: AuthenticatedUser | null;
  error: { type: string; message: string } | null;
}

async function resolveCurrentUser(): Promise<AuthQueryResult> {
  if (!isSupabaseConfigured) {
    return { user: null, error: null };
  }

  const supabase = getSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { user: null, error: null };
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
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
  };

  return { user, error: null };
}

export const authQuery = queryOptions({
  queryKey: ["auth", "me"] as const,
  queryFn: resolveCurrentUser,
  staleTime: 60_000,
  retry: false,
});

interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  authError: { type: string; message: string } | null;
  refresh: () => Promise<AuthQueryResult>;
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
      if (event === "SIGNED_OUT") {
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void queryClient.invalidateQueries({ queryKey: authQuery.queryKey });
      }
    });
    return () => subscription.unsubscribe();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: Boolean(data?.user),
      isLoadingAuth: isPending,
      authError:
        data?.error ??
        (error
          ? { type: "unknown", message: error instanceof Error ? error.message : "Failed to load session" }
          : null),
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      logout: async () => {
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        queryClient.clear();
        if (isSupabaseConfigured) {
          await getSupabase()
            .auth.signOut()
            .catch(() => {});
        }
        window.location.assign("/");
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
