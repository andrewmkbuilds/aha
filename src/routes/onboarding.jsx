import { createFileRoute } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  head: () => ({
    meta: [
      { title: "Set up your profile · AHA" },
      { name: "description", content: "Tell AHA your grade, subjects and goals so it can teach to where you actually are." },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  return <OnboardingFlow />;
}