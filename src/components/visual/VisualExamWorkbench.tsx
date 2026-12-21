import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import VisualFeedbackCard from "@/components/visual/VisualFeedbackCard";
import type { VisualFeedbackResult, VisualStepDiff } from "@/lib/visualEngine";
import { btnGhost, btnPrimary } from "@/lib/ui";

const CHAMBER_LABELS = ["Right Atrium", "Right Ventricle", "Left Atrium", "Left Ventricle"] as const;

/**
 * Interactive Visual Examination Workbench:
 * Q1: Physics Inclined Plane Angle Manipulation + Reasoning
 * Q2: Biology Interactive Heart Diagram Labelling
 * Q3: Mathematics Visual Parabola Parameter Construction + Reasoning
 */
export default function VisualExamWorkbench() {
  // Q1: Inclined Plane (a = g sin(theta) - mu * g * cos(theta))
  const [angle, setAngle] = useState(18);
  const [mu, setMu] = useState(0.2);
  const [rampMoved, setRampMoved] = useState(false);
  const [q1Reason, setQ1Reason] = useState("");

  // Q2: Heart Diagram Labelling
  const [heartLabels, setHeartLabels] = useState<Record<string, string>>({});

  // Q3: Parabola Parameter Matching (target: y = -1x^2 + 4x - 3 -> vertex (2, 1), roots 1 and 3)
  const [pa, setPa] = useState(1);
  const [pb, setPb] = useState(0);
  const [pc, setPc] = useState(0);
  const [q3Reason, setQ3Reason] = useState("");

  const [feedback, setFeedback] = useState<VisualFeedbackResult | null>(null);

  const g = 9.81;
  const rad = (angle * Math.PI) / 180;
  const fParallel = g * Math.sin(rad); // per kg
  const fNormal = g * Math.cos(rad); // per kg
  const fFric = mu * fNormal;
  const accel = Math.max(0, fParallel - fFric);

  // Parabola SVG coordinates
  const toSx = (x: number) => 170 + x * 32;
  const toSy = (y: number) => 95 - y * 16;
  const studentCurve: string[] = [];
  const targetCurve: string[] = [];
  for (let x = -4; x <= 6; x += 0.2) {
    const sy = pa * x * x + pb * x + pc;
    if (sy >= -5 && sy <= 5) studentCurve.push(`${toSx(x).toFixed(1)},${toSy(sy).toFixed(1)}`);
    const ty = -1 * x * x + 4 * x - 3;
    if (ty >= -5 && ty <= 5) targetCurve.push(`${toSx(x).toFixed(1)},${toSy(ty).toFixed(1)}`);
  }

  function gradeVisualExam() {
    const diffs: VisualStepDiff[] = [];
    let pts = 0;

    // Q1 Interaction + Reasoning
    const q1Text = q1Reason.toLowerCase();
    const mentionsParallel = /sin|parallel|down\s*the\s*ramp|slide|increase|larger|greater|faster/.test(q1Text);
    const mentionsNormal = /normal|cos|friction|decrease|smaller|less/.test(q1Text);
    const q1Ok = rampMoved && mentionsParallel && mentionsNormal;
    const q1Partial = rampMoved && (mentionsParallel || mentionsNormal);
    if (q1Ok) pts += 35;
    else if (q1Partial) pts += 20;
    else if (rampMoved) pts += 8;

    diffs.push({
      stepLabel: "Q1 · Inclined Plane Manipulation & Reasoning",
      studentValue: `Tested θ = ${angle}° (a = ${accel.toFixed(2)} m/s²) · "${q1Reason.trim() || "(no explanation)"}"`,
      correctValue: "Increasing θ increases mg sin θ (driving force) AND decreases normal force N = mg cos θ (lowering friction).",
      status: q1Ok ? "correct" : q1Partial ? "error" : "missing",
      note: q1Ok
        ? "Strong synthesis — you linked BOTH the increasing parallel component and decreasing friction."
        : "Explain BOTH forces: as θ increases, mg sin θ grows while normal force mg cos θ (and thus friction μN) shrinks.",
    });

    // Q2 Diagram Labelling
    const expectedHeart: Record<string, string> = {
      tl: "Right Atrium",
      bl: "Right Ventricle",
      tr: "Left Atrium",
      br: "Left Ventricle",
    };
    const rightLabels = Object.entries(expectedHeart).filter(([k, v]) => heartLabels[k] === v).length;
    pts += Math.round((rightLabels / 4) * 30);
    diffs.push({
      stepLabel: "Q2 · Interactive Heart Diagram Labelling",
      studentValue: `${rightLabels}/4 chambers accurately labeled`,
      correctValue: "Viewer's Left = Right Atrium / Right Ventricle · Viewer's Right = Left Atrium / Left Ventricle",
      status: rightLabels === 4 ? "correct" : rightLabels >= 2 ? "error" : "missing",
      note:
        rightLabels === 4
          ? "Exact anatomical orientation! Remember diagrams are drawn from the patient's perspective."
          : "Anatomical diagrams mirror the viewer: the left side of the screen is the patient's RIGHT heart.",
    });

    // Q3 Curve Matching + Reasoning
    const curveExact = pa === -1 && pb === 4 && pc === -3;
    const q3Text = q3Reason.toLowerCase();
    const q3ReasonOk = /negative|down|flip|invert|max|concave/.test(q3Text);
    if (curveExact && q3ReasonOk) pts += 35;
    else if (curveExact || (pa < 0 && q3ReasonOk)) pts += 20;

    diffs.push({
      stepLabel: "Q3 · Visual Parabola Construction (y = −x² + 4x − 3)",
      studentValue: `Built y = ${pa}x² + (${pb})x + (${pc}) · "${q3Reason.trim() || "(no explanation)"}"`,
      correctValue: "a = −1, b = 4, c = −3 · Negative 'a' opens the parabola downward with a maximum vertex at (2, 1).",
      status: curveExact && q3ReasonOk ? "correct" : curveExact || pa < 0 ? "error" : "missing",
      note: curveExact
        ? "Your curve locked cleanly onto the target parabola!"
        : "Flip a to −1 to open downward, then tune b = 4 and c = −3 to align roots at x = 1 and x = 3.",
    });

    setFeedback({
      score: Math.min(100, pts),
      verdict: pts >= 85 ? "mastered" : pts >= 60 ? "almost" : pts >= 35 ? "misconception" : "needs_review",
      headline:
        pts >= 85
          ? "Outstanding visual exam mastery — strong manipulation + causal reasoning!"
          : `Scored ${pts}% across interactive manipulation & written justification.`,
      shortTakeaway: "Inspect each side-by-side step below, adjust your interactive models, and attempt a correction.",
      stepDiffs: diffs,
      source: "sample",
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary/[0.05] px-4 py-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            Interactive Visual Examination · Manipulation + Reasoning
          </p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Manipulate each interactive model first, observe the physical/mathematical outcome, then explain why.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAngle(18);
            setMu(0.2);
            setRampMoved(false);
            setQ1Reason("");
            setHeartLabels({});
            setPa(1);
            setPb(0);
            setPc(0);
            setQ3Reason("");
            setFeedback(null);
          }}
          className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset exam
        </button>
      </div>

      {/* Q1: Inclined Plane */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            Question 1 · Physics Simulation (35 pts)
          </p>
          <span className="font-mono text-[10.5px] text-emerald-500">
            a = g sin({angle}°) − μg cos({angle}°) = {accel.toFixed(2)} m/s²
          </span>
        </div>
        <p className="text-[13.5px] font-medium">
          Adjust the inclined plane angle θ and friction μ to observe how acceleration changes, then explain WHY steeper angles accelerate the block dramatically faster.
        </p>

        <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
          <div className="overflow-hidden rounded-xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 380 165" className="h-[155px] w-full" role="img" aria-label="Interactive inclined plane">
              <line x1="30" y1="145" x2="350" y2="145" stroke="#475569" strokeWidth="2" />
              <line
                x1="310"
                y1="145"
                x2={310 - Math.cos(rad) * 240}
                y2={145 - Math.sin(rad) * 240}
                stroke="#8B5CF6"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Block mid-ramp */}
              <g transform={`translate(${310 - Math.cos(rad) * 130}, ${145 - Math.sin(rad) * 130}) rotate(${angle})`}>
                <rect x="-18" y="-26" width="36" height="26" rx="5" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" strokeWidth="2" />
                <line x1="18" y1="-13" x2={18 + fParallel * 5} y2="-13" stroke="#10B981" strokeWidth="3" />
                <line x1="-18" y1="-13" x2={-18 - fFric * 5} y2="-13" stroke="#F43F5E" strokeWidth="3" />
              </g>
              <text x="14" y="20" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
                θ = {angle}° · g sin θ = {fParallel.toFixed(2)} m/s² · μg cos θ = {fFric.toFixed(2)} m/s²
              </text>
            </svg>
          </div>
          <div className="space-y-2.5">
            <label className="block rounded-xl border border-border bg-background/60 p-2.5 text-[11px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span>Ramp Angle θ</span>
                <span className="text-primary">{angle}°</span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                value={angle}
                onChange={(e) => {
                  setAngle(Number(e.target.value));
                  setRampMoved(true);
                }}
                className="mt-1.5 w-full accent-primary"
              />
            </label>
            <label className="block rounded-xl border border-border bg-background/60 p-2.5 text-[11px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span>Friction Coeff μ</span>
                <span className="text-rose-400">{mu.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.05}
                value={mu}
                onChange={(e) => {
                  setMu(Number(e.target.value));
                  setRampMoved(true);
                }}
                className="mt-1.5 w-full accent-primary"
              />
            </label>
            <textarea
              value={q1Reason}
              onChange={(e) => setQ1Reason(e.target.value)}
              rows={2}
              placeholder="Explain what happens to BOTH the parallel weight force and the normal/friction force as θ increases..."
              className="w-full rounded-xl border border-border bg-background p-2.5 text-[12px]"
            />
          </div>
        </div>
      </section>

      {/* Q2: Interactive Heart Diagram Labelling */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
          Question 2 · Interactive Diagram Labelling (30 pts)
        </p>
        <p className="text-[13.5px] font-medium">
          Label all four chambers on this anatomical heart diagram (remember: left side of diagram = deoxygenated side pumping to lungs).
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: "tl", pos: "Upper-Left Chamber (Blue · Receives from body)", tone: "border-sky-500/35 bg-sky-500/[0.06]" },
            { key: "tr", pos: "Upper-Right Chamber (Red · Receives from lungs)", tone: "border-rose-500/35 bg-rose-500/[0.06]" },
            { key: "bl", pos: "Lower-Left Chamber (Blue · Pumps to lungs)", tone: "border-sky-500/35 bg-sky-500/[0.06]" },
            { key: "br", pos: "Lower-Right Chamber (Thick Red · Pumps to Aorta)", tone: "border-rose-500/35 bg-rose-500/[0.06]" },
          ].map((slot) => (
            <label key={slot.key} className={`block rounded-xl border p-3 ${slot.tone}`}>
              <span className="block text-[11.5px] font-medium text-foreground">{slot.pos}</span>
              <select
                value={heartLabels[slot.key] || ""}
                onChange={(e) => setHeartLabels((prev) => ({ ...prev, [slot.key]: e.target.value }))}
                className="mt-2 h-8 w-full rounded-lg border border-border bg-background px-2 text-[12px]"
              >
                <option value="">Select chamber label…</option>
                {CHAMBER_LABELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      {/* Q3: Interactive Graph Construction */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            Question 3 · Interactive Graph Equation Builder (35 pts)
          </p>
          <span className="font-mono text-[11px] text-primary">
            Your curve: y = {pa}x² {pb >= 0 ? `+ ${pb}` : `− ${Math.abs(pb)}`}x {pc >= 0 ? `+ ${pc}` : `− ${Math.abs(pc)}`}
          </span>
        </div>
        <p className="text-[13.5px] font-medium">
          Adjust a, b, and c until your purple parabola aligns exactly with the gold dashed target curve, then explain what the sign of a controls.
        </p>

        <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
          <div className="overflow-hidden rounded-xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 380 175" className="h-[165px] w-full" role="img" aria-label="Interactive quadratic target matching">
              <line x1="15" y1={toSy(0)} x2="365" y2={toSy(0)} stroke="#475569" />
              <line x1={toSx(0)} y1="10" x2={toSx(0)} y2="165" stroke="#475569" />
              <polyline points={targetCurve.join(" ")} fill="none" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="5 5" />
              <polyline points={studentCurve.join(" ")} fill="none" stroke="#8B5CF6" strokeWidth="3" />
              <text x="14" y="18" fill="#FDE047" fontSize="9.5" fontFamily="monospace">Gold dashed = target curve (vertex (2, 1))</text>
            </svg>
          </div>
          <div className="space-y-2">
            {[
              { label: "a", val: pa, min: -2, max: 2, set: setPa },
              { label: "b", val: pb, min: -6, max: 6, set: setPb },
              { label: "c", val: pc, min: -6, max: 6, set: setPc },
            ].map((s) => (
              <label key={s.label} className="block rounded-xl border border-border bg-background/60 px-3 py-2 text-[11px]">
                <div className="flex justify-between font-mono text-[10px]">
                  <span>Parameter {s.label}</span>
                  <span className="text-primary">{s.val}</span>
                </div>
                <input type="range" min={s.min} max={s.max} step={1} value={s.val} onChange={(e) => s.set(Number(e.target.value))} className="mt-1 w-full accent-primary" />
              </label>
            ))}
            <input
              value={q3Reason}
              onChange={(e) => setQ3Reason(e.target.value)}
              placeholder="Explain what a < 0 does to the parabola..."
              className="h-9 w-full rounded-xl border border-border bg-background px-3 text-[12px]"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button type="button" onClick={gradeVisualExam} className={`${btnPrimary} h-10 px-5`}>
          <Sparkles className="h-4 w-4" /> Evaluate visual exam &amp; reasoning
        </button>
      </div>

      {feedback && (
        <div className="space-y-2">
          <VisualFeedbackCard feedback={feedback} onRetry={() => setFeedback(null)} retryLabel="Adjust models & re-evaluate" />
          {feedback.score >= 85 && (
            <p className="flex items-center gap-1.5 text-[12px] text-emerald-500">
              <CheckCircle2 className="h-4 w-4" /> Visual manipulation + conceptual reasoning verified!
            </p>
          )}
        </div>
      )}
    </div>
  );
}
