import { Pause, Play, RefreshCw, RotateCcw, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { btnGhost, btnPrimary } from "@/lib/ui";

/* ============================================================================
 * 1. NEWTON'S LAWS, FRICTION & PLANETARY GRAVITY SIMULATOR
 * ========================================================================== */
const PLANETS = [
  { name: "Earth", g: 9.81, color: "#38BDF8" },
  { name: "Moon", g: 1.62, color: "#94A3B8" },
  { name: "Mars", g: 3.72, color: "#F97316" },
  { name: "Jupiter", g: 24.79, color: "#F59E0B" },
] as const;

export function NewtonsLawsSim({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<"forces" | "gravity">("forces");
  const [appliedF, setAppliedF] = useState(24);
  const [mass, setMass] = useState(4);
  const [mu, setMu] = useState(0.2);
  const [running, setRunning] = useState(true);
  const [simState, setSimState] = useState({ x: 60, v: 0 });
  const simRef = useRef({ x: 60, v: 0 });

  // Gravity drop state
  const [planetIdx, setPlanetIdx] = useState(0);
  const [dropRunning, setDropRunning] = useState(false);
  const [dropTime, setDropTime] = useState(0);
  const dropRef = useRef(0);

  const g = 9.81;
  const normalN = mass * g;
  const maxFriction = mu * normalN;

  // Compute exact instantaneous friction & acceleration for display
  const displayVel = simState.v;
  const frictionF =
    Math.abs(displayVel) > 0.05
      ? -Math.sign(displayVel) * maxFriction
      : Math.abs(appliedF) <= maxFriction
        ? -appliedF
        : -Math.sign(appliedF) * maxFriction;
  const netF = appliedF + frictionF;
  const accel = netF / mass;

  useEffect(() => {
    if (mode !== "forces" || !running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      let { x, v } = simRef.current;
      const maxF = mu * mass * g;
      let fFric = 0;
      if (Math.abs(v) > 0.04) {
        fFric = -Math.sign(v) * maxF;
      } else if (Math.abs(appliedF) <= maxF) {
        fFric = -appliedF;
        v = 0;
      } else {
        fFric = -Math.sign(appliedF) * maxF;
      }
      const a = (appliedF + fFric) / mass;
      const nextV = v + a * dt;
      // Stop smoothly if friction crosses zero velocity
      v = appliedF === 0 && Math.sign(v) !== Math.sign(nextV) && Math.abs(v) > 0 ? 0 : Math.max(-22, Math.min(22, nextV));
      x += v * dt * 18;
      if (x > 460) x = 40;
      if (x < 30) x = 450;
      simRef.current = { x, v };
      setSimState({ x, v });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, running, appliedF, mass, mu]);

  useEffect(() => {
    if (mode !== "gravity" || !dropRunning) return;
    let raf = 0;
    let last = performance.now();
    const planetG = PLANETS[planetIdx].g;
    const dropHeightMeters = 45;
    const maxT = Math.sqrt((2 * dropHeightMeters) / planetG);
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      dropRef.current = Math.min(maxT, dropRef.current + dt);
      setDropTime(dropRef.current);
      if (dropRef.current >= maxT) {
        setDropRunning(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, dropRunning, planetIdx]);

  const planet = PLANETS[planetIdx];
  const dropDist = Math.min(45, 0.5 * planet.g * dropTime * dropTime);
  const dropY = 34 + (dropDist / 45) * 145;
  const dropVel = planet.g * dropTime;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
          <button
            type="button"
            onClick={() => setMode("forces")}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium transition-colors ${
              mode === "forces" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            F = ma &amp; Friction
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("gravity");
              dropRef.current = 0;
              setDropTime(0);
              setDropRunning(false);
            }}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium transition-colors ${
              mode === "gravity" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Gravity Free-Fall
          </button>
        </div>

        {mode === "forces" ? (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setRunning((r) => !r)} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? "Pause" : "Run"}
            </button>
            <button
              type="button"
              onClick={() => {
                simRef.current = { x: 60, v: 0 };
                setSimState({ x: 60, v: 0 });
              }}
              className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              dropRef.current = 0;
              setDropTime(0);
              setDropRunning(true);
            }}
            className={`${btnPrimary} h-8 px-3 text-[11.5px]`}
          >
            <Play className="h-3.5 w-3.5" /> Drop both masses (45 m vacuum)
          </button>
        )}
      </div>

      {mode === "forces" ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 540 190" className={`w-full ${compact ? "h-[165px]" : "h-[195px]"}`} role="img" aria-label="Newton's laws interactive force and friction simulator">
              <defs>
                <pattern id="trackGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="540" height="190" fill="url(#trackGrid)" />

              {/* Surface */}
              <rect x="0" y="142" width="540" height="48" fill={mu === 0 ? "rgba(56,189,248,0.12)" : "rgba(148,163,184,0.1)"} />
              <line x1="0" y1="142" x2="540" y2="142" stroke={mu === 0 ? "#38BDF8" : "#64748B"} strokeWidth="2" />
              <text x="14" y="168" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                {mu === 0 ? "FRICTIONLESS ICE (μ = 0.00)" : `ROUGH SURFACE (μ = ${mu.toFixed(2)})`}
              </text>

              {/* Crate */}
              <g transform={`translate(${simState.x}, 86)`}>
                <rect x="0" y="0" width="64" height="56" rx="10" fill="rgba(139,92,246,0.22)" stroke="#8B5CF6" strokeWidth="2" />
                <text x="32" y="32" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="600" fontFamily="monospace">
                  {mass} kg
                </text>

                {/* Applied Force Vector */}
                {Math.abs(appliedF) > 0.5 && (
                  <g>
                    <line
                      x1={appliedF > 0 ? 64 : 0}
                      y1="28"
                      x2={appliedF > 0 ? 64 + Math.min(115, appliedF * 1.9) : Math.max(-115, appliedF * 1.9)}
                      y2="28"
                      stroke="#10B981"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <text
                      x={appliedF > 0 ? 70 + Math.min(100, appliedF * 1.6) : -65}
                      y="20"
                      fill="#34D399"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      F_app {appliedF > 0 ? `+${appliedF}` : appliedF}N
                    </text>
                  </g>
                )}

                {/* Friction Vector */}
                {Math.abs(frictionF) > 0.5 && (
                  <g>
                    <line
                      x1={frictionF < 0 ? 0 : 64}
                      y1="44"
                      x2={frictionF < 0 ? Math.max(-95, frictionF * 1.9) : 64 + Math.min(95, frictionF * 1.9)}
                      y2="44"
                      stroke="#F43F5E"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <text x={frictionF < 0 ? -52 : 70} y="54" fill="#FB7185" fontSize="9.5" fontFamily="monospace">
                      f {frictionF.toFixed(1)}N
                    </text>
                  </g>
                )}
              </g>

              {/* Live telemetry pill */}
              <g transform="translate(14, 14)">
                <rect width="512" height="28" rx="8" fill="rgba(15,23,42,0.85)" stroke="rgba(255,255,255,0.1)" />
                <text x="12" y="18" fill="#E2E8F0" fontSize="10.5" fontFamily="monospace">
                  F_net = {netF.toFixed(1)} N  ·  a = F/m = {accel.toFixed(2)} m/s²  ·  v = {simState.v.toFixed(2)} m/s
                </text>
              </g>
            </svg>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Applied Force (F)</span>
                <span className="text-emerald-500">{appliedF} N</span>
              </div>
              <input
                type="range"
                min={-40}
                max={60}
                step={2}
                value={appliedF}
                onChange={(e) => setAppliedF(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Crate Mass (m)</span>
                <span className="text-primary">{mass} kg</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={mass}
                onChange={(e) => setMass(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Friction Coeff (μ)</span>
                <span className="text-rose-400">{mu.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.05}
                value={mu}
                onChange={(e) => setMu(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </label>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PLANETS.map((p, i) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setPlanetIdx(i);
                  dropRef.current = 0;
                  setDropTime(0);
                  setDropRunning(false);
                }}
                className={`rounded-full border px-3 py-1 text-[11.5px] transition-colors ${
                  planetIdx === i ? "border-primary bg-primary/15 font-medium text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {p.name} (g = {p.g} m/s²)
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 540 215" className="h-[205px] w-full" role="img" aria-label="Vacuum gravity free-fall comparison">
              <line x1="60" y1="34" x2="480" y2="34" stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
              <line x1="60" y1="196" x2="480" y2="196" stroke={planet.color} strokeWidth="2.5" />
              <text x="16" y="38" fill="#94A3B8" fontSize="10" fontFamily="monospace">0 m</text>
              <text x="12" y="199" fill="#94A3B8" fontSize="10" fontFamily="monospace">45 m</text>

              {/* Light 1 kg ball */}
              <circle cx="195" cy={dropY} r="13" fill="#38BDF8" fillOpacity="0.3" stroke="#38BDF8" strokeWidth="2" />
              <text x="195" y={dropY + 4} textAnchor="middle" fill="#F8FAFC" fontSize="10" fontFamily="monospace">1kg</text>

              {/* Heavy 10 kg ball */}
              <circle cx="345" cy={dropY} r="21" fill="#8B5CF6" fillOpacity="0.35" stroke="#8B5CF6" strokeWidth="2" />
              <text x="345" y={dropY + 4} textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontFamily="monospace">10kg</text>

              <text x="270" y="20" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontFamily="monospace">
                {planet.name} Vacuum · t = {dropTime.toFixed(2)}s · y = {dropDist.toFixed(1)}m · v = {dropVel.toFixed(1)} m/s
              </text>
              <text x="270" y="211" textAnchor="middle" fill="#94A3B8" fontSize="10">
                Both spheres land simultaneously: F = mg ⇒ a = mg / m = g ({planet.g} m/s²)
              </text>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. ELECTRIC CIRCUITS WORKBENCH (SERIES & PARALLEL)
 * ========================================================================== */
export function ElectricCircuitsSim({ compact = false }: { compact?: boolean }) {
  const [topology, setTopology] = useState<"series" | "parallel">("series");
  const [voltage, setVoltage] = useState(12);
  const [r1, setR1] = useState(6);
  const [r2, setR2] = useState(6);
  const [closed, setClosed] = useState(true);
  const [phase, setPhase] = useState(0);

  const rEq = topology === "series" ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const iTotal = closed ? voltage / rEq : 0;
  const i1 = closed ? (topology === "series" ? iTotal : voltage / r1) : 0;
  const i2 = closed ? (topology === "series" ? iTotal : voltage / r2) : 0;
  const p1 = i1 * i1 * r1;
  const p2 = i2 * i2 * r2;
  const glow1 = Math.min(1, p1 / 36);
  const glow2 = Math.min(1, p2 / 36);

  useEffect(() => {
    if (!closed || iTotal <= 0) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase((p) => (p + dt * Math.min(4.5, 0.7 + iTotal * 0.55)) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [closed, iTotal]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
          <button
            type="button"
            onClick={() => setTopology("series")}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium transition-colors ${
              topology === "series" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Series Loop
          </button>
          <button
            type="button"
            onClick={() => setTopology("parallel")}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium transition-colors ${
              topology === "parallel" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Parallel Branches
          </button>
        </div>

        <button
          type="button"
          onClick={() => setClosed((c) => !c)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors ${
            closed
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : "border-rose-500/40 bg-rose-500/15 text-rose-500"
          }`}
        >
          <Zap className="h-3.5 w-3.5" /> Switch: {closed ? "CLOSED (ON)" : "OPEN (OFF)"}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
        <svg viewBox="0 0 540 210" className={`w-full ${compact ? "h-[175px]" : "h-[205px]"}`} role="img" aria-label="Interactive electric circuit simulator">
          {/* Outer loop wires */}
          <path
            d="M 80 55 L 460 55 L 460 165 L 80 165 Z"
            fill="none"
            stroke={closed ? "#38BDF8" : "#475569"}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {topology === "parallel" && (
            <line x1="270" y1="55" x2="270" y2="165" stroke={closed ? "#38BDF8" : "#475569"} strokeWidth="3" />
          )}

          {/* Animated current flow dashes */}
          {closed && (
            <path
              d="M 80 55 L 460 55 L 460 165 L 80 165 Z"
              fill="none"
              stroke="#FACC15"
              strokeWidth="2.5"
              strokeDasharray="6 18"
              strokeDashoffset={-phase * 24}
              opacity="0.9"
            />
          )}

          {/* Battery on left wire */}
          <g transform="translate(56, 86)">
            <rect width="48" height="48" rx="10" fill="#1E1B4B" stroke="#8B5CF6" strokeWidth="2" />
            <text x="24" y="21" textAnchor="middle" fill="#C4B5FD" fontSize="9.5" fontFamily="monospace">BAT</text>
            <text x="24" y="37" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="700" fontFamily="monospace">{voltage}V</text>
          </g>

          {/* Switch on bottom wire */}
          <g transform="translate(150, 152)" className="cursor-pointer" onClick={() => setClosed((c) => !c)}>
            <rect x="-4" y="0" width="58" height="26" fill="#0C0E18" />
            <circle cx="4" cy="13" r="4" fill="#94A3B8" />
            <circle cx="46" cy="13" r="4" fill="#94A3B8" />
            <line
              x1="4"
              y1="13"
              x2={closed ? "46" : "40"}
              y2={closed ? "13" : "-2"}
              stroke={closed ? "#10B981" : "#F43F5E"}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>

          {/* Bulb 1 */}
          <g transform={topology === "series" ? "translate(215, 55)" : "translate(270, 110)"}>
            <circle cx="0" cy="0" r={18 + glow1 * 18} fill="#FACC15" opacity={glow1 * 0.28} />
            <circle cx="0" cy="0" r="18" fill={closed ? `rgba(250,204,21,${0.18 + glow1 * 0.72})` : "#1E293B"} stroke="#FACC15" strokeWidth="2" />
            <text x="0" y="4" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="700" fontFamily="monospace">R₁ {r1}Ω</text>
            <text x="0" y="32" textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
              {i1.toFixed(2)}A · {p1.toFixed(1)}W
            </text>
          </g>

          {/* Bulb 2 */}
          <g transform={topology === "series" ? "translate(355, 55)" : "translate(460, 110)"}>
            <circle cx="0" cy="0" r={18 + glow2 * 18} fill="#FACC15" opacity={glow2 * 0.28} />
            <circle cx="0" cy="0" r="18" fill={closed ? `rgba(250,204,21,${0.18 + glow2 * 0.72})` : "#1E293B"} stroke="#FACC15" strokeWidth="2" />
            <text x="0" y="4" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="700" fontFamily="monospace">R₂ {r2}Ω</text>
            <text x="0" y="32" textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
              {i2.toFixed(2)}A · {p2.toFixed(1)}W
            </text>
          </g>

          {/* Ammeter readout */}
          <g transform="translate(260, 149)">
            <rect width="155" height="32" rx="8" fill="#0F172A" stroke="#334155" />
            <text x="77" y="14" textAnchor="middle" fill="#38BDF8" fontSize="9.5" fontFamily="monospace">
              R_eq = {rEq.toFixed(2)} Ω
            </text>
            <text x="77" y="26" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="700" fontFamily="monospace">
              I_total = {iTotal.toFixed(2)} A
            </text>
          </g>
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">Voltage (V)</span>
            <span className="text-primary">{voltage} V</span>
          </div>
          <input type="range" min={3} max={24} step={1} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">Bulb R₁</span>
            <span className="text-amber-400">{r1} Ω</span>
          </div>
          <input type="range" min={2} max={20} step={1} value={r1} onChange={(e) => setR1(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">Bulb R₂</span>
            <span className="text-amber-400">{r2} Ω</span>
          </div>
          <input type="range" min={2} max={20} step={1} value={r2} onChange={(e) => setR2(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ANIMATED DC ELECTRIC MOTOR (MAGNETIC FIELDS + COMMUTATOR)
 * ========================================================================== */
const MOTOR_PARTS: Record<string, { title: string; note: string }> = {
  stator: { title: "Stator Magnets (N → S)", note: "Creates a steady uniform magnetic field B crossing horizontally from North to South." },
  armature: { title: "Rotating Armature Coil", note: "Carries current perpendicular to B; opposite arms feel opposite Lorentz forces (F = I L × B) creating torque." },
  commutator: { title: "Split-Ring Commutator", note: "Flips the direction of current inside the coil every 180° so rotation never reverses." },
  brushes: { title: "Carbon Brushes", note: "Fixed sliding contacts feeding DC current from the battery into the spinning split ring." },
};

export function ElectricMotorSim({ compact = false }: { compact?: boolean }) {
  const [angle, setAngle] = useState(25);
  const [playing, setPlaying] = useState(true);
  const [polarity, setPolarity] = useState<1 | -1>(1);
  const [speed, setSpeed] = useState(1.2);
  const [selectedPart, setSelectedPart] = useState<string>("commutator");

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setAngle((a) => (a + polarity * speed * dt * 110 + 360) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, polarity, speed]);

  const rad = (angle * Math.PI) / 180;
  const rx = Math.cos(rad) * 66;
  const ry = Math.sin(rad) * 32;
  const torque = Math.abs(Math.cos(rad));
  const part = MOTOR_PARTS[selectedPart] ?? MOTOR_PARTS.commutator;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(MOTOR_PARTS).map(([k, v]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSelectedPart(k)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                selectedPart === k ? "border-primary bg-primary/15 font-medium text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {v.title.split(" (")[0]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setPlaying((p) => !p)} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Spin"}
          </button>
          <button
            type="button"
            onClick={() => setPolarity((p) => (p === 1 ? -1 : 1))}
            className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reverse polarity
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
        <svg viewBox="0 0 540 215" className={`w-full ${compact ? "h-[175px]" : "h-[210px]"}`} role="img" aria-label="Animated DC electric motor">
          {/* Magnetic Field Lines B */}
          {[70, 105, 140].map((y) => (
            <g key={y}>
              <line x1="120" y1={y} x2="420" y2={y} stroke="#38BDF8" strokeDasharray="6 6" strokeOpacity="0.45" strokeWidth="1.5" />
              <polygon points={`275,${y - 4} 285,${y} 275,${y + 4}`} fill="#38BDF8" opacity="0.6" />
            </g>
          ))}
          <text x="270" y="55" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace">
            Magnetic Field B (N → S)
          </text>

          {/* North Pole Stator */}
          <g className="cursor-pointer" onClick={() => setSelectedPart("stator")}>
            <rect x="35" y="52" width="84" height="106" rx="12" fill="rgba(244,63,94,0.22)" stroke={selectedPart === "stator" ? "#F43F5E" : "#FB7185"} strokeWidth={selectedPart === "stator" ? 3 : 1.5} />
            <text x="77" y="112" textAnchor="middle" fill="#FDA4AF" fontSize="24" fontWeight="700">N</text>
          </g>

          {/* South Pole Stator */}
          <g className="cursor-pointer" onClick={() => setSelectedPart("stator")}>
            <rect x="421" y="52" width="84" height="106" rx="12" fill="rgba(59,130,246,0.22)" stroke={selectedPart === "stator" ? "#3B82F6" : "#60A5FA"} strokeWidth={selectedPart === "stator" ? 3 : 1.5} />
            <text x="463" y="112" textAnchor="middle" fill="#93C5FD" fontSize="24" fontWeight="700">S</text>
          </g>

          {/* Rotating Armature Coil */}
          <g className="cursor-pointer" onClick={() => setSelectedPart("armature")}>
            <line x1={270 - rx} y1={105 - ry} x2={270 + rx} y2={105 + ry} stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
            <circle cx={270 - rx} cy={105 - ry} r="9" fill="#10B981" stroke="#F8FAFC" strokeWidth="1.5" />
            <circle cx={270 + rx} cy={105 + ry} r="9" fill="#F59E0B" stroke="#F8FAFC" strokeWidth="1.5" />
            {/* Lorentz force vectors */}
            <line
              x1={270 - rx}
              y1={105 - ry}
              x2={270 - rx}
              y2={105 - ry - polarity * (22 + torque * 22)}
              stroke="#10B981"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line
              x1={270 + rx}
              y1={105 + ry}
              x2={270 + rx}
              y2={105 + ry + polarity * (22 + torque * 22)}
              stroke="#F59E0B"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>

          {/* Split-Ring Commutator & Brushes */}
          <g transform="translate(270, 105)" className="cursor-pointer" onClick={() => setSelectedPart("commutator")}>
            <g transform={`rotate(${angle})`}>
              <path d="M -16 -3 A 16 16 0 0 1 16 -3" fill="none" stroke="#FACC15" strokeWidth="4" />
              <path d="M 16 3 A 16 16 0 0 1 -16 3" fill="none" stroke="#38BDF8" strokeWidth="4" />
            </g>
          </g>
          <g className="cursor-pointer" onClick={() => setSelectedPart("brushes")}>
            <rect x="242" y="100" width="8" height="10" rx="2" fill="#94A3B8" />
            <rect x="290" y="100" width="8" height="10" rx="2" fill="#94A3B8" />
          </g>

          {/* Telemetry */}
          <text x="270" y="196" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontFamily="monospace">
            θ = {Math.round(angle)}° · Rotation: {polarity === 1 ? "Clockwise ↻" : "Counter-clockwise ↺"} · Relative Torque: {Math.round(torque * 100)}%
          </text>
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
        <div className="rounded-xl border border-primary/25 bg-primary/[0.06] px-3.5 py-2.5 text-[12px]">
          <p className="font-medium text-foreground">{part.title}</p>
          <p className="mt-0.5 text-muted-foreground">{part.note}</p>
        </div>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">Current / Speed</span>
            <span className="text-primary">{speed.toFixed(1)}×</span>
          </div>
          <input type="range" min={0.4} max={2.8} step={0.2} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. WAVES, FREQUENCY & SNELL'S LAW OPTICS LAB
 * ========================================================================== */
const MEDIA = [
  { name: "Air", n: 1.0, fill: "rgba(56,189,248,0.06)" },
  { name: "Water", n: 1.33, fill: "rgba(14,165,233,0.16)" },
  { name: "Glass", n: 1.52, fill: "rgba(139,92,246,0.18)" },
  { name: "Diamond", n: 2.42, fill: "rgba(236,72,153,0.20)" },
] as const;

export function WavesOpticsSim() {
  const [tab, setTab] = useState<"waves" | "optics">("waves");
  const [freq, setFreq] = useState(2);
  const [amp, setAmp] = useState(42);
  const [waveSpeed, setWaveSpeed] = useState(240);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);

  // Optics
  const [m1Idx, setM1Idx] = useState(0);
  const [m2Idx, setM2Idx] = useState(2);
  const [theta1, setTheta1] = useState(42);

  useEffect(() => {
    if (tab !== "waves" || !playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setT((prev) => prev + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tab, playing]);

  const wavelength = waveSpeed / freq;
  const pts: string[] = [];
  for (let x = 20; x <= 520; x += 4) {
    const k = (2 * Math.PI) / Math.max(40, wavelength);
    const omega = 2 * Math.PI * freq * 0.7;
    const y = 100 - amp * Math.sin(k * (x - 20) - omega * t);
    pts.push(`${x},${y.toFixed(1)}`);
  }

  // Snell's Law math
  const n1 = MEDIA[m1Idx].n;
  const n2 = MEDIA[m2Idx].n;
  const rad1 = (theta1 * Math.PI) / 180;
  const sinTheta2 = (n1 / n2) * Math.sin(rad1);
  const isTIR = sinTheta2 > 1;
  const theta2Deg = isTIR ? null : (Math.asin(sinTheta2) * 180) / Math.PI;
  const rad2 = theta2Deg !== null ? (theta2Deg * Math.PI) / 180 : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
          <button
            type="button"
            onClick={() => setTab("waves")}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "waves" ? "bg-primary text-white" : "text-muted-foreground"}`}
          >
            Transverse Wave (v = fλ)
          </button>
          <button
            type="button"
            onClick={() => setTab("optics")}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "optics" ? "bg-primary text-white" : "text-muted-foreground"}`}
          >
            Light Refraction (Snell&apos;s Law)
          </button>
        </div>
        {tab === "waves" && (
          <button type="button" onClick={() => setPlaying((p) => !p)} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Animate"}
          </button>
        )}
      </div>

      {tab === "waves" ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 540 200" className="h-[195px] w-full" role="img" aria-label="Interactive transverse wave">
              <line x1="20" y1="100" x2="520" y2="100" stroke="rgba(255,255,255,0.16)" strokeDasharray="4 4" />
              <polyline points={pts.join(" ")} fill="none" stroke="#8B5CF6" strokeWidth="3" strokeLinecap="round" />
              <text x="270" y="22" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontFamily="monospace">
                v = {waveSpeed} m/s · f = {freq.toFixed(1)} Hz · λ = v/f = {wavelength.toFixed(1)} m · A = {amp} cm
              </text>
            </svg>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Frequency (f)</span>
                <span className="text-primary">{freq.toFixed(1)} Hz</span>
              </div>
              <input type="range" min={0.5} max={5} step={0.5} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Amplitude (A)</span>
                <span className="text-cyan-400">{amp} cm</span>
              </div>
              <input type="range" min={10} max={70} step={2} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Wave Speed (v)</span>
                <span className="text-emerald-400">{waveSpeed} m/s</span>
              </div>
              <input type="range" min={120} max={420} step={20} value={waveSpeed} onChange={(e) => setWaveSpeed(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
          </div>
        </>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 540 215" className="h-[205px] w-full" role="img" aria-label="Snell's Law laser refraction">
              <rect x="0" y="0" width="540" height="108" fill={MEDIA[m1Idx].fill} />
              <rect x="0" y="108" width="540" height="107" fill={MEDIA[m2Idx].fill} />
              <line x1="0" y1="108" x2="540" y2="108" stroke="#64748B" strokeWidth="1.5" />
              <line x1="270" y1="14" x2="270" y2="202" stroke="#94A3B8" strokeDasharray="4 4" strokeOpacity="0.6" />

              {/* Incident Ray */}
              <line x1={270 - Math.sin(rad1) * 110} y1={108 - Math.cos(rad1) * 110} x2="270" y2="108" stroke="#F43F5E" strokeWidth="3" />
              {/* Reflected Ray */}
              <line x1="270" y1="108" x2={270 + Math.sin(rad1) * 110} y2={108 - Math.cos(rad1) * 110} stroke="#F43F5E" strokeWidth={isTIR ? "3" : "1.4"} strokeOpacity={isTIR ? "1" : "0.45"} />
              {/* Refracted Ray */}
              {!isTIR && (
                <line x1="270" y1="108" x2={270 + Math.sin(rad2) * 110} y2={108 + Math.cos(rad2) * 110} stroke="#38BDF8" strokeWidth="3" />
              )}

              <text x="14" y="24" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
                Top: {MEDIA[m1Idx].name} (n₁ = {n1.toFixed(2)}) · θ₁ = {theta1}°
              </text>
              <text x="14" y="198" fill={isTIR ? "#FDA4AF" : "#7DD3FC"} fontSize="10.5" fontFamily="monospace">
                Bottom: {MEDIA[m2Idx].name} (n₂ = {n2.toFixed(2)}) · {isTIR ? "TOTAL INTERNAL REFLECTION!" : `θ₂ = ${theta2Deg?.toFixed(1)}°`}
              </text>
            </svg>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <span className="font-mono text-[10px] text-muted-foreground">Top Medium (n₁)</span>
              <select value={m1Idx} onChange={(e) => setM1Idx(Number(e.target.value))} className="mt-1.5 h-8 w-full rounded-lg border border-border bg-background px-2 text-[12px]">
                {MEDIA.map((m, i) => <option key={m.name} value={i}>{m.name} ({m.n})</option>)}
              </select>
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <span className="font-mono text-[10px] text-muted-foreground">Bottom Medium (n₂)</span>
              <select value={m2Idx} onChange={(e) => setM2Idx(Number(e.target.value))} className="mt-1.5 h-8 w-full rounded-lg border border-border bg-background px-2 text-[12px]">
                {MEDIA.map((m, i) => <option key={m.name} value={i}>{m.name} ({m.n})</option>)}
              </select>
            </label>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-muted-foreground">Incident Angle θ₁</span>
                <span className="text-rose-400">{theta1}°</span>
              </div>
              <input type="range" min={5} max={82} step={1} value={theta1} onChange={(e) => setTheta1(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
          </div>
        </>
      )}
    </div>
  );
}
