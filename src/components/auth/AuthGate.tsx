import type { QueryClient } from "@tanstack/react-query";
import { redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { authQuery } from "@/lib/AuthContext";
import { sanitizeReturnTo } from "@/lib/authReturnTo";
import type { AuthenticatedUser } from "@/types/database";

interface GuardArgs {
  context: { queryClient: QueryClient };
  location: { href: string; searchStr?: string };
}

export async function requireSignedIn({
  context,
  location,
}: GuardArgs): Promise<{ user: AuthenticatedUser }> {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (user) return { user };
  const clean = sanitizeReturnTo(location.href, "/dashboard");
  throw redirect({
    to: "/login",
    search: clean !== "/dashboard" ? { returnTo: clean } : {},
  });
}

export async function requireOnboarded(args: GuardArgs): Promise<{ user: AuthenticatedUser }> {
  const { user } = await requireSignedIn(args);
  if (!user.onboarded) {
    throw redirect({ to: "/onboarding" });
  }
  return { user };
}

export async function redirectIfSignedIn({
  context,
  location,
}: {
  context: { queryClient: QueryClient };
  location: { searchStr?: string };
}): Promise<void> {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (!user) return;
  if (!user.onboarded) {
    throw redirect({ to: "/onboarding" });
  }
  const params = new URLSearchParams(location.searchStr ?? "");
  const target = sanitizeReturnTo(params.get("returnTo"), "/dashboard");
  throw redirect({ href: target });
}

export function AuthGateError({ error }: ErrorComponentProps) {
  return <DefaultCatchBoundary error={error} />;
}
