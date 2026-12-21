import type { EmailOtpType } from "@supabase/supabase-js";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import BrandLoader from "@/components/app/BrandLoader";
import { readUrlAuthError } from "@/components/auth/parts";
import { useAuth } from "@/lib/AuthContext";
import { sanitizeReturnTo } from "@/lib/authReturnTo";
import { disableDemoMode } from "@/lib/demoMode";
import { clearPendingConsent, readPendingConsent } from "@/lib/legal";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { ahaApi } from "@/services/ahaApi";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
});

const OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refresh } = useAuth();

  useEffect(() => {
    let active = true;

    async function complete() {
      disableDemoMode();
      const urlError = readUrlAuthError();
      if (urlError) {
        if (active) {
          await navigate({ to: "/login", search: { error: urlError }, replace: true });
        }
        return;
      }

      if (!isSupabaseConfigured) {
        if (active) {
          await navigate({
            to: "/login",
            search: { error: "Authentication backend is not configured." },
            replace: true,
          });
        }
        return;
      }

      const supabase = getSupabase();
      const search = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const code = search.get("code");
      const tokenHash = search.get("token_hash");
      const typeParam = (search.get("type") || hash.get("type") || "") as EmailOtpType;
      const nextParam = search.get("next");
      const isRecovery = typeParam === "recovery" || nextParam === "/reset-password";

      try {
        if (typeof supabase.auth.initialize === "function") {
          await supabase.auth.initialize();
        }

        const existing = await supabase.auth.getSession();
        if (!existing.data.session) {
          if (code) {
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) {
              throw error;
            }
          } else if (tokenHash && OTP_TYPES.has(typeParam)) {
            const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: typeParam });
            if (error) {
              throw error;
            }
          }
        }

        let { user } = await refresh();
        if (!active) return;

        if (!user) {
          await navigate({
            to: "/login",
            search: { error: "Your sign-in link expired or has already been used. Please try again." },
            replace: true,
          });
          return;
        }

        if (isRecovery) {
          await navigate({ to: "/reset-password", search: { recovery: "ok" }, replace: true });
          return;
        }

        const pendingConsent = readPendingConsent();
        if (pendingConsent) {
          if (!user.accepted_terms_at) {
            try {
              await ahaApi.recordConsent({
                terms_version: pendingConsent.terms_version,
                privacy_version: pendingConsent.privacy_version,
                age_bracket: pendingConsent.age_bracket,
                parental_consent_attested: pendingConsent.parental_consent_attested,
                guardian_email: pendingConsent.guardian_email,
                source: pendingConsent.source,
              });
              clearPendingConsent();
              const updated = await refresh();
              if (!active) return;
              if (updated.user) user = updated.user;
            } catch {
              /* OnboardingFlow shows the eligibility & consent gate if recording failed here. */
            }
          } else {
            clearPendingConsent();
          }
        }

        if (!user.onboarded) {
          await navigate({ to: "/onboarding", replace: true });
          return;
        }

        const destination = sanitizeReturnTo(nextParam, "/dashboard");
        await navigate({ href: destination, replace: true });
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : "We could not complete sign-in. Please try again.";
        await navigate({ to: "/login", search: { error: message }, replace: true });
      }
    }

    void complete();
    return () => {
      active = false;
    };
  }, [navigate, refresh]);

  return <BrandLoader label="Completing sign-in" />;
}
