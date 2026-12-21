import { motion } from "framer-motion";
import { CheckCircle2, Heart, RotateCcw, Sun } from "lucide-react";
import { useState } from "react";
import { btnGhost } from "@/lib/ui";

/* ============================================================================
 * 1. INTERACTIVE PHOTOSYNTHESIS PLANT SIMULATOR
 * ========================================================================== */
const PLANT_PARTS = {
  sun: {
    title: "Photons → Light-Dependent Reactions",
    note: "Chlorophyll in thylakoid membranes absorbs light to split H₂O, releasing O₂ and charging ATP + NADPH.",
  },
  chloroplast: {
    title: "Leaf Chloroplasts (Thylakoid + Stroma)",
    note: "Light reactions happen on thylakoid stacks; the Calvin Cycle fixes CO₂ into glucose inside the fluid stroma.",
  },
  stomata: {
    title: "Stomata Pores (Gas Exchange)",
    note: "CO₂ diffuses in through microscopic stomata on the leaf underside while O₂ escapes back to the atmosphere.",
  },
  xylem: {
    title: "Roots & Xylem Vessels",
    note: "Soil water travels upward through xylem tubes to replace electrons lost from Photosystem II.",
  },
} as const;

type PlantPartKey = keyof typeof PLANT_PARTS;

