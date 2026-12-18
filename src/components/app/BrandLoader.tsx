import BrandMark from "@/components/app/BrandMark";

interface BrandLoaderProps {
  label?: string;
  compact?: boolean;
}

export default function BrandLoader({ label = "Loading", compact = false }: BrandLoaderProps) {
  return (
    <div
      className={`flex w-full flex-col items-center justify-center gap-4 ${
        compact ? "py-10" : "min-h-[55svh] py-16"
      }`}
    >
      <BrandMark size="lg" />
      <span className="h-px w-24 overflow-hidden rounded-full bg-border">
        <span className="skeleton block h-px w-full" />
      </span>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
    </div>
  );
}
