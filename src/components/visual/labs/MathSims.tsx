import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { btnGhost, btnPrimary } from "@/lib/ui";

/* ============================================================================
 * 1. INTERACTIVE QUADRATIC & DISCRIMINANT EXPLORER
 * ========================================================================== */
export function QuadraticExplorerSim({ compact = false }: { compact?: boolean }) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(-4);
  const [c, setC] = useState(3);
  const [showParent, setShowParent] = useState(true);

  const safeA = Math.abs(a) < 0.05 ? 0.25 : a;
  const h = -b / (2 * safeA);
  const k = safeA * h * h + b * h + c;
  const disc = b * b - 4 * safeA * c;
  const roots =
    disc > 0.001
      ? [(-b - Math.sqrt(disc)) / (2 * safeA), (-b + Math.sqrt(disc)) / (2 * safeA)].sort((x, y) => x - y)
      : Math.abs(disc) <= 0.001
        ? [h]
        : [];

  const toSx = (x: number) => 270 + x * 28;
  const toSy = (y: number) => 115 - y * 14;

  const curvePts: string[] = [];
  const parentPts: string[] = [];
  for (let x = -8.5; x <= 8.5; x += 0.2) {
    const y = safeA * x * x + b * x + c;
    if (y >= -10 && y <= 10) curvePts.push(`${toSx(x).toFixed(1)},${toSy(y).toFixed(1)}`);
    const py = x * x;
    if (py >= -10 && py <= 10) parentPts.push(`${toSx(x).toFixed(1)},${toSy(py).toFixed(1)}`);
  }

  const fmtTerm = (coef: number, sym: string, first = false) => {
    if (coef === 0) return "";
    const sign = coef < 0 ? (first ? "−" : " − ") : first ? "" : " + ";
    const mag = Math.abs(coef) === 1 && sym ? "" : `${Math.abs(coef)}`;
    return `${sign}${mag}${sym}`;
  };
  const eq = `y = ${fmtTerm(safeA, "x²", true)}${fmtTerm(b, "x")}${c !== 0 ? fmtTerm(c, "") : ""}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl border border-primary/35 bg-primary/10 px-3 py-1 font-mono text-[12.5px] font-semibold text-primary">
            {eq}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
              disc > 0
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-500"
                : disc === 0
                  ? "border-cyan-500/35 bg-cyan-500/10 text-cyan-400"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-400"
            }`}
          >
            Δ = {disc.toFixed(1)} · {roots.length === 2 ? "2 real roots" : roots.length === 1 ? "1 tangent root" : "0 real roots"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowParent((s) => !s)}
          className={`${btnGhost} h-7 px-2.5 text-[11px]`}
        >
          {showParent ? "Hide y = x²" : "Compare y = x²"}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
        <svg viewBox="0 0 540 230" className={`w-full ${compact ? "h-[185px]" : "h-[225px]"}`} role="img" aria-label="Interactive quadratic parabola graph">
          {/* Grid */}
          {[-6, -4, -2, 2, 4, 6].map((gx) => (
            <line key={`x${gx}`} x1={toSx(gx)} y1="10" x2={toSx(gx)} y2="220" stroke="rgba(255,255,255,0.06)" />
          ))}
          {[-6, -4, -2, 2, 4, 6].map((gy) => (
            <line key={`y${gy}`} x1="20" y1={toSy(gy)} x2="520" y2={toSy(gy)} stroke="rgba(255,255,255,0.06)" />
          ))}
          {/* Axes */}
          <line x1="20" y1={toSy(0)} x2="520" y2={toSy(0)} stroke="#64748B" strokeWidth="1.5" />
          <line x1={toSx(0)} y1="10" x2={toSx(0)} y2="220" stroke="#64748B" strokeWidth="1.5" />

          {/* Axis of symmetry */}
          {h > -8 && h < 8 && (
            <line x1={toSx(h)} y1="14" x2={toSx(h)} y2="216" stroke="#38BDF8" strokeDasharray="4 4" strokeOpacity="0.6" />
          )}

          {/* Parent curve ghost */}
          {showParent && parentPts.length > 1 && (
            <polyline points={parentPts.join(" ")} fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.45" />
          )}

          {/* Active Parabola */}
          {curvePts.length > 1 && (
            <polyline points={curvePts.join(" ")} fill="none" stroke="#8B5CF6" strokeWidth="3" strokeLinecap="round" />
          )}

          {/* Vertex dot */}
          {h >= -8 && h <= 8 && k >= -7.5 && k <= 7.5 && (
            <g>
              <circle cx={toSx(h)} cy={toSy(k)} r="5.5" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="1.5" />
              <text x={toSx(h) + 8} y={toSy(k) - 6} fill="#7DD3FC" fontSize="10" fontFamily="monospace">
                V({h.toFixed(1)}, {k.toFixed(1)})
              </text>
            </g>
          )}

          {/* Real roots */}
          {roots.map((r, i) =>
            r >= -8 && r <= 8 ? (
              <g key={i}>
                <circle cx={toSx(r)} cy={toSy(0)} r="5.5" fill="#10B981" stroke="#F8FAFC" strokeWidth="1.5" />
                <text x={toSx(r)} y={toSy(0) + 16} textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="monospace">
                  {r.toFixed(2)}
                </text>
              </g>
            ) : null,
          )}
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">a (stretch/flip)</span>
            <span className="text-primary">{safeA.toFixed(2)}</span>
          </div>
          <input type="range" min={-2.5} max={2.5} step={0.25} value={safeA} onChange={(e) => setA(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">b (slope shift)</span>
            <span className="text-cyan-400">{b.toFixed(1)}</span>
          </div>
          <input type="range" min={-6} max={6} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">c (y-intercept)</span>
            <span className="text-emerald-400">{c.toFixed(1)}</span>
          </div>
          <input type="range" min={-6} max={6} step={0.5} value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. UNIT CIRCLE & LIVE SINE WAVE EXPLORER
 * ========================================================================== */
export function TrigUnitCircleSim() {
  const [deg, setDeg] = useState(45);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setDeg((d) => (d + dt * 65) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const rad = (deg * Math.PI) / 180;
  const cosV = Math.cos(rad);
  const sinV = Math.sin(rad);
  const cx = 115;
  const cy = 105;
  const R = 74;
  const px = cx + cosV * R;
  const py = cy - sinV * R;

  const wavePts: string[] = [];
  for (let a = 0; a <= 360; a += 6) {
    const wx = 235 + (a / 360) * 280;
    const wy = cy - Math.sin((a * Math.PI) / 180) * R;
    wavePts.push(`${wx.toFixed(1)},${wy.toFixed(1)}`);
  }
  const activeWx = 235 + (deg / 360) * 280;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[0, 30, 45, 60, 90, 150, 180, 270].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setPlaying(false);
                setDeg(preset);
              }}
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${
                Math.round(deg) === preset ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {preset}°
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPlaying((p) => !p)} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? "Pause" : "Sweep θ"}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
        <svg viewBox="0 0 540 215" className="h-[205px] w-full" role="img" aria-label="Unit circle and live sine wave">
          {/* Unit Circle */}
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1={cx - R - 14} y1={cy} x2={cx + R + 14} y2={cy} stroke="#475569" />
          <line x1={cx} y1={cy - R - 14} x2={cx} y2={cy + R + 14} stroke="#475569" />

          {/* cos (x) and sin (y) legs */}
          <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#38BDF8" strokeWidth="3" />
          <line x1={px} y1={cy} x2={px} y2={py} stroke="#10B981" strokeWidth="3" />
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="#A78BFA" strokeWidth="2.2" />
          <circle cx={px} cy={py} r="5.5" fill="#F8FAFC" stroke="#8B5CF6" strokeWidth="2" />

          {/* Projection connector to sine wave */}
          <line x1={px} y1={py} x2={activeWx} y2={py} stroke="#10B981" strokeDasharray="4 4" strokeOpacity="0.6" />

          {/* Sine Wave */}
          <line x1="235" y1={cy} x2="520" y2={cy} stroke="#475569" />
          <polyline points={wavePts.join(" ")} fill="none" stroke="#10B981" strokeWidth="2.5" />
          <circle cx={activeWx} cy={py} r="5.5" fill="#10B981" stroke="#F8FAFC" strokeWidth="1.5" />

          <text x="270" y="202" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontFamily="monospace">
            θ = {Math.round(deg)}° · cos θ = {cosV.toFixed(3)} · sin θ = {sinV.toFixed(3)} · cos²θ + sin²θ = {(cosV * cosV + sinV * sinV).toFixed(3)}
          </text>
        </svg>
      </div>

      <label className="block rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
        <div className="flex justify-between font-mono text-[10px]">
          <span className="text-muted-foreground">Angle θ</span>
          <span className="text-primary">{Math.round(deg)}° ({((deg * Math.PI) / 180).toFixed(2)} rad)</span>
        </div>
        <input
          type="range"
          min={0}
          max={360}
          step={1}
          value={Math.round(deg)}
          onChange={(e) => {
            setPlaying(false);
            setDeg(Number(e.target.value));
          }}
          className="mt-2 w-full accent-primary"
        />
      </label>
    </div>
  );
}

