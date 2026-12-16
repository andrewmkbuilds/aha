export default function BrandLoader({ label = "Loading", compact = false }) {
  return (
    <div
      className={`flex w-full flex-col items-center justify-center gap-4 ${
        compact ? "py-10" : "min-h-[55svh] py-16"
      }`}
    >
      <span className="relative grid h-11 w-11 place-items-center rounded-[14px] bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] shadow-[0_12px_40px_-14px_rgba(139,92,246,0.9)]">
        <span className="h-2.5 w-2.5 rounded-full bg-white" />
        <span className="absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/20" />
      </span>
      <span className="h-px w-24 overflow-hidden rounded-full bg-border">
        <span className="skeleton block h-px w-full" />
      </span>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
    </div>
  );
}