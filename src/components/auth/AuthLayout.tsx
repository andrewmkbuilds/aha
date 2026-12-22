import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import BrandMark from "@/components/app/BrandMark";
import { typePageTitle } from "@/lib/ui";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-primary/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-[380px] w-[380px] rounded-full bg-accent/8 blur-[120px]"
      />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to="/" className="flex items-center gap-2.5" aria-label="AHA home">
            <BrandMark size="md" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">AHA</span>
          </Link>

          <h1 className={`mt-6 ${typePageTitle}`}>{title}</h1>
          {subtitle && (
            <p className="mt-2 max-w-[330px] text-[13px] leading-relaxed text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_24px_60px_-36px_rgba(0,0,0,0.65)] sm:p-7">
          {children}
        </div>

        {footer && <p className="mt-6 text-center text-[12.5px] text-muted-foreground">{footer}</p>}

        <nav
          aria-label="Legal"
          className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground"
        >
          <Link to="/privacy" className="transition-colors hover:text-foreground">
            Privacy Policy
          </Link>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <Link to="/terms" className="transition-colors hover:text-foreground">
            Terms of Service
          </Link>
        </nav>
      </div>
    </div>
  );
}
