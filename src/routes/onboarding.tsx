import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: OnboardingPage,
});

function OnboardingPage() {
  useEffect(() => {
    document.title = "Set up your profile · AHA";
  }, []);
  return <OnboardingFlow />;
}
