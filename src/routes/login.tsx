import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { redirectIfSignedIn } from "@/components/auth/AuthGate";
import { LoginPage } from "@/components/auth/LoginPage";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string; error?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
    error: typeof search.error === "string" ? search.error : undefined,
  }),
  beforeLoad: redirectIfSignedIn,
  component: LoginRoute,
});

function LoginRoute() {
  const { error } = Route.useSearch();
  useEffect(() => {
    document.title = "Sign in · AHA";
  }, []);
  return <LoginPage initialError={error} />;
}
