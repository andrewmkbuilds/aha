import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Children, useState, type ReactNode } from "react";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useAuthProviders } from "@/lib/AuthContext";
import { returnToSearch } from "@/lib/authReturnTo";
import { getAppOrigin, getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export function readUrlAuthError(): string {
  if (typeof window === "undefined") return "";
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const raw =
    search.get("error_description") ||
    hash.get("error_description") ||
    search.get("error") ||
    hash.get("error") ||
    "";
  if (!raw) return "";
  const decoded = raw.replace(/\+/g, " ").trim();
  if (/provider is not enabled/i.test(decoded)) {
    return "That sign-in provider is not enabled yet. Use your email and password instead.";
  }
  if (/access_denied/i.test(decoded)) {
    return "Sign-in was cancelled. Try again whenever you are ready.";
  }
  return decoded;
}

export function AuthError({ children }: { children?: ReactNode }) {
  const hasContent = Children.toArray(children).some((child) => {
    if (typeof child === "string") return child.trim().length > 0;
    return Boolean(child);
  });
  if (!hasContent) return null;
  return (
    <div
      role="alert"
      className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-[13px] text-destructive"
    >
      {children}
    </div>
  );
}

interface SubmitButtonProps extends ButtonProps {
  busy: boolean;
  busyLabel: string;
}

export function SubmitButton({ busy, busyLabel, children, disabled, ...props }: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      className="h-11 w-full rounded-xl font-medium"
      disabled={busy || disabled}
      {...props}
    >
      {busy ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/**
 * Renders the Google OAuth button and divider only when the Google provider is
 * enabled in the connected Supabase project (/auth/v1/settings).
 */
export function GoogleAuthSection({
  returnTo,
  onError,
  beforeRedirect,
}: {
  returnTo: string;
  onError: (msg: string) => void;
  beforeRedirect?: () => boolean;
}) {
  const { google } = useAuthProviders();
  const [busy, setBusy] = useState(false);

  if (!google) return null;

  async function signInWithGoogle() {
    if (!isSupabaseConfigured) {
      onError("Authentication backend is not configured in this environment.");
      return;
    }
    if (beforeRedirect && !beforeRedirect()) {
      return;
    }
    setBusy(true);
    try {
      const origin = getAppOrigin();
      const next = returnTo.startsWith("/") ? returnTo : "/dashboard";
      const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        onError(
          /provider is not enabled/i.test(error.message)
            ? "Google sign-in is not enabled yet. Please sign in with email and password."
            : error.message || "Unable to sign in with Google.",
        );
        setBusy(false);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Unable to sign in with Google.");
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        className="mb-5 h-11 w-full rounded-xl text-[13.5px] font-medium"
        onClick={() => void signInWithGoogle()}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon className="h-4 w-4" />}
        Continue with Google
      </Button>
      <div className="relative mb-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase tracking-[0.12em]">
          <span className="bg-card px-3 text-muted-foreground">or</span>
        </div>
      </div>
    </>
  );
}

export function AuthLink({
  to,
  returnTo,
  className = "font-medium text-primary hover:underline",
  children,
}: {
  to: "/login" | "/register" | "/forgot-password";
  returnTo?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} search={returnToSearch(returnTo)} className={className}>
      {children}
    </Link>
  );
}
