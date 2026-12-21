import { motion } from "framer-motion";
import { Globe, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { btnGhost } from "@/lib/ui";

/* ============================================================================
 * 1. INTERACTIVE 3D (THREE.JS) + 2D SOLAR SYSTEM EXPLORER
 * ========================================================================== */
interface PlanetSpec {
  name: string;
  color: string;
  orbitR: number; // visual compressed orbital radius
  size: number; // visual compressed display radius
  realDiameterKm: number;
  distanceAU: number;
  orbitalDays: string;
  rotationPeriod: string;
  gravity: number;
  angularSpeed: number; // relative visual angular speed (Kepler ordering)
  fact: string;
}

const SOLAR_PLANETS: PlanetSpec[] = [
  { name: "Mercury", color: "#94A3B8", orbitR: 3.1, size: 0.24, realDiameterKm: 4879, distanceAU: 0.39, orbitalDays: "88 d", rotationPeriod: "58.6 d", gravity: 3.7, angularSpeed: 2.8, fact: "Closest to the Sun — fastest orbital speed (~47.4 km/s) due to strong solar gravity." },
  { name: "Venus", color: "#F59E0B", orbitR: 4.3, size: 0.34, realDiameterKm: 12104, distanceAU: 0.72, orbitalDays: "225 d", rotationPeriod: "243 d (retrograde)", gravity: 8.9, angularSpeed: 2.0, fact: "Spins backward so slowly that its day is longer than its year; runaway CO₂ greenhouse." },
  { name: "Earth", color: "#38BDF8", orbitR: 5.6, size: 0.36, realDiameterKm: 12742, distanceAU: 1.0, orbitalDays: "365.25 d", rotationPeriod: "24 h", gravity: 9.81, angularSpeed: 1.5, fact: "23.5° axial tilt creates seasons during its 1 AU revolution around the Sun." },
  { name: "Mars", color: "#F97316", orbitR: 6.9, size: 0.29, realDiameterKm: 6779, distanceAU: 1.52, orbitalDays: "687 d", rotationPeriod: "24.6 h", gravity: 3.72, angularSpeed: 1.15, fact: "Almost the same day length as Earth, but takes nearly twice as long to orbit the Sun." },
  { name: "Jupiter", color: "#D97706", orbitR: 8.8, size: 0.72, realDiameterKm: 139820, distanceAU: 5.2, orbitalDays: "11.9 yr", rotationPeriod: "9.9 h", gravity: 24.8, angularSpeed: 0.65, fact: "Largest planet — over 11× Earth's diameter, yet completes a full spin in under 10 hours!" },
  { name: "Saturn", color: "#EAB308", orbitR: 10.9, size: 0.62, realDiameterKm: 116460, distanceAU: 9.54, orbitalDays: "29.5 yr", rotationPeriod: "10.7 h", gravity: 10.4, angularSpeed: 0.45, fact: "Iconic ice-and-rock ring system; average density is lower than liquid water." },
  { name: "Uranus", color: "#22D3EE", orbitR: 12.7, size: 0.46, realDiameterKm: 50724, distanceAU: 19.2, orbitalDays: "84 yr", rotationPeriod: "17.2 h", gravity: 8.7, angularSpeed: 0.3, fact: "Rotates nearly sideways (~98° tilt), causing extreme 42-year polar seasons." },
  { name: "Neptune", color: "#6366F1", orbitR: 14.3, size: 0.45, realDiameterKm: 49244, distanceAU: 30.1, orbitalDays: "165 yr", rotationPeriod: "16.1 h", gravity: 11.2, angularSpeed: 0.22, fact: "Predicted mathematically via gravitational perturbations before it was ever seen by telescope." },
];

export function SolarSystemSim({ compact = false }: { compact?: boolean }) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? "2d" : "3d",
  );
  const [webglFailed, setWebglFailed] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(2); // Earth
  const [speedMult, setSpeedMult] = useState(1.2);
  const [playing, setPlaying] = useState(true);
  const [angles2d, setAngles2d] = useState<number[]>(() => SOLAR_PLANETS.map((_, i) => i * 0.85));

  const mountRef = useRef<HTMLDivElement | null>(null);
  const speedRef = useRef(speedMult);
  const playingRef = useRef(playing);
  const selectedRef = useRef(selectedIdx);

  useEffect(() => {
    speedRef.current = speedMult;
    playingRef.current = playing;
    selectedRef.current = selectedIdx;
  }, [speedMult, playing, selectedIdx]);

  // Lightweight 2D loop
  useEffect(() => {
    if (viewMode !== "2d" && !webglFailed) return;
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setAngles2d((prev) => prev.map((a, i) => a + dt * SOLAR_PLANETS[i].angularSpeed * speedRef.current * 0.55));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, webglFailed, playing]);

  // Three.js 3D WebGL scene (with safe disposal & fallback)
  useEffect(() => {
    if (viewMode !== "3d" || webglFailed) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 540;
    const height = compact ? 220 : 270;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 15, 22);
    camera.lookAt(0, 0, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);
    const sunLight = new THREE.PointLight(0xfff3c4, 3.2, 80);
    scene.add(sunLight);

    const sunGeo = new THREE.SphereGeometry(1.45, 28, 28);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);

    const disposables: Array<{ dispose: () => void }> = [sunGeo, sunMat];
    const planetMeshes: THREE.Mesh[] = [];
    const ringHighlightGeo = new THREE.RingGeometry(0.9, 1.15, 32);
    const ringHighlightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
    const highlightRing = new THREE.Mesh(ringHighlightGeo, ringHighlightMat);
    highlightRing.rotation.x = Math.PI / 2;
    scene.add(highlightRing);
    disposables.push(ringHighlightGeo, ringHighlightMat);

    const angles = SOLAR_PLANETS.map((_, i) => i * 0.85);

    SOLAR_PLANETS.forEach((p) => {
      // Orbit ring
      const orbGeo = new THREE.RingGeometry(p.orbitR - 0.03, p.orbitR + 0.03, 72);
      const orbMat = new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.rotation.x = Math.PI / 2;
      scene.add(orb);
      disposables.push(orbGeo, orbMat);

      const pGeo = new THREE.SphereGeometry(p.size, 22, 22);
      const pMat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.55, metalness: 0.1 });
      const mesh = new THREE.Mesh(pGeo, pMat);
      scene.add(mesh);
      planetMeshes.push(mesh);
      disposables.push(pGeo, pMat);

      if (p.name === "Saturn") {
        const sRingGeo = new THREE.RingGeometry(0.85, 1.35, 36);
        const sRingMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
        const sRing = new THREE.Mesh(sRingGeo, sRingMat);
        sRing.rotation.x = Math.PI / 2.4;
        mesh.add(sRing);
        disposables.push(sRingGeo, sRingMat);
      }
    });

    let raf = 0;
    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      SOLAR_PLANETS.forEach((p, i) => {
        if (playingRef.current) {
          angles[i] += dt * p.angularSpeed * speedRef.current * 0.45;
        }
        const m = planetMeshes[i];
        m.position.x = Math.cos(angles[i]) * p.orbitR;
        m.position.z = Math.sin(angles[i]) * p.orbitR;
        m.rotation.y += dt * 0.8;
      });
      const selMesh = planetMeshes[selectedRef.current];
      if (selMesh) {
        highlightRing.position.copy(selMesh.position);
        const scale = SOLAR_PLANETS[selectedRef.current].size * 1.6;
        highlightRing.scale.set(scale, scale, 1);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 540;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [viewMode, webglFailed, compact]);

  const planet = SOLAR_PLANETS[selectedIdx];
  const effectiveMode = webglFailed ? "2d" : viewMode;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
          {!webglFailed && (
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${effectiveMode === "3d" ? "bg-primary text-white" : "text-muted-foreground"}`}
            >
              3D WebGL (Three.js)
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${effectiveMode === "2d" ? "bg-primary text-white" : "text-muted-foreground"}`}
          >
            2D Lightweight
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPlaying((p) => !p)} className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}>
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Orbit"}
          </button>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px]">
            <span className="font-mono text-[10px] text-muted-foreground">Speed {speedMult.toFixed(1)}×</span>
            <input type="range" min={0.2} max={4} step={0.2} value={speedMult} onChange={(e) => setSpeedMult(Number(e.target.value))} className="w-20 accent-primary" />
          </label>
        </div>
      </div>

      {/* Viewport */}
      <div className="overflow-hidden rounded-2xl border border-border bg-[#070913]">
        {effectiveMode === "3d" ? (
          <div ref={mountRef} className={compact ? "h-[220px] w-full" : "h-[270px] w-full"} />
        ) : (
          <svg viewBox="0 0 540 240" className={`w-full ${compact ? "h-[210px]" : "h-[245px]"}`} role="img" aria-label="Interactive 2D solar system orbits">
            <circle cx="270" cy="120" r="15" fill="#FACC15" />
            {SOLAR_PLANETS.map((p, i) => {
              const rx = 24 + i * 28;
              const ry = 13 + i * 13;
              const px = 270 + Math.cos(angles2d[i]) * rx;
              const py = 120 + Math.sin(angles2d[i]) * ry;
              const active = i === selectedIdx;
              return (
                <g key={p.name} className="cursor-pointer" onClick={() => setSelectedIdx(i)}>
                  <ellipse cx="270" cy="120" rx={rx} ry={ry} fill="none" stroke={active ? "#38BDF8" : "rgba(148,163,184,0.22)"} strokeWidth={active ? 1.6 : 1} />
                  <circle cx={px} cy={py} r={Math.max(4, p.size * 11)} fill={p.color} stroke={active ? "#FFFFFF" : "none"} strokeWidth="2" />
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Planet selector pills */}
      <div className="flex flex-wrap gap-1.5">
        {SOLAR_PLANETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            onClick={() => setSelectedIdx(i)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
              selectedIdx === i ? "border-primary bg-primary/15 font-medium text-primary" : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
            {p.name}
          </button>
        ))}
      </div>

      {/* Planet inspector + relative size comparison */}
      <div className="grid gap-3 rounded-xl border border-border bg-background/70 p-3.5 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="flex items-center gap-1.5 text-[14px] font-semibold">
            <Globe className="h-4 w-4 text-primary" /> {planet.name}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">{planet.fact}</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
          <div className="rounded-lg border border-border px-2.5 py-1.5">
            <span className="block text-[9px] text-muted-foreground">Distance</span>
            <strong>{planet.distanceAU} AU</strong>
          </div>
          <div className="rounded-lg border border-border px-2.5 py-1.5">
            <span className="block text-[9px] text-muted-foreground">Revolution (Year)</span>
            <strong>{planet.orbitalDays}</strong>
          </div>
          <div className="rounded-lg border border-border px-2.5 py-1.5">
            <span className="block text-[9px] text-muted-foreground">Rotation (Day)</span>
            <strong>{planet.rotationPeriod}</strong>
          </div>
          <div className="rounded-lg border border-border px-2.5 py-1.5">
            <span className="block text-[9px] text-muted-foreground">Gravity / Size</span>
            <strong>{planet.gravity} m/s² · {(planet.realDiameterKm / 12742).toFixed(1)}×⊕</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. INTERACTIVE WATER CYCLE & TECTONIC PLATES
 * ========================================================================== */
const WATER_STAGES = {
  evaporation: { title: "1. Evaporation", note: "Solar radiation heats ocean water molecules until fast surface molecules escape as invisible vapor." },
  condensation: { title: "2. Condensation", note: "Moist air rises and cools at high altitude, condensing around dust particles into clouds." },
  precipitation: { title: "3. Precipitation", note: "Cloud droplets collide and grow until gravity pulls them down as rain or snow." },
  collection: { title: "4. Runoff & Collection", note: "Surface rivers and groundwater aquifers flow downhill back to the ocean, closing the cycle." },
} as const;

const PLATES = {
  convergent: { title: "Convergent Boundary (→ ←)", note: "Plates collide: dense oceanic crust subducts under continental crust or folds upward into mountain ranges (Himalayas, Andes)." },
  divergent: { title: "Divergent Boundary (← →)", note: "Plates pull apart: rising mantle magma cools into new crust along mid-ocean ridges (Mid-Atlantic Ridge)." },
  transform: { title: "Transform Boundary (⇅)", note: "Plates grind sideways past each other; locked stress releases suddenly as shallow earthquakes (San Andreas Fault)." },
} as const;

export function WaterCycleSim() {
  const [tab, setTab] = useState<"water" | "plates">("water");
  const [stage, setStage] = useState<keyof typeof WATER_STAGES>("evaporation");
  const [solar, setSolar] = useState(75);
  const [plate, setPlate] = useState<keyof typeof PLATES>("convergent");

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
        <button type="button" onClick={() => setTab("water")} className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "water" ? "bg-primary text-white" : "text-muted-foreground"}`}>
          Water Cycle
        </button>
        <button type="button" onClick={() => setTab("plates")} className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "plates" ? "bg-primary text-white" : "text-muted-foreground"}`}>
          Tectonic Plates
        </button>
      </div>

      {tab === "water" ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0A111A] p-3">
            <svg viewBox="0 0 540 215" className="h-[205px] w-full" role="img" aria-label="Interactive animated water cycle">
              {/* Sun */}
              <circle cx="72" cy="44" r={16 + (solar / 100) * 10} fill="#FACC15" opacity="0.24" />
              <circle cx="72" cy="44" r="16" fill="#FACC15" />

              {/* Mountains & Ocean */}
              <polygon points="310,165 405,68 485,122 540,165" fill="#334155" />
              <polygon points="384,90 405,68 424,84" fill="#E2E8F0" />
              <rect x="0" y="162" width="355" height="53" fill="rgba(14,165,233,0.4)" />
              <rect x="335" y="162" width="205" height="53" fill="#475569" />

              {/* Rising Evaporation arrows */}
              <g className="cursor-pointer" onClick={() => setStage("evaporation")}>
                {[115, 165, 215].map((x, i) => (
                  <motion.path
                    key={x}
                    d={`M ${x} 156 Q ${x - 8} 126, ${x + 6} 98`}
                    fill="none"
                    stroke={stage === "evaporation" ? "#FACC15" : "#38BDF8"}
                    strokeWidth="2.5"
                    strokeDasharray="5 5"
                    animate={{ strokeDashoffset: [0, -20] }}
                    transition={{ repeat: Infinity, duration: Math.max(0.5, 2.2 - solar / 60), delay: i * 0.2, ease: "linear" }}
                  />
                ))}
                <text x="165" y="148" textAnchor="middle" fill="#BAE6FD" fontSize="10" fontFamily="monospace">Evaporation ↑</text>
              </g>

              {/* Condensation Cloud */}
              <g className="cursor-pointer" onClick={() => setStage("condensation")}>
                <ellipse cx="265" cy="56" rx="68" ry="22" fill={stage === "condensation" ? "#64748B" : "#475569"} stroke={stage === "condensation" ? "#38BDF8" : "#94A3B8"} strokeWidth="2" />
                <text x="265" y="60" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="600">Condensation</text>
              </g>

              {/* Precipitation Rain */}
              <g className="cursor-pointer" onClick={() => setStage("precipitation")}>
                {[335, 365, 395].map((x, i) => (
                  <motion.line
                    key={x}
                    x1={x}
                    y1="72"
                    x2={x - 6}
                    y2="122"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                    strokeDasharray="6 8"
                    animate={{ strokeDashoffset: [0, 28] }}
                    transition={{ repeat: Infinity, duration: Math.max(0.4, 1.8 - solar / 75), delay: i * 0.15, ease: "linear" }}
                  />
                ))}
                <text x="370" y="54" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="monospace">Precipitation ↓</text>
              </g>

              {/* Collection Runoff */}
              <g className="cursor-pointer" onClick={() => setStage("collection")}>
                <path d="M 410 120 Q 375 152, 330 165" fill="none" stroke={stage === "collection" ? "#10B981" : "#38BDF8"} strokeWidth="4" />
                <text x="445" y="156" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontFamily="monospace">← Runoff &amp; Collection</text>
              </g>
            </svg>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.06] px-3.5 py-2.5 text-[12px]">
              <p className="font-medium text-foreground">{WATER_STAGES[stage].title}</p>
              <p className="mt-0.5 text-muted-foreground">{WATER_STAGES[stage].note}</p>
            </div>
            <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
              <div className="flex justify-between font-mono text-[10px]"><span>Solar Heating</span><span className="text-amber-400">{solar}%</span></div>
              <input type="range" min={15} max={100} value={solar} onChange={(e) => setSolar(Number(e.target.value))} className="mt-2 w-full accent-primary" />
            </label>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(PLATES) as Array<keyof typeof PLATES>).map((k) => (
              <button key={k} type="button" onClick={() => setPlate(k)} className={`rounded-full border px-3 py-1 text-[11.5px] capitalize ${plate === k ? "border-primary bg-primary/15 font-medium text-primary" : "border-border text-muted-foreground"}`}>
                {k}
              </button>
            ))}
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-4">
            <svg viewBox="0 0 540 160" className="h-[155px] w-full" role="img" aria-label="Tectonic plate boundary visualizer">
              <rect x="0" y="108" width="540" height="52" fill="rgba(234,88,12,0.28)" />
              <text x="270" y="144" textAnchor="middle" fill="#FDBA74" fontSize="10" fontFamily="monospace">ASTHENOSPHERE / HOT MANTLE</text>
              <motion.rect
                y="62"
                width="225"
                height="46"
                rx="6"
                fill="#475569"
                stroke="#94A3B8"
                animate={{ x: plate === "convergent" ? 42 : plate === "divergent" ? 16 : 36 }}
                transition={{ duration: 0.6 }}
              />
              <motion.rect
                y={plate === "transform" ? 50 : 62}
                width="225"
                height="46"
                rx="6"
                fill="#334155"
                stroke="#38BDF8"
                animate={{ x: plate === "convergent" ? 273 : plate === "divergent" ? 299 : 279 }}
                transition={{ duration: 0.6 }}
              />
              {plate === "convergent" && <polygon points="246,62 270,22 294,62" fill="#64748B" stroke="#E2E8F0" />}
              {plate === "divergent" && <path d="M 270 112 L 256 64 L 284 64 Z" fill="#F97316" />}
            </svg>
          </div>
          <div className="rounded-xl border border-primary/25 bg-primary/[0.06] px-3.5 py-2.5 text-[12px]">
            <p className="font-medium text-foreground">{PLATES[plate].title}</p>
            <p className="mt-0.5 text-muted-foreground">{PLATES[plate].note}</p>
          </div>
        </div>
      )}
    </div>
  );
}
