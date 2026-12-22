import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";

export const Route = createFileRoute("/onboarding")({
  validateSearch: (search: Record<string, unknown>): { replay?: boolean } => ({
    replay: search.replay === true || search.replay === "true" || search.replay === "1" || search.replay === 1,
  }),
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: OnboardingPage,
});

function OnboardingPage() {
  const { replay } = Route.useSearch();

  useEffect(() => {
    document.title = replay ? "Onboarding walkthrough · AHA" : "Welcome to AHA";
  }, [replay]);

  return <OnboardingFlow isReplay={Boolean(replay)} />;
}
