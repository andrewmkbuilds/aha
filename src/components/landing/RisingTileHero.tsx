import { Link } from "@tanstack/react-router";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/AuthContext";

const SPECS = [
  { label: "Built for", value: "Grades 9–12" },
  { label: "Phases", value: "Six" },
  { label: "Styles", value: "Five" },
];

export default function RisingTileHero() {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState({ text: "Ready", active: false });
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    let dispose = () => {};
    let cancelled = false;
    import("@/lib/tileScene")
      .then(({ mountTileScene }) => {
        if (cancelled || !canvasRef.current || !hostRef.current) return;
        const scene = mountTileScene({
          canvas: canvasRef.current,
          container: hostRef.current,
          onStatus: (text, active) => setStatus({ text, active }),
          brand: {
            background: "#09090F",
            tileColor: "#1b1b27",
            sideColor: "#101018",
            seamColor: "#04040a",
            glowColor: "#8B5CF6",
            statusIdle: "Listening",
            statusActive: "Insight {id}",
          },
        });
        dispose = scene.dispose;
      })
      .catch(() => {
        /* Decorative WebGL canvas: landing copy remains fully legible without WebGL. */
      });
    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  const startHref = isAuthenticated ? "/dashboard" : "/register";

  return (
    <section
      ref={hostRef}
      aria-labelledby="aha-hero-title"
      className="relative isolate w-full overflow-hidden bg-[#09090F]"
      style={{ height: "clamp(520px, 74svh, 700px)" }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#09090F] via-[#09090F]/80 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[32%] bg-gradient-to-b from-[#09090F] via-[#09090F]/70 to-transparent"
      />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col justify-between px-4 pb-12 pt-20 sm:px-10 sm:pb-14 lg:px-16">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A78BFA]">
              AHA · Learning intelligence
            </p>
            <p className="mt-2 text-[13px] text-[#A9A5B8]">Don&apos;t just learn it. Understand it.</p>
            <p className="mt-4 flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8B8798]">
              <span
                aria-hidden="true"
                className={`h-[7px] w-[7px] rounded-full transition-all duration-300 ${
                  status.active ? "bg-[#A78BFA] shadow-[0_0_12px_#8B5CF6]" : "bg-[#8B8798]/50"
                }`}
              />
              <span className={status.active ? "text-[#F4F4F8]" : ""}>{status.text}</span>
            </p>
          </div>

          <dl className="hidden gap-7 sm:flex">
            {SPECS.map((s) => (
              <div key={s.label} className="border-l border-white/15 pl-3">
                <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8B8798]">
                  {s.label}
                </dt>
                <dd className="mt-1 text-[14px] font-medium text-[#F4F4F8]">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col items-center text-center">
          <h1
            id="aha-hero-title"
            className="font-display font-normal leading-[1.02] tracking-[-0.035em] text-[#F4F4F8]"
            style={{ fontSize: "clamp(2rem, 4.4vw, 3.6rem)" }}
          >
            <span className="block">Understanding changes</span>
            <span className="block bg-gradient-to-r from-[#F4F4F8] via-[#C4B5FD] to-[#67E8F9] bg-clip-text text-transparent">
              everything.
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-[#A9A5B8] sm:text-[15px]">
            Meet the AI learning system that finds your knowledge gaps, fixes misconceptions and helps you
            master what actually matters.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <Link
              to={startHref}
              className="group inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[13.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9F75FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4F4F8]"
            >
              Start learning
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/demo"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#A78BFA]/45 bg-[#8B5CF6]/15 px-5 text-[13.5px] font-medium text-[#F4F4F8] transition-colors duration-200 hover:border-[#A78BFA] hover:bg-[#8B5CF6]/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4F4F8]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C4B5FD]" />
              Try Judge Demo
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-5 text-[13.5px] font-medium text-[#E7E7F0] transition-colors duration-200 hover:border-white/30 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4F4F8]"
            >
              <Play className="h-3.5 w-3.5" />
              How it works
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
