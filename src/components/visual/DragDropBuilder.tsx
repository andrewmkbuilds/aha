import { CheckCircle2, GripVertical, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import VisualFeedbackCard from "@/components/visual/VisualFeedbackCard";
import type { VisualFeedbackResult, VisualLabCategory, VisualStepDiff } from "@/lib/visualEngine";
import { btnGhost, btnPrimary } from "@/lib/ui";

interface BuildSlot {
  id: string;
  label: string;
  hint: string;
  expectedItemId: string;
  explanation: string;
}

interface BuildPiece {
  id: string;
  label: string;
  badge: string;
}

interface BuildChallenge {
  id: string;
  category: VisualLabCategory;
  subject: string;
  title: string;
  instruction: string;
  slots: BuildSlot[];
  pieces: BuildPiece[];
}

export const BUILD_CHALLENGES: BuildChallenge[] = [
  {
    id: "build-bio-cell",
    category: "biology",
    subject: "Biology",
    title: "Build a Plant Cell",
    instruction: "Drag (or tap a piece, then tap a zone) to place each organelle into its functional zone.",
    slots: [
      { id: "s1", label: "Genetic Control Center", hint: "Stores chromosomes & coordinates transcription", expectedItemId: "nucleus", explanation: "The Nucleus houses DNA and directs cellular activity." },
      { id: "s2", label: "Solar Sugar Factory", hint: "Captures photons to drive photosynthesis", expectedItemId: "chloroplast", explanation: "Chloroplasts contain chlorophyll for light reactions & Calvin Cycle." },
      { id: "s3", label: "ATP Powerhouse", hint: "Breaks down glucose via aerobic respiration", expectedItemId: "mitochondria", explanation: "Mitochondria generate usable ATP for both plant and animal cells." },
      { id: "s4", label: "Rigid Structural Boundary", hint: "Cellulose outer layer maintaining turgor pressure", expectedItemId: "cell_wall", explanation: "The cellulose Cell Wall protects plant cells from bursting in hypotonic water." },
    ],
    pieces: [
      { id: "mitochondria", label: "Mitochondria", badge: "ATP" },
      { id: "cell_wall", label: "Cell Wall", badge: "Cellulose" },
      { id: "nucleus", label: "Nucleus", badge: "DNA" },
      { id: "chloroplast", label: "Chloroplast", badge: "Photons" },
    ],
  },
  {
    id: "build-chem-mol",
    category: "chemistry",
    subject: "Chemistry",
    title: "Construct Water & Salt Bonds",
    instruction: "Place each chemical building block into its matching bonding role.",
    slots: [
      { id: "c1", label: "Central Polar Atom in H₂O", hint: "Has 2 lone pairs & electronegativity 3.44", expectedItemId: "oxygen", explanation: "Oxygen pulls shared electrons closer, creating water's bent polar dipole." },
      { id: "c2", label: "Electron Donor in NaCl", hint: "Group 1 metal with 1 valence electron", expectedItemId: "sodium", explanation: "Sodium donates its 3s¹ electron to become a stable Na⁺ cation." },
      { id: "c3", label: "Electron Receiver in NaCl", hint: "Group 17 halogen needing 1 electron for an octet", expectedItemId: "chlorine", explanation: "Chlorine accepts 1 electron to form a full-shell Cl⁻ anion." },
      { id: "c4", label: "Shares 1 Electron Pair Each with O", hint: "Needs 2 electrons total to fill its 1s shell", expectedItemId: "hydrogen", explanation: "Two Hydrogen atoms each form a polar covalent bond with Oxygen." },
    ],
    pieces: [
      { id: "chlorine", label: "Chlorine (Cl)", badge: "7 val e⁻" },
      { id: "hydrogen", label: "2× Hydrogen (H)", badge: "1 val e⁻" },
      { id: "sodium", label: "Sodium (Na)", badge: "1 val e⁻" },
      { id: "oxygen", label: "Oxygen (O)", badge: "6 val e⁻" },
    ],
  },
  {
    id: "build-phys-circuit",
    category: "physics",
    subject: "Physics",
    title: "Wire a Safe Series Lamp Circuit",
    instruction: "Arrange components in logical circuit order from power source through control and load.",
    slots: [
      { id: "p1", label: "1. Potential Source", hint: "Creates voltage difference V to drive current", expectedItemId: "battery", explanation: "The Battery supplies electromotive force (EMF) around the closed loop." },
      { id: "p2", label: "2. Loop Control", hint: "Safely opens or closes the conductive path", expectedItemId: "switch", explanation: "A Switch in series interrupts current everywhere when opened." },
      { id: "p3", label: "3. Current Limiter", hint: "Adds controlled Ω to protect delicate loads", expectedItemId: "resistor", explanation: "A series Resistor limits I = V / R_total so the lamp doesn't burn out." },
      { id: "p4", label: "4. Energy Converter (Load)", hint: "Converts electrical power P = I²R into light", expectedItemId: "bulb", explanation: "The Lightbulb dissipates electrical power as visible light and heat." },
    ],
    pieces: [
      { id: "resistor", label: "Resistor (6 Ω)", badge: "Limit I" },
      { id: "bulb", label: "Lightbulb", badge: "Load" },
      { id: "battery", label: "Battery (12 V)", badge: "Source" },
      { id: "switch", label: "Toggle Switch", badge: "Control" },
    ],
  },
  {
    id: "build-math-algebra",
    category: "mathematics",
    subject: "Mathematics",
    title: "Solve 2x + 6 = 14 Step-by-Step",
    instruction: "Place each valid algebraic transformation tile in exact deductive order.",
    slots: [
      { id: "m1", label: "Step 1 · Isolate the 2x term", hint: "Undo the +6 symmetrically on both sides", expectedItemId: "sub6", explanation: "Subtracting 6 from both sides preserves equality: 2x + 6 − 6 = 14 − 6." },
      { id: "m2", label: "Step 2 · Simplified equation", hint: "Evaluate both sides cleanly", expectedItemId: "eq2x8", explanation: "After canceling +6/−6, we obtain 2x = 8." },
      { id: "m3", label: "Step 3 · Isolate x", hint: "Apply inverse operation of multiplying by 2", expectedItemId: "div2", explanation: "Dividing both sides by 2 gives x = 4." },
      { id: "m4", label: "Step 4 · Verify solution", hint: "Substitute back into the original equation", expectedItemId: "check", explanation: "2(4) + 6 = 8 + 6 = 14 ✓ confirms zero arithmetic errors." },
    ],
    pieces: [
      { id: "div2", label: "Divide both sides by 2", badge: "÷ 2" },
      { id: "check", label: "Check: 2(4) + 6 = 14 ✓", badge: "Verify" },
      { id: "sub6", label: "Subtract 6 from both sides", badge: "− 6" },
      { id: "eq2x8", label: "Simplify to 2x = 8", badge: "Reduce" },
    ],
  },
  {
    id: "build-geo-water",
    category: "geography",
    subject: "Geography",
    title: "Sequence the Water Cycle",
    instruction: "Order the four hydrologic stages starting from solar-heated oceans.",
    slots: [
      { id: "g1", label: "Stage 1 · Surface → Sky", hint: "Solar energy converts liquid water into vapor", expectedItemId: "evap", explanation: "Evaporation lifts invisible water vapor from oceans and lakes." },
      { id: "g2", label: "Stage 2 · Vapor → Clouds", hint: "Cooling at high altitude forms droplets", expectedItemId: "cond", explanation: "Condensation turns cooling vapor into visible cloud droplets." },
      { id: "g3", label: "Stage 3 · Clouds → Land", hint: "Heavy droplets fall under gravity", expectedItemId: "precip", explanation: "Precipitation returns water as rain, snow, or hail." },
      { id: "g4", label: "Stage 4 · Land → Ocean", hint: "Rivers & aquifers close the global loop", expectedItemId: "collect", explanation: "Runoff and groundwater collection return water back to ocean basins." },
    ],
    pieces: [
      { id: "precip", label: "Precipitation", badge: "Rain/Snow" },
      { id: "collect", label: "Runoff & Collection", badge: "Rivers" },
      { id: "evap", label: "Evaporation", badge: "Solar Heat" },
      { id: "cond", label: "Condensation", badge: "Clouds" },
    ],
  },
  {
    id: "build-cs-swap",
    category: "computer_science",
    subject: "Computer Science",
    title: "Assemble a Bug-Free Array Swap",
    instruction: "Order the 4 algorithm blocks so two out-of-order array elements swap WITHOUT overwriting data.",
    slots: [
      { id: "cs1", label: "Line 1 · Condition check", hint: "Only swap when the left element is larger", expectedItemId: "cmp", explanation: "Checking A[j] > A[j+1] prevents unnecessary swaps on already-ordered pairs." },
      { id: "cs2", label: "Line 2 · Save first value safely", hint: "Copy A[j] before overwriting it!", expectedItemId: "save", explanation: "Saving temp = A[j] prevents losing A[j]'s value on the next assignment." },
      { id: "cs3", label: "Line 3 · Move smaller element left", hint: "Now safe to overwrite slot j", expectedItemId: "move", explanation: "A[j] = A[j+1] puts the smaller element into the left position." },
      { id: "cs4", label: "Line 4 · Restore saved element right", hint: "Complete the swap using temp", expectedItemId: "restore", explanation: "A[j+1] = temp places the larger value into the right slot cleanly." },
    ],
    pieces: [
      { id: "move", label: "A[j] = A[j + 1]", badge: "Assign" },
      { id: "restore", label: "A[j + 1] = temp", badge: "Finish" },
      { id: "cmp", label: "if (A[j] > A[j + 1])", badge: "Guard" },
      { id: "save", label: "let temp = A[j]", badge: "Buffer" },
    ],
  },
];

export default function DragDropBuilder({ initialCategory }: { initialCategory?: VisualLabCategory }) {
  const initialIdx = initialCategory
    ? Math.max(0, BUILD_CHALLENGES.findIndex((c) => c.category === initialCategory))
    : 0;
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [selectedPiece, setSelectedPiece] = useState<string | null>(null);
  const [draggingPiece, setDraggingPiece] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<VisualFeedbackResult | null>(null);

  const challenge = BUILD_CHALLENGES[activeIdx];
  const placedPieceIds = new Set(Object.values(placements));
  const pieceMap = new Map(challenge.pieces.map((p) => [p.id, p]));

  function selectChallenge(idx: number) {
    setActiveIdx(idx);
    setPlacements({});
    setSelectedPiece(null);
    setFeedback(null);
  }

  function assignPiece(slotId: string, pieceId: string) {
    setPlacements((prev) => {
      const next = { ...prev };
      // Remove pieceId if already placed in another slot
      for (const [k, v] of Object.entries(next)) {
        if (v === pieceId) delete next[k];
      }
      next[slotId] = pieceId;
      return next;
    });
    setSelectedPiece(null);
    setFeedback(null);
  }

  function clearSlot(slotId: string) {
    setPlacements((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
    setFeedback(null);
  }

  function evaluateBuild() {
    let correctCount = 0;
    const stepDiffs: VisualStepDiff[] = challenge.slots.map((slot) => {
      const placedId = placements[slot.id];
      const placed = placedId ? pieceMap.get(placedId) : null;
      const expected = pieceMap.get(slot.expectedItemId);
      const isOk = placedId === slot.expectedItemId;
      if (isOk) correctCount++;
      return {
        stepLabel: slot.label,
        studentValue: placed ? placed.label : "(empty slot)",
        correctValue: expected?.label ?? slot.expectedItemId,
        status: !placed ? "missing" : isOk ? "correct" : "error",
        note: slot.explanation,
      };
    });

    const score = Math.round((correctCount / challenge.slots.length) * 100);
    setFeedback({
      score,
      verdict: score === 100 ? "mastered" : score >= 75 ? "almost" : score >= 40 ? "misconception" : "needs_review",
      headline:
        score === 100
          ? `Exact build! Every ${challenge.subject} block is in its right causal slot.`
          : `${correctCount}/${challenge.slots.length} slots right — inspect the highlighted mismatches below.`,
      shortTakeaway:
        score === 100
          ? "Notice how every component's role connects directly to the next stage."
          : "Compare each red slot against the green target model, then swap and retry.",
      stepDiffs,
      source: "sample",
    });
  }

  const allFilled = challenge.slots.every((s) => Boolean(placements[s.id]));

  return (
    <div className="space-y-4">
      {/* Subject challenge pills */}
      <div className="flex flex-wrap gap-1.5">
        {BUILD_CHALLENGES.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            onClick={() => selectChallenge(idx)}
            className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
              activeIdx === idx
                ? "border-primary bg-primary/15 font-medium text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {c.subject}: {c.title}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              Hands-on Drag, Drop &amp; Build · {challenge.subject}
            </p>
            <h3 className="mt-0.5 text-[17px] font-medium">{challenge.title}</h3>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{challenge.instruction}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacements({});
              setSelectedPiece(null);
              setFeedback(null);
            }}
            className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset board
          </button>
        </div>

        {/* Piece tray (draggable + tap-selectable for mobile) */}
        <div>
          <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Available pieces — drag to a slot or tap to select
          </p>
          <div className="flex flex-wrap gap-2">
            {challenge.pieces.map((piece) => {
              const used = placedPieceIds.has(piece.id);
              const picked = selectedPiece === piece.id;
              return (
                <button
                  key={piece.id}
                  type="button"
                  draggable={!used}
                  onDragStart={() => setDraggingPiece(piece.id)}
                  onDragEnd={() => setDraggingPiece(null)}
                  onClick={() => {
                    if (!used) setSelectedPiece((curr) => (curr === piece.id ? null : piece.id));
                  }}
                  disabled={used}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12.5px] transition-all ${
                    used
                      ? "border-border/50 bg-secondary/30 text-muted-foreground/50 line-through"
                      : picked
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "cursor-grab border-primary/35 bg-primary/10 text-foreground hover:border-primary"
                  }`}
                >
                  <GripVertical className="h-3.5 w-3.5 opacity-60" />
                  <span className="font-medium">{piece.label}</span>
                  <span className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] ${picked ? "bg-white/20 text-white" : "bg-background/80 text-muted-foreground"}`}>
                    {piece.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target drop slots */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          {challenge.slots.map((slot) => {
            const placedId = placements[slot.id];
            const placed = placedId ? pieceMap.get(placedId) : null;
            const slotResult = feedback?.stepDiffs.find((d) => d.stepLabel === slot.label);
            return (
              <div
                key={slot.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingPiece) {
                    assignPiece(slot.id, draggingPiece);
                    setDraggingPiece(null);
                  }
                }}
                onClick={() => {
                  if (selectedPiece) {
                    assignPiece(slot.id, selectedPiece);
                  } else if (placed) {
                    clearSlot(slot.id);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (selectedPiece) assignPiece(slot.id, selectedPiece);
                    else if (placed) clearSlot(slot.id);
                  }
                }}
                className={`rounded-xl border-2 border-dashed p-3.5 text-left transition-all ${
                  slotResult?.status === "correct"
                    ? "border-emerald-500 bg-emerald-500/10"
                    : slotResult?.status === "error"
                      ? "border-rose-500 bg-rose-500/10"
                      : selectedPiece
                        ? "cursor-pointer border-primary/70 bg-primary/[0.06]"
                        : placed
                          ? "cursor-pointer border-solid border-primary/40 bg-background/80"
                          : "border-border bg-background/40 hover:border-primary/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-foreground">{slot.label}</span>
                  {slotResult?.status === "correct" && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{slot.hint}</p>
                <div className="mt-2.5">
                  {placed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/15 px-2.5 py-1 text-[12px] font-medium text-primary">
                      {placed.label}
                      <span className="text-[10px] opacity-70">(tap to remove)</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {selectedPiece ? "Tap here to drop selected piece" : "Drop piece here"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11.5px] text-muted-foreground">
            {Object.keys(placements).length}/{challenge.slots.length} slots filled
          </p>
          <button type="button" disabled={!allFilled} onClick={evaluateBuild} className={`${btnPrimary} h-9 px-4`}>
            <Sparkles className="h-3.5 w-3.5" /> Check my build
          </button>
        </div>

        {feedback && (
          <VisualFeedbackCard
            feedback={feedback}
            onRetry={() => {
              setPlacements({});
              setFeedback(null);
            }}
            retryLabel="Try build again"
          />
        )}
      </div>
    </div>
  );
}
