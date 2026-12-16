// Full-screen card shared by the auth pages. It carries the AHA lockup and sets its
// own tokens so it stays readable under either theme.
export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-[#8B5CF6]/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-[380px] w-[380px] rounded-full bg-[#22D3EE]/8 blur-[120px]"
      />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] shadow-[0_10px_30px_-12px_rgba(139,92,246,0.9)]">
              <span className="h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em]">AHA</span>
          </span>

          <h1 className="mt-7 text-[23px] font-medium leading-tight tracking-[-0.03em]">{title}</h1>
          {subtitle && (
            <p className="mt-2 max-w-[320px] text-[13px] leading-relaxed text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-7 text-card-foreground shadow-[0_24px_70px_-40px_rgba(0,0,0,0.9)]">
          {children}
        </div>

        {footer && <p className="mt-6 text-center text-[12.5px] text-muted-foreground">{footer}</p>}
      </div>
    </div>
  );
}