export function PhotosynthesisSim({ compact = false }: { compact?: boolean }) {
  const [sunlight, setSunlight] = useState(80);
  const [co2, setCo2] = useState(75);
  const [water, setWater] = useState(85);
  const [activePart, setActivePart] = useState<PlantPartKey>("chloroplast");

  // Blackman's law of limiting factors
  const rate = Math.round(Math.min(sunlight, co2, water));
  const limiting =
    sunlight <= co2 && sunlight <= water
      ? "Sunlight"
      : co2 <= sunlight && co2 <= water
        ? "CO₂ concentration"
        : "Water supply";

  const bubbleDur = rate > 5 ? Math.max(0.9, 3.6 - (rate / 100) * 2.5) : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PLANT_PARTS) as PlantPartKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setActivePart(k)}
              className={`rounded-full border px-2.5 py-1 text-[11px] capitalize transition-colors ${
                activePart === k ? "border-emerald-500 bg-emerald-500/15 font-medium text-emerald-600 dark:text-emerald-400" : "border-border text-muted-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
          Glucose &amp; O₂ Rate: {rate}% · Limiting: {limiting}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0A1014] p-3">
        <svg viewBox="0 0 540 230" className={`w-full ${compact ? "h-[190px]" : "h-[225px]"}`} role="img" aria-label="Interactive photosynthesis plant">
          {/* Sky & Soil */}
          <rect x="0" y="176" width="540" height="54" fill="rgba(120,53,15,0.28)" />
          <line x1="0" y1="176" x2="540" y2="176" stroke="#78350F" strokeWidth="2" />

          {/* Sun + Photon rays */}
          <g className="cursor-pointer" onClick={() => setActivePart("sun")}>
            <circle cx="72" cy="46" r={16 + (sunlight / 100) * 12} fill="#FACC15" opacity={0.18 + (sunlight / 100) * 0.25} />
            <circle cx="72" cy="46" r="18" fill="#FACC15" stroke={activePart === "sun" ? "#FEF08A" : "none"} strokeWidth="2.5" />
            {sunlight > 8 &&
              [0, 1, 2].map((i) => (
                <motion.line
                  key={i}
                  x1={92 + i * 6}
                  y1={56 + i * 10}
                  x2={205 + i * 18}
                  y2={96 + i * 10}
                  stroke="#FACC15"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  animate={{ strokeDashoffset: [0, -24] }}
                  transition={{ repeat: Infinity, duration: Math.max(0.5, 2.2 - sunlight / 70), ease: "linear" }}
                  opacity={0.3 + (sunlight / 100) * 0.7}
                />
              ))}
          </g>

          {/* Roots & Xylem Water */}
          <g className="cursor-pointer" onClick={() => setActivePart("xylem")}>
            <path d="M 270 176 C 260 198, 232 206, 215 218 M 270 176 C 276 200, 304 206, 324 218 M 270 176 L 270 220" stroke="#A16207" strokeWidth="3" fill="none" />
            <path d="M 270 176 L 270 86" stroke="#15803D" strokeWidth="8" strokeLinecap="round" />
            {water > 8 &&
              [0, 1, 2].map((i) => (
                <motion.circle
                  key={i}
                  cx="270"
                  r="3.5"
                  fill="#38BDF8"
                  initial={{ cy: 196, opacity: 0.9 }}
                  animate={{ cy: 100, opacity: [0.3, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: Math.max(0.8, 3.2 - water / 45), delay: i * 0.45, ease: "linear" }}
                />
              ))}
          </g>

          {/* Left Leaf (Chloroplast focus) */}
          <g className="cursor-pointer" onClick={() => setActivePart("chloroplast")}>
            <path
              d="M 268 124 C 215 128, 175 96, 178 78 C 218 74, 255 92, 268 118 Z"
              fill={rate > 20 ? "rgba(16,185,129,0.42)" : "rgba(101,163,13,0.22)"}
              stroke={activePart === "chloroplast" ? "#34D399" : "#10B981"}
              strokeWidth={activePart === "chloroplast" ? 2.5 : 1.5}
            />
            <text x="218" y="102" textAnchor="middle" fill="#D1FAE5" fontSize="9.5" fontFamily="monospace">
              Chloroplast
            </text>
          </g>

          {/* Right Leaf (Stomata + CO2 in + O2 out) */}
          <g className="cursor-pointer" onClick={() => setActivePart("stomata")}>
            <path
              d="M 272 118 C 325 122, 366 90, 362 72 C 322 68, 285 88, 272 112 Z"
              fill={rate > 20 ? "rgba(16,185,129,0.42)" : "rgba(101,163,13,0.22)"}
              stroke={activePart === "stomata" ? "#34D399" : "#10B981"}
              strokeWidth={activePart === "stomata" ? 2.5 : 1.5}
            />
            <text x="322" y="96" textAnchor="middle" fill="#D1FAE5" fontSize="9.5" fontFamily="monospace">
              Stomata
            </text>
          </g>

          {/* CO2 entering */}
          {co2 > 8 && (
            <motion.g
              initial={{ x: 430, y: 120, opacity: 0.9 }}
              animate={{ x: 345, y: 98, opacity: [0.2, 1, 0] }}
              transition={{ repeat: Infinity, duration: Math.max(1, 3.4 - co2 / 45), ease: "easeOut" }}
            >
              <rect x="-18" y="-9" width="36" height="18" rx="9" fill="rgba(148,163,184,0.25)" stroke="#94A3B8" />
              <text x="0" y="3.5" textAnchor="middle" fill="#E2E8F0" fontSize="9.5" fontFamily="monospace">CO₂</text>
            </motion.g>
          )}

          {/* O2 Bubbles & Glucose Output */}
          {bubbleDur > 0 &&
            [0, 1, 2].map((i) => (
              <motion.g
                key={i}
                initial={{ x: 245 + i * 38, y: 82, opacity: 0.9 }}
                animate={{ y: 20, opacity: [0, 1, 0] }}
                transition={{ repeat: Infinity, duration: bubbleDur, delay: i * 0.4 }}
              >
                <circle cx="0" cy="0" r="10" fill="rgba(56,189,248,0.2)" stroke="#38BDF8" />
                <text x="0" y="3" textAnchor="middle" fill="#BAE6FD" fontSize="8.5" fontFamily="monospace">O₂</text>
              </motion.g>
            ))}

          {/* Glucose readout badge */}
          <g transform="translate(388, 16)">
            <rect width="138" height="44" rx="10" fill="rgba(16,185,129,0.14)" stroke="rgba(16,185,129,0.45)" />
            <text x="69" y="18" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="monospace">GLUCOSE OUTPUT</text>
            <text x="69" y="35" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="700" fontFamily="monospace">
              C₆H₁₂O₆ · {rate}%
            </text>
          </g>

          <text x="14" y="212" fill="#BAE6FD" fontSize="10" fontFamily="monospace">
            6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂
          </text>
        </svg>
      </div>

      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2.5 text-[12px]">
        <p className="font-medium text-foreground">{PLANT_PARTS[activePart].title}</p>
        <p className="mt-0.5 text-muted-foreground">{PLANT_PARTS[activePart].note}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex items-center justify-between font-mono text-[10px]">
            <span className="inline-flex items-center gap-1 text-muted-foreground"><Sun className="h-3 w-3 text-amber-400" /> Sunlight</span>
            <span className="text-amber-400">{sunlight}%</span>
          </div>
          <input type="range" min={0} max={100} value={sunlight} onChange={(e) => setSunlight(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">CO₂ Level</span>
            <span className="text-slate-300">{co2}%</span>
          </div>
          <input type="range" min={0} max={100} value={co2} onChange={(e) => setCo2(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">Water (H₂O)</span>
            <span className="text-sky-400">{water}%</span>
          </div>
          <input type="range" min={0} max={100} value={water} onChange={(e) => setWater(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ANIMATED FOUR-CHAMBER HUMAN HEART
 * ========================================================================== */
const HEART_CHAMBERS = {
  ra: {
    name: "Right Atrium",
    blood: "Deoxygenated (O₂-poor)",
    note: "Collects venous blood returning from body tissues via vena cava and fills the Right Ventricle.",
  },
  rv: {
    name: "Right Ventricle",
    blood: "Deoxygenated (O₂-poor)",
    note: "Pumps blood at moderate pressure through the pulmonary artery to the lungs to pick up O₂.",
  },
  la: {
    name: "Left Atrium",
    blood: "Oxygenated (O₂-rich)",
    note: "Receives freshly oxygenated blood returning from the lungs via pulmonary veins.",
  },
  lv: {
    name: "Left Ventricle",
    blood: "Oxygenated (O₂-rich)",
    note: "Thickest myocardium wall — generates ~120 mmHg systolic pressure to drive blood through the aorta to the entire body.",
  },
} as const;

type ChamberKey = keyof typeof HEART_CHAMBERS;

export function HumanHeartSim({ compact = false }: { compact?: boolean }) {
  const [bpm, setBpm] = useState(72);
  const [selected, setSelected] = useState<ChamberKey>("lv");
  const beatSeconds = 60 / bpm;
  const cardiacOutput = ((bpm * 70) / 1000).toFixed(1);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(HEART_CHAMBERS) as ChamberKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setSelected(k)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                selected === k ? "border-rose-500 bg-rose-500/15 font-medium text-rose-500" : "border-border text-muted-foreground"
              }`}
            >
              {HEART_CHAMBERS[k].name}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] text-rose-500">
          <Heart className="h-3 w-3" /> {bpm} BPM · CO = {cardiacOutput} L/min
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0B12] p-3">
        <svg viewBox="0 0 540 230" className={`w-full ${compact ? "h-[195px]" : "h-[230px]"}`} role="img" aria-label="Animated four-chamber human heart">
          {/* Labels for sides (anatomical perspective) */}
          <text x="115" y="22" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="monospace">
            RIGHT SIDE · TO LUNGS (O₂-POOR)
          </text>
          <text x="425" y="22" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontFamily="monospace">
            LEFT SIDE · TO BODY (O₂-RICH)
          </text>

          <motion.g
            animate={{ scale: [1, 1.035, 0.99, 1.02, 1] }}
            transition={{ repeat: Infinity, duration: beatSeconds, ease: "easeInOut" }}
            style={{ transformOrigin: "270px 122px" }}
          >
            {/* Pulmonary Artery & Aorta vessels */}
            <path d="M 235 125 C 235 58, 175 42, 118 52" fill="none" stroke="#38BDF8" strokeWidth="10" strokeLinecap="round" opacity="0.7" />
            <path d="M 305 125 C 305 52, 365 40, 428 52" fill="none" stroke="#F43F5E" strokeWidth="12" strokeLinecap="round" opacity="0.78" />

            {/* Right Atrium */}
            <g className="cursor-pointer" onClick={() => setSelected("ra")}>
              <rect x="172" y="64" width="88" height="52" rx="18" fill="rgba(56,189,248,0.22)" stroke={selected === "ra" ? "#7DD3FC" : "#38BDF8"} strokeWidth={selected === "ra" ? 3 : 1.8} />
              <text x="216" y="94" textAnchor="middle" fill="#E0F2FE" fontSize="10.5" fontWeight="600">Right Atrium</text>
            </g>

            {/* Right Ventricle */}
            <g className="cursor-pointer" onClick={() => setSelected("rv")}>
              <path d="M 176 122 L 260 122 L 260 198 C 215 194, 180 166, 176 122 Z" fill="rgba(14,165,233,0.28)" stroke={selected === "rv" ? "#7DD3FC" : "#0EA5E9"} strokeWidth={selected === "rv" ? 3 : 1.8} />
              <text x="220" y="158" textAnchor="middle" fill="#E0F2FE" fontSize="10.5" fontWeight="600">Right Ventricle</text>
            </g>

            {/* Left Atrium */}
            <g className="cursor-pointer" onClick={() => setSelected("la")}>
              <rect x="280" y="64" width="88" height="52" rx="18" fill="rgba(244,63,94,0.22)" stroke={selected === "la" ? "#FDA4AF" : "#F43F5E"} strokeWidth={selected === "la" ? 3 : 1.8} />
              <text x="324" y="94" textAnchor="middle" fill="#FFE4E6" fontSize="10.5" fontWeight="600">Left Atrium</text>
            </g>

            {/* Left Ventricle (thicker muscular wall) */}
            <g className="cursor-pointer" onClick={() => setSelected("lv")}>
              <path d="M 280 122 L 364 122 C 360 172, 326 198, 280 202 Z" fill="rgba(225,29,72,0.34)" stroke={selected === "lv" ? "#FDA4AF" : "#E11D48"} strokeWidth={selected === "lv" ? 4.5 : 3.5} />
              <text x="320" y="158" textAnchor="middle" fill="#FFE4E6" fontSize="10.5" fontWeight="600">Left Ventricle</text>
            </g>

            {/* Septum divider */}
            <line x1="270" y1="68" x2="270" y2="202" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />

            {/* Animated blood flow pulses */}
            <motion.circle
              r="4.5"
              fill="#38BDF8"
              animate={{ cx: [132, 216, 222, 118], cy: [84, 90, 152, 52] }}
              transition={{ repeat: Infinity, duration: beatSeconds * 1.4, ease: "linear" }}
            />
            <motion.circle
              r="4.5"
              fill="#FB7185"
              animate={{ cx: [412, 324, 318, 428], cy: [84, 90, 152, 52] }}
              transition={{ repeat: Infinity, duration: beatSeconds * 1.4, ease: "linear" }}
            />
          </motion.g>

          <text x="58" y="68" fill="#7DD3FC" fontSize="9.5" fontFamily="monospace">Pulmonary Artery →</text>
          <text x="414" y="68" fill="#FDA4AF" fontSize="9.5" fontFamily="monospace">← Aorta to Body</text>
          <text x="270" y="220" textAnchor="middle" fill="#94A3B8" fontSize="9.5">
            Click any chamber to inspect · Thicker red border on Left Ventricle shows higher systemic pumping wall
          </text>
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
        <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-2.5 text-[12px]">
          <p className="font-medium text-foreground">
            {HEART_CHAMBERS[selected].name}{" "}
            <span className="font-mono text-[10px] text-muted-foreground">· {HEART_CHAMBERS[selected].blood}</span>
          </p>
          <p className="mt-0.5 text-muted-foreground">{HEART_CHAMBERS[selected].note}</p>
        </div>
        <label className="rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
          <div className="flex justify-between font-mono text-[10px]">
            <span className="text-muted-foreground">Heart Rate (BPM)</span>
            <span className="text-rose-400">{bpm} bpm</span>
          </div>
          <input type="range" min={45} max={180} step={3} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. INTERACTIVE DNA REPLICATION FORK
 * ========================================================================== */
