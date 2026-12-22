/* ============================================================================
 * AHA Shared Typography & Component Tokens
 * Desktop scale: Page 24–26px · Section 18–19px · Card 15–16px · Body 13–14px
 * Secondary 12–13px · Metadata/Labels 11–12px · Buttons 13px
 * ========================================================================== */

export const typePageTitle =
  "text-[22px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[26px]";

export const typeLandingSection =
  "text-[22px] font-medium leading-[1.18] tracking-[-0.025em] text-foreground sm:text-[28px]";

export const typeSectionTitle =
  "text-[17px] font-medium leading-[1.25] tracking-[-0.02em] text-foreground sm:text-[19px]";

export const typeCardTitle =
  "text-[15px] font-medium leading-[1.3] tracking-[-0.015em] text-foreground sm:text-[16px]";

export const typeBody = "text-[13px] leading-[1.55] text-foreground sm:text-[14px]";

export const typeSecondary = "text-[12px] leading-[1.5] text-muted-foreground sm:text-[13px]";

export const typeLabel =
  "font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground";

export const typeMetric =
  "text-[24px] font-semibold leading-none tracking-[-0.03em] text-foreground tnum sm:text-[26px]";

export const btnPrimary =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[#9F75FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45";

export const btnGhost =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45";

export const surfaceCard = "rounded-2xl border border-border bg-card";

export const chip =
  "inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground";

export const inputBase =
  "h-10 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-55";

export const chartTooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "12px",
  fontSize: "12px",
  color: "hsl(var(--popover-foreground))",
  padding: "8px 11px",
  boxShadow: "0 12px 32px -12px rgba(0, 0, 0, 0.35)",
} as const;
