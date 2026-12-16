import { createFileRoute } from "@tanstack/react-router";
import { MfaPage } from "@/components/auth/MfaPage";

export const Route = createFileRoute("/mfa")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Two-factor authentication · AHA" },
      { name: "description", content: "Finish signing in to AHA or manage your two-factor authentication." },
    ],
  }),
  component: MfaPage,
});