const TEMPLATE_STRAND = ["A", "T", "G", "C", "C", "A", "T", "G"] as const;
const PAIR_MAP: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
const BASE_COLOR: Record<string, string> = {
  A: "border-emerald-500/50 bg-emerald-500/15 text-emerald-400",
  T: "border-amber-500/50 bg-amber-500/15 text-amber-400",
  G: "border-sky-500/50 bg-sky-500/15 text-sky-400",
  C: "border-purple-500/50 bg-purple-500/15 text-purple-400",
};

export function DnaReplicationSim() {
  const [paired, setPaired] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const nextIdx = paired.length;
  const done = nextIdx >= TEMPLATE_STRAND.length;

  function chooseBase(base: string) {
    if (done) return;
    const expected = PAIR_MAP[TEMPLATE_STRAND[nextIdx]];
    if (base === expected) {
      setPaired((prev) => [...prev, base]);
      setErrorMsg("");
    } else {
      setErrorMsg(
        `Mismatch! Template base ${TEMPLATE_STRAND[nextIdx]} pairs with ${expected} (${
          expected === "A" || expected === "T" ? "2 H-bonds" : "3 H-bonds"
        }), not ${base}.`,
      );
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-muted-foreground">
          Helicase unzipped the template strand — click the complementary DNA nucleotide for position{" "}
          <strong className="text-foreground">{Math.min(nextIdx + 1, TEMPLATE_STRAND.length)}/{TEMPLATE_STRAND.length}</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            setPaired([]);
            setErrorMsg("");
          }}
          className={`${btnGhost} h-8 px-2.5 text-[11.5px]`}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset fork
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-[#0C0E18] p-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">3&apos; Template Strand</p>
        <div className="mt-2 grid grid-cols-8 gap-1.5">
          {TEMPLATE_STRAND.map((b, i) => (
            <div
              key={i}
              className={`flex flex-col items-center rounded-xl border py-2 font-mono text-[13px] font-bold ${BASE_COLOR[b]} ${
                i === nextIdx ? "ring-2 ring-primary" : ""
              }`}
            >
              {b}
            </div>
          ))}
        </div>

        {/* Hydrogen bond connectors */}
        <div className="my-2 grid grid-cols-8 gap-1.5 text-center font-mono text-[10px] text-slate-400">
          {TEMPLATE_STRAND.map((b, i) => (
            <span key={i}>{i < paired.length ? (b === "A" || b === "T" ? "‖" : "≡") : "·"}</span>
          ))}
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">5&apos; Newly Synthesized Strand</p>
        <div className="mt-2 grid grid-cols-8 gap-1.5">
          {TEMPLATE_STRAND.map((_, i) => (
            <div
              key={i}
              className={`flex h-10 items-center justify-center rounded-xl border font-mono text-[13px] font-bold ${
                paired[i]
                  ? BASE_COLOR[paired[i]]
                  : i === nextIdx
                    ? "border-dashed border-primary bg-primary/10 text-primary"
                    : "border-slate-700 bg-slate-900/60 text-slate-600"
              }`}
            >
              {paired[i] ?? (i === nextIdx ? "?" : "—")}
            </div>
          ))}
        </div>
      </div>

      {done ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-[12.5px] text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Semiconservative strand complete! 100% complementary base pairing (A=T, G≡C).</span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10.5px] uppercase text-muted-foreground">Add base:</span>
          {(["A", "T", "G", "C"] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => chooseBase(b)}
              className={`h-9 w-12 rounded-xl border font-mono text-[13px] font-bold transition-transform hover:scale-105 ${BASE_COLOR[b]}`}
            >
              {b}
            </button>
          ))}
          {errorMsg && <span className="text-[11.5px] text-rose-500">{errorMsg}</span>}
        </div>
      )}
    </div>
  );
}
