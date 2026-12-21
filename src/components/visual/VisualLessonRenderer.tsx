import { CheckCircle2, HelpCircle, Info, Sparkles } from "lucide-react";
import { useState } from "react";
import { DnaReplicationSim, HumanHeartSim, PhotosynthesisSim } from "@/components/visual/labs/BiologySims";
import { AtomBuilderSim, ChemicalBondingSim, StatesEquationsSim } from "@/components/visual/labs/ChemistrySims";
import { LogicGatesSim, SortingAlgorithmsSim } from "@/components/visual/labs/CsSims";
import { SolarSystemSim, WaterCycleSim } from "@/components/visual/labs/GeoAstroSims";
import { ProbabilityFractionsSim, QuadraticExplorerSim, TrigUnitCircleSim } from "@/components/visual/labs/MathSims";
import { ElectricCircuitsSim, ElectricMotorSim, NewtonsLawsSim, WavesOpticsSim } from "@/components/visual/labs/PhysicsSims";
import type { VisualLessonSpec } from "@/lib/visualEngine";

interface Props {
  spec: VisualLessonSpec;
  compact?: boolean;
  showMiniCheck?: boolean;
  onQuizAnswered?: (correct: boolean) => void;
}

/**
 * Safely renders validated structured visual specifications using AHA's
 * built-in interactive simulation library or structured diagram/step renderers.
 * Never executes raw AI-generated HTML or JavaScript.
 */
