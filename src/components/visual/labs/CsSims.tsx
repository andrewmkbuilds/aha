import { Pause, Play, Shuffle, StepForward } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { btnGhost, btnPrimary } from "@/lib/ui";

/* ============================================================================
 * 1. LIVE SORTING ALGORITHM VISUALIZER (BUBBLE, INSERTION, SELECTION, QUICK)
 * ========================================================================== */
type AlgoKey = "bubble" | "insertion" | "selection" | "quick";

interface SortFrame {
  arr: number[];
  active: number[];
  sorted: number[];
  comparisons: number;
  swaps: number;
  note: string;
}

function buildSortFrames(input: number[], algo: AlgoKey): SortFrame[] {
  const a = [...input];
  const frames: SortFrame[] = [{ arr: [...a], active: [], sorted: [], comparisons: 0, swaps: 0, note: "Initial unsorted array." }];
  let comparisons = 0;
  let swaps = 0;
  const sortedSet = new Set<number>();

  const push = (active: number[], note: string) => {
    frames.push({ arr: [...a], active, sorted: [...sortedSet], comparisons, swaps, note });
  };

  if (algo === "bubble") {
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        comparisons++;
        push([j, j + 1], `Compare index ${j} (${a[j]}) and ${j + 1} (${a[j + 1]}).`);
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swaps++;
          push([j, j + 1], `Swap ${a[j + 1]} and ${a[j]} so larger bubbles right.`);
        }
      }
      sortedSet.add(a.length - i - 1);
    }
  } else if (algo === "selection") {
    for (let i = 0; i < a.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < a.length; j++) {
        comparisons++;
        push([minIdx, j], `Scan for minimum: comparing ${a[j]} against min ${a[minIdx]}.`);
        if (a[j] < a[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        swaps++;
        push([i, minIdx], `Place minimum ${a[i]} into slot ${i}.`);
      }
      sortedSet.add(i);
    }
  } else if (algo === "insertion") {
    sortedSet.add(0);
    for (let i = 1; i < a.length; i++) {
      let j = i;
      while (j > 0) {
        comparisons++;
        push([j - 1, j], `Compare ${a[j]} with sorted neighbor ${a[j - 1]}.`);
        if (a[j - 1] > a[j]) {
          [a[j - 1], a[j]] = [a[j], a[j - 1]];
          swaps++;
          push([j - 1, j], `Shift ${a[j - 1]} left into sorted prefix.`);
          j--;
        } else {
          break;
        }
      }
      sortedSet.add(i);
    }
  } else {
    const qs = (lo: number, hi: number) => {
      if (lo > hi) return;
      if (lo === hi) {
        sortedSet.add(lo);
        return;
      }
      const pivot = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        comparisons++;
        push([j, hi], `Compare ${a[j]} against pivot ${pivot}.`);
        if (a[j] < pivot) {
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            swaps++;
            push([i, j], `Move ${a[i]} left of pivot partition.`);
          }
          i++;
        }
      }
      if (i !== hi) {
        [a[i], a[hi]] = [a[hi], a[i]];
        swaps++;
      }
      sortedSet.add(i);
      push([i], `Pivot ${a[i]} locked at final index ${i}.`);
      qs(lo, i - 1);
      qs(i + 1, hi);
    };
    qs(0, a.length - 1);
  }

  frames.push({
    arr: [...a],
    active: [],
    sorted: a.map((_, idx) => idx),
    comparisons,
    swaps,
    note: `Sorted! ${comparisons} comparisons, ${swaps} swaps.`,
  });
  return frames;
}

const DEFAULT_DATA = [58, 22, 84, 37, 91, 14, 66, 45, 73, 29, 50, 19];

const ALGO_COMPLEXITY: Record<AlgoKey, string> = {
  bubble: "O(n²) avg · O(1) space",
  insertion: "O(n²) worst · O(n) nearly sorted",
  selection: "O(n²) always · minimal swaps",
  quick: "O(n log n) avg · divide & conquer",
};

