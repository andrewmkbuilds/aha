import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/auth/LoginPage";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in · AHA" },
      { name: "description", content: "Sign in to AHA and pick up your learning where you left it." },
    ],
  }),
  component: LoginPage,
});