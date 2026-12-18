import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton, readUrlAuthError } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(() => readUrlAuthError());
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) {
      setChecking(false);
      return;
    }
    const supabase = getSupabase();

    let sawRecoveryEvent = false;

    async function verify() {
      try {
        if (typeof supabase.auth.initialize === "function") {
          await supabase.auth.initialize();
        }
        const search = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const code = search.get("code");
        const tokenHash = search.get("token_hash");
        const typeParam = search.get("type") || hash.get("type") || "";
        const hasRecoverySignal = Boolean(
          code ||
          (tokenHash && typeParam === "recovery") ||
          typeParam === "recovery" ||
          search.get("recovery") === "ok",
        );

        const { data } = await supabase.auth.getSession();
        if (!data.session && code) {
          const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exErr && active) setError(exErr.message);
        }

        const after = await supabase.auth.getSession();
        if (!after.data.session) return;

        const { data: userData, error: userErr } = await supabase.auth.getUser();
        if (userErr || !userData.user) {
          // Clear stale localStorage session for deleted or expired accounts.
          await supabase.auth.signOut({ scope: "local" }).catch(() => {});
          return;
        }

        if (active && (hasRecoverySignal || sawRecoveryEvent)) {
          setReady(true);
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    void verify();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        sawRecoveryEvent = true;
        setReady(true);
        setChecking(false);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setError("Authentication backend is not configured.");
      return;
    }
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateErr } = await getSupabase().auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message || "Could not update password.");
        setBusy(false);
        return;
      }
      const { user } = await refresh();
      toast.success("Password updated");
      await navigate({ to: user && !user.onboarded ? "/onboarding" : "/dashboard", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Enter a strong new password for your AHA account.">
      <AuthError>{error}</AuthError>
      {checking ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <p className="mt-3 text-[13px] text-muted-foreground">Verifying reset link…</p>
        </div>
      ) : !ready ? (
        <div className="space-y-4 text-center">
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            This password reset link is missing or has expired. Request a fresh link to continue.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#9F75FF]"
          >
            Request a new reset link
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reset-password">New password</Label>
            <div className="relative">
              <Lock
                className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                autoFocus
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
                disabled={busy}
                minLength={8}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reset-confirm">Confirm password</Label>
            <div className="relative">
              <Lock
                className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="pl-10"
                disabled={busy}
                minLength={8}
                required
              />
            </div>
          </div>
          <SubmitButton busy={busy} busyLabel="Updating…">
            Update password
          </SubmitButton>
        </form>
      )}
    </AuthLayout>
  );
}
