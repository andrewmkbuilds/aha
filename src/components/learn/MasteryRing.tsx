export default function MasteryRing({
  value = 0,
  size = 96,
  label,
  color = "#8B5CF6",
}: {
  value?: number;
  size?: number;
  label?: string;
  color?: string;
}) {
  const stroke = size / 16;
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          className="text-border"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
          style={{ transition: "stroke-dasharray 900ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-semibold leading-none tnum" style={{ fontSize: size / 6 }}>
          {Math.round(v)}%
        </span>
        {label && (
          <span className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
        )}
      </div>
    </div>
  );
}
