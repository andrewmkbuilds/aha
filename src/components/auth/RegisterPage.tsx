import { useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Lock, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  EligibilityConsentFields,
  INITIAL_ELIGIBILITY_CONSENT,
  type EligibilityConsentValue,
  validateEligibilityConsent,
} from "@/components/auth/EligibilityConsentFields";
import { AuthError, AuthLink, GoogleAuthSection, SubmitButton } from "@/components/auth/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";
import { safeReturnTo } from "@/lib/authReturnTo";
import { POLICY_VERSIONS, clearPendingConsent, evaluateDateOfBirth, savePendingConsent } from "@/lib/legal";
import { getAppOrigin, getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { ahaApi } from "@/services/ahaApi";

export function RegisterPage() {
  const returnTo = safeReturnTo();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [consent, setConsent] = useState<EligibilityConsentValue>(INITIAL_ELIGIBILITY_CONSENT);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [pendingEmailConfirmation, setPendingEmailConfirmation] = useState(false);

  const isUnder13 = evaluateDateOfBirth(consent.dob) === "under_13";

  function prepareGoogleSignup(): boolean {
    setError("");
    const check = validateEligibilityConsent(consent);
    if (!check.ok) {
      setError(check.error);
      return false;
    }
    savePendingConsent({
      age_bracket: check.ageBracket,
      parental_consent_attested: check.parentalAttested,
      guardian_email: check.guardianEmail,
      terms_version: POLICY_VERSIONS.terms,
      privacy_version: POLICY_VERSIONS.privacy,
      source: "signup_google",
      saved_at: new Date().toISOString(),
    });
    return true;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setError("Authentication backend is not configured yet.");
      return;
    }
    setError("");

    const check = validateEligibilityConsent(consent);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const origin = getAppOrigin();
      const acceptedAt = new Date().toISOString();
      const { data, error: signUpError } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
          data: {
            age_bracket: check.ageBracket,
            parental_consent_attested: check.parentalAttested,
            guardian_email: check.guardianEmail,
            accepted_terms_version: POLICY_VERSIONS.terms,
            accepted_privacy_version: POLICY_VERSIONS.privacy,
            accepted_at: acceptedAt,
            consent_source: "signup_email",
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message || "Could not create your account.");
        setBusy(false);
        return;
      }

      clearPendingConsent();

      if (data.session) {
        const current = await refresh();
        if (current.user && !current.user.accepted_terms_at) {
          await ahaApi
            .recordConsent({
              terms_version: POLICY_VERSIONS.terms,
              privacy_version: POLICY_VERSIONS.privacy,
              age_bracket: check.ageBracket,
              parental_consent_attested: check.parentalAttested,
              guardian_email: check.guardianEmail,
              source: "signup_email",
            })
            .then(() => refresh())
            .catch(() => {});
        }
        await navigate({ to: "/onboarding", replace: true });
        return;
      }

      // Supabase returns an empty identities array when an account already exists.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError("An account with this email already exists. Try signing in or resetting your password.");
        setBusy(false);
        return;
      }

      setPendingEmailConfirmation(true);
      setBusy(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account.");
      setBusy(false);
    }
  }

  async function resend() {
    if (!email.trim() || !isSupabaseConfigured) return;
    setResending(true);
    try {
      const { error: resendErr } = await getSupabase().auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${getAppOrigin()}/auth/callback?next=/onboarding`,
        },
      });
      if (resendErr) {
        toast.error(resendErr.message || "Could not resend confirmation email.");
      } else {
        toast.success("Confirmation email sent again.");
      }
    } catch {
      toast.error("Could not resend confirmation email.");
    } finally {
      setResending(false);
    }
  }

  if (pendingEmailConfirmation) {
    return (
      <AuthLayout title="Check your email" subtitle="Confirm your address to enter AHA.">
        <div className="text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </span>
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
            We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>. Open
            it to finish setting up your learning profile.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={resending}
            onClick={() => void resend()}
            className="mt-5 h-10 rounded-full px-5 text-[13px]"
          >
            {resending ? "Sending…" : "Resend confirmation email"}
          </Button>
          <p className="mt-6 text-[13px] text-muted-foreground">
            Already confirmed?{" "}
            <AuthLink to="/login" returnTo={returnTo}>
              Sign in
            </AuthLink>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" subtitle="Start diagnosing what you actually understand.">
      <AuthError>{error}</AuthError>
      <div className="mb-5">
        <EligibilityConsentFields
          idPrefix="register"
          value={consent}
          onChange={(next) => {
            setConsent(next);
            if (error) setError("");
          }}
          disabled={busy}
        />
      </div>
      <GoogleAuthSection returnTo={returnTo} onError={setError} beforeRedirect={prepareGoogleSignup} />
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-email">Email</Label>
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10"
              disabled={busy || isUnder13}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-password">Password</Label>
          <div className="relative">
            <Lock
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10"
              disabled={busy || isUnder13}
              minLength={8}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-confirm">Confirm password</Label>
          <div className="relative">
            <Lock
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="pl-10"
              disabled={busy || isUnder13}
              minLength={8}
              required
            />
          </div>
        </div>

        <SubmitButton busy={busy} disabled={isUnder13} busyLabel="Creating account…">
          Create account
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          Sign in
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
