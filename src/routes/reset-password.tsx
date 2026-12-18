import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ResetPasswordPage } from "@/components/auth/ResetPasswordPage";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  useEffect(() => {
    document.title = "Choose a new password · AHA";
  }, []);
  return <ResetPasswordPage />;
}
