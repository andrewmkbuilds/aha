import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ResetPasswordPage } from "@/components/auth/ResetPasswordPage";

export interface ResetPasswordSearch {
  recovery?: string;
}

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): ResetPasswordSearch => ({
    recovery: search.recovery === "ok" ? "ok" : undefined,
  }),
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  useEffect(() => {
    document.title = "Choose a new password · AHA";
  }, []);
  return <ResetPasswordPage />;
}
