import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { LoginPage } from "@/components/auth/LoginPage";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: LoginRoute,
});

function LoginRoute() {
  useEffect(() => {
    document.title = "Sign in · AHA";
  }, []);
  return <LoginPage />;
}