export function SortingAlgorithmsSim({ compact = false }: { compact?: boolean }) {
  const [algo, setAlgo] = useState<AlgoKey>("quick");
  const [seedArr, setSeedArr] = useState<number[]>(DEFAULT_DATA);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(140);

  const frames = useMemo(() => buildSortFrames(seedArr, algo), [seedArr, algo]);
  const current = frames[Math.min(stepIdx, frames.length - 1)];

  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStepIdx((s) => Math.min(frames.length - 1, s + 1)), speedMs);
    return () => window.clearTimeout(id);
  }, [playing, stepIdx, frames.length, speedMs]);

  function shuffle() {
    setPlaying(false);
    setStepIdx(0);
    setSeedArr(Array.from({ length: 12 }, () => 12 + Math.floor(Math.random() * 84)));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(["bubble", "insertion", "selection", "quick"] as AlgoKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setPlaying(false);
                setAlgo(k);
                setStepIdx(0);
              }}
              className={`rounded-full border px-3 py-1 text-[11px] capitalize transition-colors ${
                algo === k ? "border-primary bg-primary/15 font-medium text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {k} sort
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (stepIdx >= frames.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className={`${btnPrimary} h-8 px-3 text-[11.5px]`}
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Run"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.min(frames.length - 1, s + 1));
            }}
            className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}
          >
            <StepForward className="h-3.5 w-3.5" /> Step
          </button>
          <button type="button" onClick={shuffle} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
            <Shuffle className="h-3.5 w-3.5" /> Shuffle
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-[#0C0E18] p-4">
        <div className={`grid grid-cols-12 items-end gap-1.5 ${compact ? "h-[145px]" : "h-[175px]"}`}>
          {current.arr.map((val, idx) => {
            const isActive = current.active.includes(idx);
            const isSorted = current.sorted.includes(idx);
            return (
              <div key={idx} className="flex h-full flex-col items-center justify-end">
                <span className="mb-1 font-mono text-[9.5px] text-slate-300">{val}</span>
                <div
                  className={`w-full rounded-t-lg transition-all duration-150 ${
                    isActive ? "bg-amber-400" : isSorted ? "bg-emerald-500" : "bg-primary/80"
                  }`}
                  style={{ height: `${Math.max(12, val)}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 font-mono text-[10.5px] text-slate-300">
          <span>{current.note}</span>
          <span className="text-primary">
            Step {stepIdx}/{frames.length - 1} · {current.comparisons} cmp · {current.swaps} swaps
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <span className="rounded-full border border-border bg-secondary/40 px-3 py-1 font-mono text-[10px] text-muted-foreground">
          Complexity: {ALGO_COMPLEXITY[algo]}
        </span>
        <label className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          Speed
          <input
            type="range"
            min={30}
            max={400}
            step={10}
            value={430 - speedMs}
            onChange={(e) => setSpeedMs(430 - Number(e.target.value))}
            className="w-24 accent-primary"
          />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. INTERACTIVE LOGIC GATES & 8-BIT BINARY BUILDER
 * ========================================================================== */
type GateType = "AND" | "OR" | "XOR" | "NAND" | "NOT";

function evalGate(gate: GateType, a: number, b: number): number {
  if (gate === "AND") return a & b;
  if (gate === "OR") return a | b;
  if (gate === "XOR") return a ^ b;
  if (gate === "NAND") return (a & b) === 1 ? 0 : 1;
  return a === 1 ? 0 : 1;
}

export function LogicGatesSim() {
  const [tab, setTab] = useState<"gates" | "binary">("gates");
  const [gate, setGate] = useState<GateType>("XOR");
  const [inA, setInA] = useState(1);
  const [inB, setInB] = useState(0);
  const [bits, setBits] = useState<number[]>([0, 0, 1, 0, 1, 0, 1, 0]); // 42

  const out = evalGate(gate, inA, inB);
  const decimal = bits.reduce((acc, bit, idx) => acc + bit * (1 << (7 - idx)), 0);
  const truthRows =
    gate === "NOT"
      ? [
          [0, 0],
          [1, 0],
        ]
      : [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ];

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
        <button type="button" onClick={() => setTab("gates")} className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "gates" ? "bg-primary text-white" : "text-muted-foreground"}`}>
          Boolean Logic Gates
        </button>
        <button type="button" onClick={() => setTab("binary")} className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "binary" ? "bg-primary text-white" : "text-muted-foreground"}`}>
          8-Bit Binary Explorer
        </button>
      </div>

      {tab === "gates" ? (
        <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
          <div className="space-y-3 rounded-2xl border border-border bg-[#0C0E18] p-4">
            <div className="flex flex-wrap gap-1.5">
              {(["AND", "OR", "XOR", "NAND", "NOT"] as GateType[]).map((g) => (
                <button key={g} type="button" onClick={() => setGate(g)} className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${gate === g ? "border-primary bg-primary/20 text-primary" : "border-slate-700 text-slate-400"}`}>
                  {g}
                </button>
              ))}
            </div>
            <svg viewBox="0 0 360 140" className="h-[135px] w-full" role="img" aria-label="Interactive logic gate circuit">
              {/* Input A */}
              <line x1="76" y1="45" x2="145" y2="45" stroke={inA ? "#10B981" : "#475569"} strokeWidth="4" />
              <g className="cursor-pointer" onClick={() => setInA((v) => (v ? 0 : 1))}>
                <rect x="20" y="28" width="56" height="34" rx="10" fill={inA ? "rgba(16,185,129,0.22)" : "#1E293B"} stroke={inA ? "#10B981" : "#64748B"} strokeWidth="2" />
                <text x="48" y="50" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="700" fontFamily="monospace">A = {inA}</text>
              </g>

              {/* Input B */}
              {gate !== "NOT" && (
                <>
                  <line x1="76" y1="95" x2="145" y2="95" stroke={inB ? "#10B981" : "#475569"} strokeWidth="4" />
                  <g className="cursor-pointer" onClick={() => setInB((v) => (v ? 0 : 1))}>
                    <rect x="20" y="78" width="56" height="34" rx="10" fill={inB ? "rgba(16,185,129,0.22)" : "#1E293B"} stroke={inB ? "#10B981" : "#64748B"} strokeWidth="2" />
                    <text x="48" y="100" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="700" fontFamily="monospace">B = {inB}</text>
                  </g>
                </>
              )}

              {/* Gate Box */}
              <rect x="145" y="34" width="84" height="72" rx="16" fill="rgba(139,92,246,0.25)" stroke="#8B5CF6" strokeWidth="2.5" />
              <text x="187" y="75" textAnchor="middle" fill="#F8FAFC" fontSize="15" fontWeight="700" fontFamily="monospace">{gate}</text>

              {/* Output */}
              <line x1="229" y1="70" x2="284" y2="70" stroke={out ? "#FACC15" : "#475569"} strokeWidth="4" />
              <circle cx="310" cy="70" r="24" fill={out ? "rgba(250,204,21,0.25)" : "#1E293B"} stroke={out ? "#FACC15" : "#64748B"} strokeWidth="2.5" />
              <text x="310" y="75" textAnchor="middle" fill="#F8FAFC" fontSize="15" fontWeight="700" fontFamily="monospace">{out}</text>
            </svg>
            <p className="text-center font-mono text-[10px] text-slate-400">Click inputs A or B to flip 0 ↔ 1 live</p>
          </div>

          <div className="rounded-2xl border border-border bg-background/70 p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Live Truth Table ({gate})</p>
            <table className="mt-2 w-full text-center font-mono text-[12px]">
              <thead>
                <tr className="border-b border-border text-[10px] text-muted-foreground">
                  <th className="py-1.5">A</th>
                  {gate !== "NOT" && <th className="py-1.5">B</th>}
                  <th className="py-1.5">OUT</th>
                </tr>
              </thead>
              <tbody>
                {truthRows.map(([a, b], i) => {
                  const active = a === inA && (gate === "NOT" || b === inB);
                  return (
                    <tr key={i} className={active ? "bg-primary/15 font-bold text-primary" : "text-muted-foreground"}>
                      <td className="py-1.5">{a}</td>
                      {gate !== "NOT" && <td className="py-1.5">{b}</td>}
                      <td className="py-1.5">{evalGate(gate, a, b)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-[#0C0E18] p-4 space-y-4">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {bits.map((bit, idx) => {
              const weight = 1 << (7 - idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setBits((prev) => prev.map((b, i) => (i === idx ? (b ? 0 : 1) : b)))}
                  className={`flex flex-col items-center rounded-xl border py-2.5 font-mono transition-colors ${
                    bit ? "border-emerald-500 bg-emerald-500/20 text-emerald-300" : "border-slate-700 bg-slate-900 text-slate-500"
                  }`}
                >
                  <span className="text-[9.5px] opacity-75">2^{7 - idx} ({weight})</span>
                  <span className="mt-1 text-[18px] font-bold">{bit}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 font-mono">
            <span className="text-[12px] text-slate-300">
              Binary: <strong className="text-emerald-400">{bits.join("")}</strong>
            </span>
            <span className="text-[12px] text-slate-300">
              Hex: <strong className="text-sky-400">0x{decimal.toString(16).toUpperCase().padStart(2, "0")}</strong>
            </span>
            <span className="text-[15px] font-bold text-primary">Decimal = {decimal}</span>
          </div>
        </div>
      )}
    </div>
  );
}
