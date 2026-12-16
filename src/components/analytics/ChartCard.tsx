import type { ReactNode } from "react";

export default function ChartCard({
  title,
  subtitle,
  empty,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  empty?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 ${className}`}>
      <div>
        <h2 className="text-[14.5px] font-medium tracking-[-0.01em]">{title}</h2>
        {subtitle && <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="mt-4">
        {empty ? <p className="py-10 text-center text-[12px] text-muted-foreground">{empty}</p> : children}
      </div>
    </section>
  );
}