/* ============================================================================
 * 3. MONTE CARLO PROBABILITY & VISUAL FRACTIONS
 * ========================================================================== */
const THEORY_2D6 = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((n) => n / 36);

export function ProbabilityFractionsSim() {
  const [tab, setTab] = useState<"prob" | "frac">("prob");
  const [counts, setCounts] = useState<number[]>(() => new Array(11).fill(0));
  const [num, setNum] = useState(2);
  const [den, setDen] = useState(3);
  const [scale, setScale] = useState(2);

  const total = counts.reduce((a, b) => a + b, 0);

  function roll(n: number) {
    setCounts((prev) => {
      const next = [...prev];
      for (let i = 0; i < n; i++) {
        const s = Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
        next[s] += 1;
      }
      return next;
    });
  }

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
        <button
          type="button"
          onClick={() => setTab("prob")}
          className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "prob" ? "bg-primary text-white" : "text-muted-foreground"}`}
        >
          Two-Dice Probability Lab
        </button>
        <button
          type="button"
          onClick={() => setTab("frac")}
          className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "frac" ? "bg-primary text-white" : "text-muted-foreground"}`}
        >
          Visual Fractions
        </button>
      </div>

      {tab === "prob" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => roll(1)} className={`${btnPrimary} h-8 px-3 text-[11.5px]`}>Roll ×1</button>
            <button type="button" onClick={() => roll(20)} className={`${btnGhost} h-8 px-3 text-[11.5px]`}>+20 Rolls</button>
            <button type="button" onClick={() => roll(100)} className={`${btnGhost} h-8 px-3 text-[11.5px]`}>+100 Rolls</button>
            <button type="button" onClick={() => setCounts(new Array(11).fill(0))} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <span className="ml-auto font-mono text-[11px] text-muted-foreground">Trials: {total}</span>
          </div>

          <div className="rounded-2xl border border-border bg-[#0C0E18] p-4">
            <div className="grid h-[155px] grid-cols-11 items-end gap-1.5">
              {counts.map((c, idx) => {
                const emp = total > 0 ? c / total : 0;
                const theory = THEORY_2D6[idx];
                const barH = Math.min(100, (emp / 0.24) * 100);
                const theoryY = Math.min(100, (theory / 0.24) * 100);
                return (
                  <div key={idx} className="relative flex h-full flex-col items-center justify-end">
                    <div
                      className="w-full rounded-t-md bg-primary/75 transition-all duration-200"
                      style={{ height: `${barH}%` }}
                      title={`Sum ${idx + 2}: ${c} (${(emp * 100).toFixed(1)}%) vs theory ${(theory * 100).toFixed(1)}%`}
                    />
                    <div
                      className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-amber-400"
                      style={{ bottom: `${theoryY}%` }}
                    />
                    <span className="mt-1 font-mono text-[10px] text-slate-300">{idx + 2}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-center font-mono text-[10px] text-slate-400">
              Purple bars = observed frequency · Gold dashed marks = exact theoretical probability
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 rounded-2xl border border-border bg-[#0C0E18] p-4 sm:grid-cols-2">
            <div>
              <p className="font-mono text-[10px] text-slate-400">Base Fraction: {Math.min(num, den)} / {den} ({Math.round((Math.min(num, den) / den) * 100)}%)</p>
              <div className="mt-2 flex h-12 overflow-hidden rounded-xl border border-slate-700">
                {Array.from({ length: den }).map((_, i) => (
                  <div key={i} className={`flex-1 border-r border-slate-800 last:border-r-0 ${i < Math.min(num, den) ? "bg-primary/80" : "bg-slate-900"}`} />
                ))}
              </div>
            </div>
            <div>
              <p className="font-mono text-[10px] text-emerald-400">
                Equivalent (×{scale}): {Math.min(num, den) * scale} / {den * scale} (Identical shaded area!)
              </p>
              <div className="mt-2 flex h-12 overflow-hidden rounded-xl border border-slate-700">
                {Array.from({ length: den * scale }).map((_, i) => (
                  <div key={i} className={`flex-1 border-r border-slate-800 last:border-r-0 ${i < Math.min(num, den) * scale ? "bg-emerald-500/80" : "bg-slate-900"}`} />
                ))}
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]"><span>Numerator</span><span>{Math.min(num, den)}</span></div>
              <input type="range" min={1} max={den} value={Math.min(num, den)} onChange={(e) => setNum(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]"><span>Denominator</span><span>{den}</span></div>
              <input type="range" min={2} max={8} value={den} onChange={(e) => setDen(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]"><span>Equivalent Factor</span><span>×{scale}</span></div>
              <input type="range" min={1} max={4} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
