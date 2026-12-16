import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ForgotPasswordPage } from "@/components/auth/ForgotPasswordPage";

export const Route = createFileRoute("/forgot-password")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: ForgotPasswordRoute,
});

function ForgotPasswordRoute() {
  useEffect(() => {
    document.title = "Reset your password · AHA";
  }, []);
  return <ForgotPasswordPage />;
}