export default function VisualLessonRenderer({ spec, compact = false, showMiniCheck = false, onQuizAnswered }: Props) {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  function renderCoreVisual() {
    switch (spec.templateId) {
      case "photosynthesis":
        return <PhotosynthesisSim compact={compact} />;
      case "human_heart":
        return <HumanHeartSim compact={compact} />;
      case "dna_replication":
        return <DnaReplicationSim />;
      case "newtons_laws":
        return <NewtonsLawsSim compact={compact} />;
      case "electric_circuits":
        return <ElectricCircuitsSim compact={compact} />;
      case "electric_motor":
        return <ElectricMotorSim compact={compact} />;
      case "waves_optics":
        return <WavesOpticsSim />;
      case "atom_builder":
        return <AtomBuilderSim />;
      case "chemical_bonding":
        return <ChemicalBondingSim compact={compact} />;
      case "states_equations":
        return <StatesEquationsSim />;
      case "quadratic_explorer":
        return <QuadraticExplorerSim compact={compact} />;
      case "trig_unit_circle":
        return <TrigUnitCircleSim />;
      case "probability_fractions":
        return <ProbabilityFractionsSim />;
      case "solar_system":
        return <SolarSystemSim compact={compact} />;
      case "water_cycle":
        return <WaterCycleSim />;
      case "sorting_algorithms":
        return <SortingAlgorithmsSim compact={compact} />;
      case "logic_gates":
        return <LogicGatesSim />;
      default:
        return (
          <StructuredVisualCanvas
            spec={spec}
            activeStepIdx={activeStepIdx}
            onSelectStep={setActiveStepIdx}
          />
        );
    }
  }

  return (
    <div className="space-y-3">
      {/* Compact Visual Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-primary">
            <Sparkles className="h-2.5 w-2.5" /> {spec.format.replace(/_/g, " ")}
          </span>
          <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9.5px] uppercase text-muted-foreground">
            {spec.source === "live_ai" ? "Live AI Visual Spec" : "Interactive Lab Model"}
          </span>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">{spec.subject}</span>
      </div>

      {/* Main Interactive Visual Surface */}
      {renderCoreVisual()}

      {/* Transparent simplified-model disclosure */}
      <p className="flex items-start gap-1.5 rounded-xl border border-border bg-secondary/35 px-3 py-2 text-[11px] text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
        <span>{spec.modelNote}</span>
      </p>

      {/* Optional inline visual knowledge check (SHOW FIRST -> EXPLAIN SECOND -> TEST THIRD) */}
      {showMiniCheck && spec.miniChallenge && (
        <div className="rounded-2xl border border-primary/25 bg-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              Test Third · Quick Visual Check
            </p>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <HelpCircle className="h-3.5 w-3.5" /> {showHint ? "Hide hint" : "Need a hint?"}
            </button>
          </div>
          <p className="text-[13px] font-medium text-foreground">{spec.miniChallenge.prompt}</p>
          {showHint && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11.5px] text-amber-700 dark:text-amber-300">
              Hint: {spec.miniChallenge.hint}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {spec.miniChallenge.options.map((opt, idx) => {
              const picked = selectedChoice === idx;
              const isCorrect = idx === spec.miniChallenge.correctIndex;
              const revealed = selectedChoice !== null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedChoice(idx);
                    onQuizAnswered?.(isCorrect);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left text-[12px] transition-colors ${
                    revealed && isCorrect
                      ? "border-emerald-500 bg-emerald-500/15 font-medium text-foreground"
                      : revealed && picked && !isCorrect
                        ? "border-rose-500 bg-rose-500/15 text-foreground"
                        : "border-border bg-background/60 hover:border-primary/45"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selectedChoice !== null && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[12px] ${
                selectedChoice === spec.miniChallenge.correctIndex
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200"
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{spec.miniChallenge.explanation}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Safe structured visual renderer for arbitrary AI-generated concepts that don't
 * map to one of the 17 dedicated simulations (interactive flowcharts, clickable
 * step proofs, hotspot explorers, and visual comparisons — zero raw HTML/JS).
 */
function StructuredVisualCanvas({
  spec,
  activeStepIdx,
  onSelectStep,
}: {
  spec: VisualLessonSpec;
  activeStepIdx: number;
  onSelectStep: (i: number) => void;
}) {
  const steps = spec.stepProof ?? [];
  const flow = spec.flowSteps ?? [];

  if (steps.length > 0) {
    const active = steps[Math.min(activeStepIdx, steps.length - 1)];
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-[#0C0E18] p-4">
        <div className="flex flex-wrap gap-1.5">
          {steps.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`rounded-full border px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                idx === activeStepIdx
                  ? "border-primary bg-primary text-white"
                  : "border-slate-700 bg-slate-900 text-slate-300 hover:border-primary/50"
              }`}
            >
              Step {s.step}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {steps.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`block w-full rounded-xl border p-3 text-left transition-all ${
                idx === activeStepIdx
                  ? "border-primary bg-primary/15"
                  : "border-slate-800 bg-slate-900/60 opacity-75 hover:opacity-100"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-primary">
                  Step {s.step} · {s.label}
                </span>
                <span className="font-mono text-[13px] font-semibold text-white">{s.expression}</span>
              </div>
              {idx === activeStepIdx && <p className="mt-1.5 text-[12px] text-slate-300">{s.why}</p>}
            </button>
          ))}
        </div>
        {active && (
          <p className="font-mono text-[10.5px] text-slate-400">
            Selected: Step {active.step} — Click any transformation row to inspect why it holds.
          </p>
        )}
      </div>
    );
  }

  if (flow.length > 0) {
    const active = flow[Math.min(activeStepIdx, flow.length - 1)];
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-[#0C0E18] p-4">
        <div className="grid gap-2 sm:grid-cols-3">
          {flow.map((node, idx) => (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`rounded-xl border p-3 text-left transition-all ${
                idx === activeStepIdx
                  ? "border-primary bg-primary/20 text-white"
                  : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-primary/40"
              }`}
            >
              <p className="font-mono text-[9.5px] uppercase text-primary">{node.badge || `Stage ${idx + 1}`}</p>
              <p className="mt-0.5 text-[13px] font-medium">{node.title}</p>
            </button>
          ))}
        </div>
        {active && (
          <div className="rounded-xl border border-primary/30 bg-slate-950/80 px-3.5 py-2.5 text-[12px] text-slate-200">
            <strong className="text-primary">{active.title}:</strong> {active.caption}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-2.5 rounded-2xl border border-border bg-[#0C0E18] p-4 sm:grid-cols-2">
      {spec.hotspots.map((h) => (
        <div key={h.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
          <p className="text-[12.5px] font-semibold text-white">{h.label}</p>
          <p className="mt-1 text-[11.5px] text-slate-300">{h.shortNote}</p>
        </div>
      ))}
    </div>
  );
}
