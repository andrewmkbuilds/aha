import type { QueryClient } from "@tanstack/react-query";
import { redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { authQuery } from "@/lib/AuthContext";
import type { AuthenticatedUser } from "@/types/database";

export async function requireSignedIn({
  context,
  location,
}: {
  context: { queryClient: QueryClient };
  location: { href: string };
}): Promise<{ user: AuthenticatedUser }> {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (user) return { user };
  throw redirect({
    to: "/login",
    search: { returnTo: location.href },
  });
}

export function AuthGateError({ error }: ErrorComponentProps) {
  return <DefaultCatchBoundary error={error} />;
}
