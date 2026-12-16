import { cn } from "@/lib/utils";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: "h-7 w-7 rounded-[9px]",
  md: "h-8 w-8 rounded-[10px]",
  lg: "h-11 w-11 rounded-[14px]",
};

export default function BrandMark({ size = "md", className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center bg-gradient-to-br from-[#8B5CF6] via-[#6366F1] to-[#22D3EE] shadow-[0_8px_24px_-10px_rgba(139,92,246,0.75)] ring-1 ring-inset ring-white/20",
        SIZES[size],
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="h-[68%] w-[68%]" fill="none">
        <path
          d="M32 10L50 51H41.6L37.8 41.8H26.2L22.4 51H14L32 10ZM32 23.6L29.1 33.4H34.9L32 23.6Z"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}
