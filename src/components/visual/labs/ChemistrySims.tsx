import { motion } from "framer-motion";
import { CheckCircle2, Minus, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { btnGhost } from "@/lib/ui";

/* ============================================================================
 * 1. ATOM BUILDER & MINI PERIODIC TABLE (Z = 1..18)
 * ========================================================================== */
const ELEMENTS = [
  { z: 1, sym: "H", name: "Hydrogen", stableN: [0, 1] },
  { z: 2, sym: "He", name: "Helium", stableN: [1, 2] },
  { z: 3, sym: "Li", name: "Lithium", stableN: [3, 4] },
  { z: 4, sym: "Be", name: "Beryllium", stableN: [5] },
  { z: 5, sym: "B", name: "Boron", stableN: [5, 6] },
  { z: 6, sym: "C", name: "Carbon", stableN: [6, 7] },
  { z: 7, sym: "N", name: "Nitrogen", stableN: [7, 8] },
  { z: 8, sym: "O", name: "Oxygen", stableN: [8, 9, 10] },
  { z: 9, sym: "F", name: "Fluorine", stableN: [10] },
  { z: 10, sym: "Ne", name: "Neon", stableN: [10, 11, 12] },
  { z: 11, sym: "Na", name: "Sodium", stableN: [12] },
  { z: 12, sym: "Mg", name: "Magnesium", stableN: [12, 13, 14] },
  { z: 13, sym: "Al", name: "Aluminum", stableN: [14] },
  { z: 14, sym: "Si", name: "Silicon", stableN: [14, 15, 16] },
  { z: 15, sym: "P", name: "Phosphorus", stableN: [16] },
  { z: 16, sym: "S", name: "Sulfur", stableN: [16, 17, 18] },
  { z: 17, sym: "Cl", name: "Chlorine", stableN: [18, 20] },
  { z: 18, sym: "Ar", name: "Argon", stableN: [18, 20, 22] },
] as const;

export function AtomBuilderSim() {
  const [protons, setProtons] = useState(6);
  const [neutrons, setNeutrons] = useState(6);
  const [electrons, setElectrons] = useState(6);

  const el = ELEMENTS[Math.max(0, Math.min(ELEMENTS.length - 1, protons - 1))];
  const charge = protons - electrons;
  const massNumber = protons + neutrons;
  const isStable = (el.stableN as readonly number[]).includes(neutrons);

  // Bohr shell distribution (2, 8, 8)
  const s1 = Math.min(2, electrons);
  const s2 = Math.min(8, Math.max(0, electrons - 2));
  const s3 = Math.min(8, Math.max(0, electrons - 10));
  const shells = [
    { r: 44, count: s1 },
    { r: 68, count: s2 },
    { r: 92, count: s3 },
  ];

  const chargeText =
    charge === 0 ? "Neutral atom" : charge > 0 ? `Cation (${charge}+)` : `Anion (${Math.abs(charge)}−)`;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
          <svg viewBox="0 0 320 220" className="h-[205px] w-full" role="img" aria-label="Interactive Bohr atom builder">
            {/* Electron shells */}
            {shells.map((sh, idx) => (
              <g key={idx}>
                <circle cx="160" cy="110" r={sh.r} fill="none" stroke="rgba(148,163,184,0.28)" strokeDasharray="3 3" />
                {Array.from({ length: sh.count }).map((_, i) => {
                  const angle = (i / Math.max(1, sh.count)) * Math.PI * 2 - Math.PI / 2;
                  const ex = 160 + Math.cos(angle) * sh.r;
                  const ey = 110 + Math.sin(angle) * sh.r;
                  return <circle key={i} cx={ex} cy={ey} r="5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />;
                })}
              </g>
            ))}

            {/* Nucleus */}
            <circle cx="160" cy="110" r="22" fill="rgba(139,92,246,0.28)" stroke="#8B5CF6" strokeWidth="2" />
            <text x="160" y="108" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="700" fontFamily="monospace">
              {el.sym}
            </text>
            <text x="160" y="122" textAnchor="middle" fill="#C4B5FD" fontSize="8.5" fontFamily="monospace">
              {protons}p {neutrons}n
            </text>

            {/* Top left atomic symbol card */}
            <g transform="translate(10, 10)">
              <rect width="62" height="58" rx="10" fill="rgba(15,23,42,0.9)" stroke="#475569" />
              <text x="8" y="16" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">{massNumber}</text>
              <text x="31" y="37" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="700">{el.sym}</text>
              <text x="8" y="51" fill="#A78BFA" fontSize="9.5" fontFamily="monospace">Z={protons}</text>
            </g>
          </svg>
        </div>

        <div className="space-y-2.5">
          <div className="rounded-xl border border-border bg-background/70 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">
                {el.name}-{massNumber}
              </p>
              <span className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] ${isStable ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"}`}>
                {isStable ? "Stable isotope" : "Unstable isotope"}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {chargeText} · Shells: [{s1}, {s2}, {s3}]
            </p>
          </div>

          {[
            { label: "Protons (p⁺)", val: protons, min: 1, max: 18, set: setProtons, color: "text-rose-400" },
            { label: "Neutrons (n⁰)", val: neutrons, min: 0, max: 22, set: setNeutrons, color: "text-slate-300" },
            { label: "Electrons (e⁻)", val: electrons, min: 0, max: 18, set: setElectrons, color: "text-sky-400" },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3 py-2">
              <span className={`font-mono text-[11px] ${row.color}`}>{row.label}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => row.set((v) => Math.max(row.min, v - 1))}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-border hover:bg-secondary"
                  aria-label={`Decrease ${row.label}`}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center font-mono text-[12.5px] font-semibold tnum">{row.val}</span>
                <button
                  type="button"
                  onClick={() => row.set((v) => Math.min(row.max, v + 1))}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-border hover:bg-secondary"
                  aria-label={`Increase ${row.label}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mini clickable periodic strip */}
      <div className="flex flex-wrap gap-1">
        {ELEMENTS.map((item) => (
          <button
            key={item.z}
            type="button"
            onClick={() => {
              setProtons(item.z);
              setNeutrons(item.stableN[0]);
              setElectrons(item.z);
            }}
            className={`h-8 w-10 rounded-lg border font-mono text-[11px] transition-colors ${
              protons === item.z
                ? "border-primary bg-primary/15 font-bold text-primary"
                : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.sym}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. CHEMICAL BONDING STUDIO (H2O, NaCl, CO2, CH4)
 * ========================================================================== */
const MOLECULES = {
  H2O: {
    formula: "H₂O",
    name: "Water",
    bondType: "Polar Covalent",
    deltaEN: "1.24 (O 3.44 − H 2.20)",
    geometry: "Bent (~104.5°)",
    summary: "Oxygen shares 1 electron pair with each hydrogen, pulling shared electrons closer (δ⁻ on O, δ⁺ on H).",
  },
  NaCl: {
    formula: "NaCl",
    name: "Sodium Chloride",
    bondType: "Ionic Transfer",
    deltaEN: "2.23 (Cl 3.16 − Na 0.93)",
    geometry: "Electrostatic Ion Pair (Na⁺ Cl⁻)",
    summary: "Sodium transfers its lone outer electron completely to Chlorine — both reach stable full octets and attract.",
  },
  CO2: {
    formula: "CO₂",
    name: "Carbon Dioxide",
    bondType: "Double Covalent (Nonpolar overall)",
    deltaEN: "0.89 per bond · symmetric 180°",
    geometry: "Linear (180°)",
    summary: "Carbon shares TWO pairs of electrons with each oxygen (O=C=O); opposing dipoles cancel cleanly.",
  },
  CH4: {
    formula: "CH₄",
    name: "Methane",
    bondType: "Nonpolar Covalent",
    deltaEN: "0.35 (C 2.55 − H 2.20)",
    geometry: "Tetrahedral (109.5°)",
    summary: "Carbon forms 4 nearly equal single covalent bonds with hydrogen to complete its 8-electron valence shell.",
  },
} as const;

type MolKey = keyof typeof MOLECULES;

export function ChemicalBondingSim({ compact = false }: { compact?: boolean }) {
  const [mol, setMol] = useState<MolKey>("H2O");
  const [bonded, setBonded] = useState(true);
  const info = MOLECULES[mol];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(MOLECULES) as MolKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setMol(k);
                setBonded(true);
              }}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                mol === k ? "border-primary bg-primary/15 font-semibold text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {MOLECULES[k].formula} · {MOLECULES[k].bondType.split(" ")[0]}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setBonded((b) => !b)} className={`${btnGhost} h-8 px-3 text-[11.5px]`}>
          {bonded ? "Separate atoms" : "Form bond"}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
        <svg viewBox="0 0 540 205" className={`w-full ${compact ? "h-[170px]" : "h-[200px]"}`} role="img" aria-label={`Chemical bonding visualization of ${info.name}`}>
          {mol === "NaCl" && (
            <g>
              <motion.g animate={{ x: bonded ? 190 : 120 }} transition={{ type: "spring", stiffness: 120 }}>
                <circle cx="0" cy="102" r="40" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="2.5" />
                <text x="0" y="106" textAnchor="middle" fill="#FEF3C7" fontSize="18" fontWeight="700">
                  Na{bonded ? "⁺" : ""}
                </text>
              </motion.g>
              <motion.g animate={{ x: bonded ? 350 : 420 }} transition={{ type: "spring", stiffness: 120 }}>
                <circle cx="0" cy="102" r="46" fill="rgba(16,185,129,0.22)" stroke="#10B981" strokeWidth="2.5" />
                <text x="0" y="106" textAnchor="middle" fill="#D1FAE5" fontSize="18" fontWeight="700">
                  Cl{bonded ? "⁻" : ""}
                </text>
              </motion.g>
              {/* Transferred electron */}
              <motion.circle
                cy="102"
                r="6.5"
                fill="#38BDF8"
                stroke="#F8FAFC"
                strokeWidth="1.5"
                animate={{ cx: bonded ? 304 : 162 }}
                transition={{ duration: 0.7 }}
              />
              <text x="270" y="34" textAnchor="middle" fill="#7DD3FC" fontSize="10.5" fontFamily="monospace">
                {bonded ? "1 valence e⁻ transferred → electrostatic Na⁺ ↔ Cl⁻ attraction" : "Before transfer: Na (1 valence e⁻) + Cl (7 valence e⁻)"}
              </text>
            </g>
          )}

          {mol === "H2O" && (
            <g>
              <circle cx="270" cy="86" r="36" fill="rgba(244,63,94,0.25)" stroke="#F43F5E" strokeWidth="2.5" />
              <text x="270" y="92" textAnchor="middle" fill="#FFE4E6" fontSize="18" fontWeight="700">O</text>
              <text x="270" y="42" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontFamily="monospace">δ⁻ (2 lone pairs)</text>

              <motion.g animate={{ x: bonded ? 196 : 125, y: bonded ? 142 : 155 }}>
                <circle cx="0" cy="0" r="24" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeWidth="2.5" />
                <text x="0" y="6" textAnchor="middle" fill="#E0F2FE" fontSize="15" fontWeight="700">H</text>
                {bonded && <text x="-30" y="4" fill="#7DD3FC" fontSize="10" fontFamily="monospace">δ⁺</text>}
              </motion.g>
              <motion.g animate={{ x: bonded ? 344 : 415, y: bonded ? 142 : 155 }}>
                <circle cx="0" cy="0" r="24" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeWidth="2.5" />
                <text x="0" y="6" textAnchor="middle" fill="#E0F2FE" fontSize="15" fontWeight="700">H</text>
                {bonded && <text x="30" y="4" fill="#7DD3FC" fontSize="10" fontFamily="monospace">δ⁺</text>}
              </motion.g>
              {bonded && (
                <>
                  <line x1="240" y1="108" x2="215" y2="127" stroke="#A78BFA" strokeWidth="4" strokeLinecap="round" />
                  <line x1="300" y1="108" x2="325" y2="127" stroke="#A78BFA" strokeWidth="4" strokeLinecap="round" />
                  <text x="270" y="160" textAnchor="middle" fill="#C4B5FD" fontSize="10" fontFamily="monospace">Bond angle ≈ 104.5°</text>
                </>
              )}
            </g>
          )}

          {mol === "CO2" && (
            <g>
              <circle cx="270" cy="102" r="32" fill="rgba(139,92,246,0.26)" stroke="#8B5CF6" strokeWidth="2.5" />
              <text x="270" y="108" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="700">C</text>
              <motion.g animate={{ x: bonded ? 156 : 100 }}>
                <circle cx="0" cy="102" r="32" fill="rgba(244,63,94,0.25)" stroke="#F43F5E" strokeWidth="2.5" />
                <text x="0" y="108" textAnchor="middle" fill="#FFE4E6" fontSize="18" fontWeight="700">O</text>
              </motion.g>
              <motion.g animate={{ x: bonded ? 384 : 440 }}>
                <circle cx="0" cy="102" r="32" fill="rgba(244,63,94,0.25)" stroke="#F43F5E" strokeWidth="2.5" />
                <text x="0" y="108" textAnchor="middle" fill="#FFE4E6" fontSize="18" fontWeight="700">O</text>
              </motion.g>
              {bonded && (
                <>
                  <line x1="190" y1="95" x2="236" y2="95" stroke="#38BDF8" strokeWidth="3.5" />
                  <line x1="190" y1="109" x2="236" y2="109" stroke="#38BDF8" strokeWidth="3.5" />
                  <line x1="304" y1="95" x2="350" y2="95" stroke="#38BDF8" strokeWidth="3.5" />
                  <line x1="304" y1="109" x2="350" y2="109" stroke="#38BDF8" strokeWidth="3.5" />
                  <text x="270" y="164" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="monospace">Double covalent bonds · Linear 180°</text>
                </>
              )}
            </g>
          )}

          {mol === "CH4" && (
            <g>
              <circle cx="270" cy="102" r="30" fill="rgba(139,92,246,0.26)" stroke="#8B5CF6" strokeWidth="2.5" />
              <text x="270" y="108" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="700">C</text>
              {[
                { x: 270, y: 34, ox: 270, oy: 18 },
                { x: 270, y: 170, ox: 270, oy: 186 },
                { x: 196, y: 102, ox: 140, oy: 102 },
                { x: 344, y: 102, ox: 400, oy: 102 },
              ].map((pos, i) => (
                <g key={i}>
                  {bonded && <line x1="270" y1="102" x2={pos.x} y2={pos.y} stroke="#A78BFA" strokeWidth="3.5" />}
                  <motion.g animate={{ x: bonded ? pos.x : pos.ox, y: bonded ? pos.y : pos.oy }}>
                    <circle cx="0" cy="0" r="20" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeWidth="2" />
                    <text x="0" y="5" textAnchor="middle" fill="#E0F2FE" fontSize="13" fontWeight="700">H</text>
                  </motion.g>
                </g>
              ))}
            </g>
          )}

          <text x="270" y="194" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            ΔEN: {info.deltaEN} · Geometry: {info.geometry}
          </text>
        </svg>
      </div>

      <div className="rounded-xl border border-primary/25 bg-primary/[0.06] px-3.5 py-2.5 text-[12px]">
        <p className="font-medium text-foreground">
          {info.name} ({info.formula}) · <span className="text-primary">{info.bondType}</span>
        </p>
        <p className="mt-0.5 text-muted-foreground">{info.summary}</p>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. STATES OF MATTER & CHEMICAL EQUATION BALANCER
 * ========================================================================== */
const EQ_PUZZLES = [
  {
    id: "water",
    label: "H₂ + O₂ → H₂O",
    reactants: [{ formula: "H₂", atoms: { H: 2 } }, { formula: "O₂", atoms: { O: 2 } }],
    products: [{ formula: "H₂O", atoms: { H: 2, O: 1 } }],
  },
  {
    id: "rust",
    label: "Fe + O₂ → Fe₂O₃",
    reactants: [{ formula: "Fe", atoms: { Fe: 1 } }, { formula: "O₂", atoms: { O: 2 } }],
    products: [{ formula: "Fe₂O₃", atoms: { Fe: 2, O: 3 } }],
  },
  {
    id: "methane",
    label: "CH₄ + O₂ → CO₂ + H₂O",
    reactants: [{ formula: "CH₄", atoms: { C: 1, H: 4 } }, { formula: "O₂", atoms: { O: 2 } }],
    products: [{ formula: "CO₂", atoms: { C: 1, O: 2 } }, { formula: "H₂O", atoms: { H: 2, O: 1 } }],
  },
] as const;

export function StatesEquationsSim() {
  const [tab, setTab] = useState<"states" | "balance">("states");
  const [tempK, setTempK] = useState(295);
  const [eqIdx, setEqIdx] = useState(0);
  const [coefs, setCoefs] = useState<number[]>([1, 1, 1, 1]);

  const phase = tempK < 273 ? "Solid (Crystal Lattice)" : tempK < 373 ? "Liquid (Sliding Particles)" : "Gas (Rapid Free Collisions)";
  const jitter = tempK < 273 ? 2.5 : tempK < 373 ? 11 : 34;
  const speed = tempK < 273 ? 0.55 : tempK < 373 ? 0.9 : 0.42;

  const puzzle = EQ_PUZZLES[eqIdx];
  const rCount: Record<string, number> = {};
  const pCount: Record<string, number> = {};
  puzzle.reactants.forEach((r, i) => {
    Object.entries(r.atoms).forEach(([el, n]) => {
      rCount[el] = (rCount[el] || 0) + n * (coefs[i] || 1);
    });
  });
  puzzle.products.forEach((p, i) => {
    const ci = puzzle.reactants.length + i;
    Object.entries(p.atoms).forEach(([el, n]) => {
      pCount[el] = (pCount[el] || 0) + n * (coefs[ci] || 1);
    });
  });
  const allEls = Array.from(new Set([...Object.keys(rCount), ...Object.keys(pCount)]));
  const isBalanced = allEls.every((el) => (rCount[el] || 0) === (pCount[el] || 0));

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-xl border border-border bg-secondary/40 p-1">
        <button type="button" onClick={() => setTab("states")} className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "states" ? "bg-primary text-white" : "text-muted-foreground"}`}>
          States of Matter (Kinetic Model)
        </button>
        <button type="button" onClick={() => setTab("balance")} className={`rounded-lg px-3 py-1 text-[11.5px] font-medium ${tab === "balance" ? "bg-primary text-white" : "text-muted-foreground"}`}>
          Interactive Equation Balancer
        </button>
      </div>

      {tab === "states" ? (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0C0E18] p-3">
            <svg viewBox="0 0 540 190" className="h-[185px] w-full" role="img" aria-label="Particle kinetic states of matter simulator">
              <rect x="70" y="24" width="400" height="145" rx="14" fill="rgba(15,23,42,0.8)" stroke="#334155" strokeWidth="2" />
              {Array.from({ length: 18 }).map((_, i) => {
                const col = i % 6;
                const row = Math.floor(i / 6);
                const baseX = tempK < 273 ? 175 + col * 36 : tempK < 373 ? 115 + col * 60 : 105 + ((i * 67) % 330);
                const baseY = tempK < 273 ? 98 + row * 22 : tempK < 373 ? 105 + row * 20 : 48 + ((i * 43) % 100);
                const dx = ((i % 2 === 0 ? 1 : -1) * jitter);
                const dy = ((i % 3 === 0 ? -1 : 1) * jitter * 0.7);
                return (
                  <motion.circle
                    key={`${i}-${phase}`}
                    cx={baseX}
                    cy={baseY}
                    r="8"
                    fill={tempK < 273 ? "#38BDF8" : tempK < 373 ? "#8B5CF6" : "#F43F5E"}
                    animate={{ cx: [baseX - dx, baseX + dx, baseX], cy: [baseY - dy, baseY + dy, baseY] }}
                    transition={{ repeat: Infinity, duration: speed + (i % 4) * 0.08, ease: "easeInOut" }}
                  />
                );
              })}
              <text x="270" y="183" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontFamily="monospace">
                T = {tempK} K ({tempK - 273} °C) · {phase}
              </text>
            </svg>
          </div>
          <label className="block rounded-xl border border-border bg-background/60 p-3 text-[11.5px]">
            <div className="flex justify-between font-mono text-[10px]">
              <span className="text-muted-foreground">Thermal Energy (Temperature K)</span>
              <span className="text-primary">{tempK} K ({tempK - 273} °C)</span>
            </div>
            <input type="range" min={100} max={500} step={5} value={tempK} onChange={(e) => setTempK(Number(e.target.value))} className="mt-2 w-full accent-primary" />
          </label>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {EQ_PUZZLES.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setEqIdx(i);
                    setCoefs([1, 1, 1, 1]);
                  }}
                  className={`rounded-full border px-3 py-1 font-mono text-[11px] ${eqIdx === i ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setCoefs([1, 1, 1, 1])} className={`${btnGhost} h-7 px-2.5 text-[11px]`}>
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-[#0C0E18] p-4">
            <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[15px] text-white">
              {puzzle.reactants.map((r, i) => (
                <div key={r.formula} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-slate-400">+</span>}
                  <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-1">
                    <button type="button" onClick={() => setCoefs((c) => c.map((v, idx) => (idx === i ? Math.max(1, v - 1) : v)))} className="px-1 text-slate-400 hover:text-white">−</button>
                    <span className="w-5 text-center font-bold text-primary">{coefs[i]}</span>
                    <button type="button" onClick={() => setCoefs((c) => c.map((v, idx) => (idx === i ? Math.min(8, v + 1) : v)))} className="px-1 text-slate-400 hover:text-white">+</button>
                    <span className="pl-1 font-semibold">{r.formula}</span>
                  </div>
                </div>
              ))}
              <span className="px-2 text-primary">→</span>
              {puzzle.products.map((p, i) => {
                const ci = puzzle.reactants.length + i;
                return (
                  <div key={p.formula} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-slate-400">+</span>}
                    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-1">
                      <button type="button" onClick={() => setCoefs((c) => c.map((v, idx) => (idx === ci ? Math.max(1, v - 1) : v)))} className="px-1 text-slate-400 hover:text-white">−</button>
                      <span className="w-5 text-center font-bold text-emerald-400">{coefs[ci]}</span>
                      <button type="button" onClick={() => setCoefs((c) => c.map((v, idx) => (idx === ci ? Math.min(8, v + 1) : v)))} className="px-1 text-slate-400 hover:text-white">+</button>
                      <span className="pl-1 font-semibold">{p.formula}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {allEls.map((el) => {
                const l = rCount[el] || 0;
                const r = pCount[el] || 0;
                const eq = l === r;
                return (
                  <div key={el} className={`rounded-xl border px-3 py-2 text-center font-mono text-[11.5px] ${eq ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400" : "border-amber-500/40 bg-amber-500/10 text-amber-300"}`}>
                    {el}: Left {l} {eq ? "=" : "≠"} Right {r}
                  </div>
                );
              })}
            </div>
          </div>

          {isBalanced && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-[12px] text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Balanced! Conservation of mass holds for every element.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
