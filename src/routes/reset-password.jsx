import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/auth/ResetPasswordPage";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Choose a new password · AHA" },
      { name: "description", content: "Set a new password for your AHA account." },
    ],
  }),
  component: ResetPasswordPage,
});