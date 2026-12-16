import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/auth/RegisterPage";

export const Route = createFileRoute("/register")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Create your account · AHA" },
      { name: "description", content: "Create an AHA account and start diagnosing what you actually understand." },
    ],
  }),
  component: RegisterPage,
});