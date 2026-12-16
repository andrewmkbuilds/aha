import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { RegisterPage } from "@/components/auth/RegisterPage";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: RegisterRoute,
});

function RegisterRoute() {
  useEffect(() => {
    document.title = "Create your account · AHA";
  }, []);
  return <RegisterPage />;
}
