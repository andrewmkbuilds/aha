import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { PHASES } from "@/components/landing/phase-content";
import PhasePanel from "@/components/landing/PhasePanel";

export default function ProductPreview() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % PHASES.length), 5200);
    return () => window.clearInterval(id);
  }, [paused]);

  const phase = PHASES[active];

  return (
    <section
      id="preview"
      className="relative border-t border-border bg-background px-4 py-20 sm:px-10 sm:py-24 lg:px-16"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
              The learning loop
            </p>
            <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
              Watch a misconception get found, then fixed.
            </h2>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Interactive preview · simulated example
          </span>
        </div>

        <div className="mt-10 overflow-hidden rounded-[24px] border border-border bg-card shadow-[0_32px_90px_-56px_rgba(139,92,246,0.45)]">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="ml-3 truncate font-mono text-[10.5px] tracking-[0.06em] text-muted-foreground">
              aha / learn · linear equations
            </span>
          </div>

          <div className="grid min-w-0 lg:grid-cols-[268px_minmax(0,1fr)]">
            <div className="min-w-0 border-b border-border p-3 lg:border-b-0 lg:border-r">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
                {PHASES.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setActive(i);
                      setPaused(true);
                    }}
                    aria-pressed={i === active}
                    className={`group flex min-w-0 items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      i === active ? "bg-primary/10" : "hover:bg-secondary"
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 font-mono text-[10px] ${
                        i === active ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {p.step}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block truncate text-[13px] font-medium ${
                          i === active ? "text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {p.name}
                      </span>
                      <span className="mt-0.5 hidden text-[11.5px] leading-snug text-muted-foreground lg:block">
                        {p.blurb}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative min-h-[320px] min-w-0 p-5 sm:p-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={phase.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                >
                  <PhasePanel phase={phase.id} />
                </motion.div>
              </AnimatePresence>
              <div className="mt-6 flex items-center gap-1.5">
                {PHASES.map((p, i) => (
                  <span
                    key={p.id}
                    className={`h-[3px] rounded-full transition-all duration-300 ${
                      i === active ? "w-6 bg-primary" : "w-3 bg-border"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
