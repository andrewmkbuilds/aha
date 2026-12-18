export const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[#9F75FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45";

export const btnGhost =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45";

export const surfaceCard = "rounded-2xl border border-border bg-card";

export const chip =
  "inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground";

export const inputBase =
  "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-55";

export const chartTooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "12px",
  fontSize: "12px",
  color: "hsl(var(--popover-foreground))",
  padding: "8px 11px",
  boxShadow: "0 12px 32px -12px rgba(0, 0, 0, 0.35)",
} as const;
