import { Outlet, createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/app/AppShell";
import BrandLoader from "@/components/app/BrandLoader";
import { AuthGateError, requireOnboarded } from "@/components/auth/AuthGate";

export const Route = createFileRoute("/_authed")({
  beforeLoad: requireOnboarded,
  errorComponent: AuthGateError,
  pendingComponent: () => <BrandLoader label="Opening your workspace" />,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
