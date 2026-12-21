import { Link, useNavigate } from "@tanstack/react-router";
import { Lock, Mail, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  AuthError,
  AuthLink,
  GoogleAuthSection,
  SubmitButton,
  readUrlAuthError,
} from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";
import { safeReturnTo } from "@/lib/authReturnTo";
import { disableDemoMode } from "@/lib/demoMode";
import { getAppOrigin, getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export function LoginPage({ initialError }: { initialError?: string }) {
  const returnTo = safeReturnTo();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(() => initialError || readUrlAuthError());
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fromUrl = initialError || readUrlAuthError();
    if (fromUrl) setError(fromUrl);
  }, [initialError]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setError("Authentication backend is not configured yet.");
      return;
    }
    setError("");
    setNeedsConfirmation(false);
    setBusy(true);
    try {
      disableDemoMode();
      const { error: signInError } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        const msg = signInError.message || "Invalid email or password.";
        if (/email not confirmed/i.test(msg)) {
          setNeedsConfirmation(true);
          setError("Please confirm your email address before signing in.");
        } else {
          setError(msg);
        }
        setBusy(false);
        return;
      }
      const { user } = await refresh();
      if (!user) {
        setError("Signed in, but your profile could not be loaded. Please try again.");
        setBusy(false);
        return;
      }
      if (!user.onboarded) {
        await navigate({ to: "/onboarding", replace: true });
      } else {
        await navigate({ href: returnTo || "/dashboard", replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password.");
      setBusy(false);
    }
  }

  async function resendConfirmation() {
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
        toast.success("Confirmation email sent. Check your inbox.");
      }
    } catch {
      toast.error("Could not resend confirmation email.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to pick up your learning where you left off.">
      <GoogleAuthSection returnTo={returnTo} onError={setError} />
      {error && (
        <AuthError>
          {error}
          {needsConfirmation && (
            <button
              type="button"
              disabled={resending}
              onClick={() => void resendConfirmation()}
              className="mt-2 block text-xs font-medium underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
            >
              {resending ? "Sending confirmation link…" : "Resend confirmation email"}
            </button>
          )}
        </AuthError>
      )}
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email</Label>
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              autoFocus
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10"
              disabled={busy}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <AuthLink
              to="/forgot-password"
              returnTo={returnTo}
              className="text-xs text-primary hover:underline"
            >
              Forgot password?
            </AuthLink>
          </div>
          <div className="relative">
            <Lock
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10"
              disabled={busy}
              required
            />
          </div>
        </div>

        <SubmitButton busy={busy} busyLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          Create one
        </AuthLink>
      </p>

      <div className="mt-4 border-t border-border pt-4 text-center">
        <Link
          to="/demo"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline"
        >
          <Sparkles className="h-3.5 w-3.5" /> Exploring for ForgeHacks? Launch Judge Demo Sandbox
        </Link>
      </div>
    </AuthLayout>
  );
}
