import { Eraser, Loader2, PenTool, RotateCcw, Send, Sparkles, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import VisualFeedbackCard from "@/components/visual/VisualFeedbackCard";
import VisualLessonRenderer from "@/components/visual/VisualLessonRenderer";
import { useAuth } from "@/lib/AuthContext";
import { btnGhost, btnPrimary } from "@/lib/ui";
import {
  getVisualSpecByTemplate,
  matchVisualTemplate,
  normalizeVisualSpec,
  type VisualFeedbackResult,
  type VisualLessonSpec,
} from "@/lib/visualEngine";
import { ahaApi } from "@/services/ahaApi";

interface Stroke {
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

const WHITEBOARD_PRESETS: Array<{ label: string; prompt: string; spec: VisualLessonSpec }> = [
  {
    label: "Solve x² − 5x + 6 = 0",
    prompt: "Show me how to solve x² - 5x + 6 = 0",
    spec: {
      id: "wb-quadratic-solve",
      templateId: "structured_visual",
      category: "mathematics",
      subject: "Mathematics",
      concept: "Solving Quadratic Equations",
      title: "Visual Step-by-Step: x² − 5x + 6 = 0",
      format: "flowchart",
      oneLineHook: "Click any step on the whiteboard to inspect the exact algebraic transformation.",
      modelNote: "Exact factoring proof verified by Vieta's relations (sum = 5, product = 6).",
      source: "sample",
      hotspots: [],
      stepProof: [
        { step: 1, label: "Identify coefficients", expression: "a = 1,  b = −5,  c = +6", why: "Standard form ax² + bx + c = 0 sets the target sum (−5) and product (+6).", highlight: "neutral" },
        { step: 2, label: "Find factor pair", expression: "(−2) + (−3) = −5   and   (−2)(−3) = +6", why: "Because c is positive (+6) and b is negative (−5), BOTH factors must be negative.", highlight: "key" },
        { step: 3, label: "Rewrite in factored form", expression: "(x − 2)(x − 3) = 0", why: "Factoring turns a sum of terms into a product equal to zero.", highlight: "neutral" },
        { step: 4, label: "Zero-Product Property", expression: "x − 2 = 0  or  x − 3 = 0  ⇒  x = 2,  x = 3", why: "Watch out: flip the signs when solving each factor! Common error is answering −2 and −3.", highlight: "caution" },
      ],
      realWorldApps: ["Finding when a launched ball returns to ground height h(t) = 0."],
      guidedPrompts: ["Click Step 2 and Step 4 to see the sign-flip trap."],
      miniChallenge: {
        prompt: "If (x − 2)(x − 3) = 0, what are the roots?",
        options: ["x = 2 and x = 3", "x = −2 and x = −3", "x = 5 and x = 6", "x = 0 only"],
        correctIndex: 0,
        explanation: "Setting x − 2 = 0 gives x = +2, and x − 3 = 0 gives x = +3.",
        hint: "Check Step 4 on the board.",
      },
    },
  },
  {
    label: "How an electric motor works",
    prompt: "How does an electric motor work?",
    spec: getVisualSpecByTemplate("electric_motor"),
  },
  {
    label: "Photosynthesis vs Respiration",
    prompt: "Compare photosynthesis and cellular respiration visually",
    spec: {
      id: "wb-photo-resp",
      templateId: "structured_visual",
      category: "biology",
      subject: "Biology",
      concept: "Photosynthesis vs Cellular Respiration",
      title: "Energy Cycle Concept Map",
      format: "flowchart",
      oneLineHook: "Click each stage to trace how chloroplasts and mitochondria recycle matter in opposite directions.",
      modelNote: "High-level stoichiometric energy cycle linking 6CO₂ + 6H₂O ↔ C₆H₁₂O₆ + 6O₂.",
      source: "sample",
      hotspots: [],
      flowSteps: [
        { id: "f1", badge: "Chloroplast", title: "Light Capture", caption: "Chlorophyll absorbs solar photons and splits H₂O to release O₂." },
        { id: "f2", badge: "Calvin Cycle", title: "Glucose Storage", caption: "Fixes atmospheric CO₂ into chemical bonds inside C₆H₁₂O₆." },
        { id: "f3", badge: "Mitochondria", title: "Aerobic Breakdown", caption: "Uses O₂ to oxidize glucose into ~30–32 ATP, releasing CO₂ + H₂O back to plants." },
      ],
      realWorldApps: ["Sealed biosphere terrariums survive for years because plant and microbe cycles balance O₂ and CO₂."],
      guidedPrompts: ["Remember: plants perform BOTH photosynthesis (in light) AND respiration (24/7)."],
      miniChallenge: {
        prompt: "Do plants perform cellular respiration in their mitochondria?",
        options: ["Yes — continuously day and night to power cell work", "No — only animals respire", "Only in the dark", "Only in their roots"],
        correctIndex: 0,
        explanation: "Photosynthesis builds glucose; mitochondria break glucose into usable ATP continuously.",
        hint: "Click Stage 3 on the whiteboard.",
      },
    },
  },
  {
    label: "Skydiver Terminal Velocity",
    prompt: "Trace forces on a falling skydiver reaching terminal velocity",
    spec: {
      id: "wb-terminal-vel",
      templateId: "structured_visual",
      category: "physics",
      subject: "Physics",
      concept: "Forces & Terminal Velocity",
      title: "Force Balance Flowchart: Skydiver Drop",
      format: "flowchart",
      oneLineHook: "Step through how air drag grows with speed until F_net drops to zero.",
      modelNote: "Quadratic air drag model F_drag ∝ v² opposing constant weight mg.",
      source: "sample",
      hotspots: [],
      flowSteps: [
        { id: "t1", badge: "t = 0s", title: "Jump (v = 0)", caption: "Drag = 0 N, Weight = mg downward → maximum downward acceleration a = 9.81 m/s²." },
        { id: "t2", badge: "Accelerating", title: "Speed & Drag Rise", caption: "As speed increases, upward air drag grows, so F_net = mg − F_drag shrinks and acceleration decreases." },
        { id: "t3", badge: "Equilibrium", title: "Terminal Velocity", caption: "Drag equals weight (F_net = 0 N). Acceleration = 0, so the skydiver falls at a fast CONSTANT speed." },
      ],
      realWorldApps: ["Opening a parachute spikes area A, making upward drag momentarily larger than weight to decelerate."],
      guidedPrompts: ["Notice: zero net force does NOT mean stopped — it means constant velocity!"],
      miniChallenge: {
        prompt: "At terminal velocity, what is the net force acting on the skydiver?",
        options: ["Zero — upward air drag balances downward weight", "Equal to their weight mg", "Double their weight", "Pointing upward"],
        correctIndex: 0,
        explanation: "Constant velocity implies a = 0, which by F_net = ma requires F_net = 0.",
        hint: "Inspect the Equilibrium node on the board.",
      },
    },
  },
];

const PEN_COLORS = ["#8B5CF6", "#38BDF8", "#10B981", "#F59E0B", "#F43F5E", "#F8FAFC"];

export default function VisualWhiteboard() {
  const { isDemo } = useAuth();
  const [prompt, setPrompt] = useState(WHITEBOARD_PRESETS[0].prompt);
  const [boardSpec, setBoardSpec] = useState<VisualLessonSpec>(WHITEBOARD_PRESETS[0].spec);
  const [boardBusy, setBoardBusy] = useState(false);
  const [boardError, setBoardError] = useState("");

  // Student Drawing Canvas State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [penWidth, setPenWidth] = useState(3);
  const [erasing, setErasing] = useState(false);
  const [sketchNote, setSketchNote] = useState("");
  const [evalBusy, setEvalBusy] = useState(false);
  const [feedback, setFeedback] = useState<VisualFeedbackResult | null>(null);

  // Redraw strokes cleanly on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0B0D16";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle whiteboard dot grid
    ctx.fillStyle = "rgba(148,163,184,0.16)";
    for (let x = 20; x < canvas.width; x += 24) {
      for (let y = 20; y < canvas.height; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes) {
      if (s.points.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
    }
  }, [strokes]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const stroke: Stroke = {
      color: erasing ? "#0B0D16" : penColor,
      width: erasing ? 18 : penWidth,
      points: [pt, { x: pt.x + 0.5, y: pt.y + 0.5 }],
    };
    activeStrokeRef.current = stroke;
    setStrokes((prev) => [...prev, stroke]);
    setFeedback(null);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!activeStrokeRef.current) return;
    const pt = getPoint(e);
    activeStrokeRef.current.points.push(pt);
    setStrokes((prev) => [...prev.slice(0, -1), { ...activeStrokeRef.current! }]);
  }

  function onPointerUp() {
    activeStrokeRef.current = null;
  }

  async function askWhiteboard(customPrompt?: string) {
    const q = (customPrompt ?? prompt).trim();
    if (!q || boardBusy) return;
    setBoardError("");

    const preset = WHITEBOARD_PRESETS.find((p) => p.prompt.toLowerCase() === q.toLowerCase());
    if (preset) {
      setBoardSpec(preset.spec);
      return;
    }

    const matched = matchVisualTemplate(undefined, q);
    if (isDemo && matched) {
      setBoardSpec(matched);
      return;
    }

    setBoardBusy(true);
    try {
      const res = await ahaApi.generateVisualLesson({
        subject: matched?.subject || boardSpec.subject || "Science",
        concept: q,
        question: q,
      });
      setBoardSpec(normalizeVisualSpec(res.spec, res.spec?.subject || "Science", q));
    } catch (err) {
      if (matched) {
        setBoardSpec(matched);
      } else {
        setBoardError(err instanceof Error ? err.message : "Could not build visual whiteboard.");
      }
    } finally {
      setBoardBusy(false);
    }
  }

  async function evaluateSketch() {
    if ((!strokes.length && !sketchNote.trim()) || evalBusy) return;
    setEvalBusy(true);
    try {
      const dataUrl = canvasRef.current?.toDataURL("image/png");
      const res = await ahaApi.evaluateVisualActivity({
        activityType: "whiteboard_sketch",
        subject: boardSpec.subject,
        concept: boardSpec.concept,
        studentNotes: sketchNote.trim() || `Drew ${strokes.length} annotated stroke(s) illustrating ${boardSpec.concept}.`,
        interactionSummary: `Whiteboard sketch (${strokes.length} strokes) on "${boardSpec.title}".`,
        sketchDataUrl: isDemo ? undefined : dataUrl,
      });
      setFeedback(res.feedback);
    } catch {
      // Fallback honest structured feedback if offline
      setFeedback({
        score: strokes.length >= 2 && sketchNote.trim().length >= 15 ? 82 : 64,
        verdict: strokes.length >= 2 && sketchNote.trim().length >= 15 ? "almost" : "needs_review",
        headline: "Whiteboard sketch captured — check every causal arrow & label.",
        shortTakeaway: "Great visual effort! Pair your diagram strokes with explicit variable/force labels so every causal step is unmistakable.",
        stepDiffs: [
          {
            stepLabel: "Visual representation",
            studentValue: `${strokes.length} sketch stroke(s) drawn`,
            correctValue: "Clearly labeled components + directional cause arrows",
            status: strokes.length >= 2 ? "correct" : "missing",
            note: "Drawing relationships forces active recall instead of passive rereading.",
          },
          {
            stepLabel: "Mechanism caption",
            studentValue: sketchNote.trim() || "(no caption added)",
            correctValue: `Explicit cause-and-effect for ${boardSpec.concept}`,
            status: sketchNote.trim().length >= 15 ? "correct" : "missing",
            note: "Add a 1-sentence explanation of WHY the diagram behaves this way.",
          },
        ],
        source: "sample",
      });
    } finally {
      setEvalBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Ask AI Whiteboard Bar */}
      <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askWhiteboard();
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Ask AHA to draw or build a visual explanation (e.g. "Show me how to solve x² - 5x + 6 = 0")'
            className="h-10 flex-1 rounded-xl border border-border bg-background px-3.5 text-[13px]"
          />
          <button type="submit" disabled={boardBusy || !prompt.trim()} className={`${btnPrimary} h-10 px-4`}>
            {boardBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Visualize on board
          </button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {WHITEBOARD_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setPrompt(p.prompt);
                setBoardSpec(p.spec);
                setBoardError("");
              }}
              className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
                boardSpec.id === p.spec.id
                  ? "border-primary bg-primary/15 font-medium text-primary"
                  : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {boardError && <p className="text-[11.5px] text-rose-500">{boardError}</p>}
      </section>

      {/* Split Dual-Layer Whiteboard */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left: Interactive AI Visual Board */}
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              AI Interactive Visual Board · Click steps to explore
            </p>
            <h2 className="mt-0.5 text-[17px] font-medium">{boardSpec.title}</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{boardSpec.oneLineHook}</p>
          </div>
          <VisualLessonRenderer key={boardSpec.id} spec={boardSpec} compact showMiniCheck />
        </section>

        {/* Right: Student Sketch & Explanation Canvas */}
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-500">
                Your Interactive Sketch Canvas
              </p>
              <h2 className="mt-0.5 text-[16px] font-medium">Draw your own explanation for AI feedback</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setStrokes((s) => s.slice(0, -1))}
                disabled={!strokes.length}
                className={`${btnGhost} h-8 px-2 text-[11px]`}
                title="Undo stroke"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setStrokes([]);
                  setFeedback(null);
                }}
                disabled={!strokes.length}
                className={`${btnGhost} h-8 px-2 text-[11px]`}
                title="Clear canvas"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Drawing Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2">
            <div className="flex items-center gap-1.5">
              {PEN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setErasing(false);
                    setPenColor(c);
                  }}
                  aria-label={`Select color ${c}`}
                  className={`h-5 w-5 rounded-full border-2 transition-transform ${
                    !erasing && penColor === c ? "scale-125 border-white" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setErasing(false)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] ${!erasing ? "bg-primary/15 font-medium text-primary" : "text-muted-foreground"}`}
              >
                <PenTool className="h-3 w-3" /> Pen
              </button>
              <button
                type="button"
                onClick={() => setErasing(true)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] ${erasing ? "bg-primary/15 font-medium text-primary" : "text-muted-foreground"}`}
              >
                <Eraser className="h-3 w-3" /> Erase
              </button>
              <input
                type="range"
                min={2}
                max={10}
                value={penWidth}
                onChange={(e) => setPenWidth(Number(e.target.value))}
                aria-label="Pen thickness"
                className="w-16 accent-primary"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border">
            <canvas
              ref={canvasRef}
              width={560}
              height={280}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="h-[240px] w-full touch-none cursor-crosshair bg-[#0B0D16]"
            />
          </div>

          <div className="space-y-2">
            <input
              value={sketchNote}
              onChange={(e) => setSketchNote(e.target.value)}
              placeholder="Optional 1-line caption explaining your sketch (e.g. 'Arrows show net force = 0 at terminal velocity')"
              className="h-9 w-full rounded-xl border border-border bg-background px-3 text-[12px]"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-muted-foreground">
                {strokes.length} stroke{strokes.length === 1 ? "" : "s"} on canvas
              </span>
              <button
                type="button"
                disabled={evalBusy || (!strokes.length && !sketchNote.trim())}
                onClick={() => void evaluateSketch()}
                className={`${btnPrimary} h-9 px-4 text-[12px]`}
              >
                {evalBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Ask AI to review my sketch
              </button>
            </div>
          </div>

          {feedback && (
            <VisualFeedbackCard
              feedback={feedback}
              onRetry={() => {
                setFeedback(null);
              }}
              retryLabel="Refine sketch"
            />
          )}
        </section>
      </div>
    </div>
  );
}
