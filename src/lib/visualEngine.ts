export type VisualFormat =
  | "simulation"
  | "diagram"
  | "3d_model"
  | "builder"
  | "algorithm"
  | "graph"
  | "flowchart"
  | "timeline"
  | "comparison";

export type VisualLabCategory =
  | "physics"
  | "chemistry"
  | "biology"
  | "mathematics"
  | "geography"
  | "computer_science";

export type VisualTemplateId =
  | "photosynthesis"
  | "human_heart"
  | "dna_replication"
  | "newtons_laws"
  | "electric_circuits"
  | "electric_motor"
  | "waves_optics"
  | "atom_builder"
  | "chemical_bonding"
  | "states_equations"
  | "quadratic_explorer"
  | "trig_unit_circle"
  | "probability_fractions"
  | "solar_system"
  | "water_cycle"
  | "sorting_algorithms"
  | "logic_gates"
  | "structured_visual";

export interface VisualHotspot {
  id: string;
  label: string;
  shortNote: string;
  role?: string;
}

export interface VisualFlowNode {
  id: string;
  title: string;
  caption: string;
  badge?: string;
}

export interface VisualStepProof {
  step: number;
  label: string;
  expression: string;
  why: string;
  highlight?: "neutral" | "key" | "caution";
}

export interface VisualComparisonRow {
  feature: string;
  left: string;
  right: string;
}

export interface VisualQuizPrompt {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
}

export interface VisualPathStage {
  key: "discover" | "explore" | "experiment" | "understand" | "apply" | "master";
  label: string;
  goal: string;
  prompt: string;
}

export interface VisualLessonSpec {
  id: string;
  templateId: VisualTemplateId;
  category: VisualLabCategory;
  subject: string;
  concept: string;
  title: string;
  format: VisualFormat;
  oneLineHook: string;
  modelNote: string;
  flagship?: boolean;
  source: "sample" | "live_ai";
  hotspots: VisualHotspot[];
  flowSteps?: VisualFlowNode[];
  stepProof?: VisualStepProof[];
  comparison?: {
    leftTitle: string;
    rightTitle: string;
    rows: VisualComparisonRow[];
  };
  realWorldApps: string[];
  guidedPrompts: string[];
  miniChallenge: VisualQuizPrompt;
}

export interface VisualStepDiff {
  stepLabel: string;
  studentValue: string;
  correctValue: string;
  status: "correct" | "error" | "missing";
  note: string;
}

export interface VisualFeedbackResult {
  score: number;
  verdict: "mastered" | "almost" | "misconception" | "needs_review";
  headline: string;
  shortTakeaway: string;
  stepDiffs: VisualStepDiff[];
  nextActionLabel?: string;
  source: "sample" | "live_ai";
}

export const LAB_CATEGORIES: ReadonlyArray<{
  id: VisualLabCategory;
  label: string;
  subject: string;
  tagline: string;
}> = [
  { id: "physics", label: "Physics Lab", subject: "Physics", tagline: "Forces, circuits, motors, waves & optics" },
  { id: "chemistry", label: "Chemistry Lab", subject: "Chemistry", tagline: "Atoms, bonding, equations & particle states" },
  { id: "biology", label: "Biology Lab", subject: "Biology", tagline: "Photosynthesis, human heart & DNA replication" },
  { id: "mathematics", label: "Mathematics Lab", subject: "Mathematics", tagline: "Quadratics, trigonometry & probability" },
  { id: "geography", label: "Geography & Space", subject: "Geography", tagline: "3D Solar System, water cycle & plate tectonics" },
  { id: "computer_science", label: "Computer Science Lab", subject: "Computer Science", tagline: "Sorting algorithms, logic gates & binary" },
];

export const VISUAL_CATALOG: VisualLessonSpec[] = [
  {
    id: "vis-photosynthesis",
    templateId: "photosynthesis",
    category: "biology",
    subject: "Biology",
    concept: "Photosynthesis",
    title: "Interactive Photosynthesis Plant",
    format: "simulation",
    oneLineHook: "Tune sunlight, CO₂, and water — watch energy transform into glucose and O₂ live.",
    modelNote: "Simplified Blackman limiting-factor model illustrating overall equation 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂.",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "chloroplast", label: "Leaf Chloroplasts", shortNote: "Chlorophyll absorbs light to split H₂O in thylakoids, releasing O₂ and energizing ATP + NADPH." },
      { id: "xylem", label: "Roots & Xylem", shortNote: "Transpiration pulls H₂O upward from soil to mesophyll cells to supply electrons for Photosystem II." },
      { id: "stomata", label: "Leaf Stomata", shortNote: "Microscopic pores open to admit CO₂ for the Calvin Cycle while regulating water vapor loss." },
      { id: "calvin", label: "Calvin Cycle (Stroma)", shortNote: "Uses ATP + NADPH to fix CO₂ into G3P sugars — not dependent on photons directly, only their products." },
    ],
    realWorldApps: [
      "Greenhouse growers enrich CO₂ and control PAR lighting to lift the limiting factor.",
      "Deforestation directly lowers global carbon sinks that lock atmospheric CO₂ into biomass.",
    ],
    guidedPrompts: [
      "Drop Water to 10% while Sunlight is 100% — notice why oxygen stops rising.",
      "Click the Thylakoid vs Stroma hotspots to separate where O₂ is released vs where glucose forms.",
    ],
    miniChallenge: {
      prompt: "Where do the oxygen (O₂) molecules released during photosynthesis originate?",
      options: [
        "From splitting water (H₂O) during light reactions",
        "Directly from breaking apart carbon dioxide (CO₂)",
        "From glucose molecules diffusing out of stomata",
        "From soil minerals absorbed by roots",
      ],
      correctIndex: 0,
      explanation: "Isotope-tracing (¹⁸O) confirms O₂ gas comes exclusively from photolysis of H₂O at Photosystem II.",
      hint: "Click the Leaf Chloroplasts hotspot and check what supplies replacement electrons.",
    },
  },
  {
    id: "vis-human-heart",
    templateId: "human_heart",
    category: "biology",
    subject: "Biology",
    concept: "Human Heart & Circulation",
    title: "Animated Four-Chamber Human Heart",
    format: "diagram",
    oneLineHook: "Adjust heart rate (BPM), watch dual-loop blood flow beat in sync, and inspect every chamber.",
    modelNote: "Schematic double-circulation model assuming constant stroke volume (70 mL) for Cardiac Output = HR × SV.",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "ra", label: "Right Atrium", shortNote: "Receives oxygen-poor blood from the body via the vena cava and pushes it through the tricuspid valve." },
      { id: "rv", label: "Right Ventricle", shortNote: "Pumps oxygen-poor blood via the pulmonary artery to the lungs for gas exchange." },
      { id: "la", label: "Left Atrium", shortNote: "Receives fresh oxygen-rich blood returning from the lungs via pulmonary veins." },
      { id: "lv", label: "Left Ventricle", shortNote: "Thickest muscular wall — generates high pressure to pump blood through the aorta to the whole body." },
    ],
    realWorldApps: [
      "Endurance training increases stroke volume so athletes sustain higher cardiac output at lower resting BPM.",
      "Septal defects mix oxygenated and deoxygenated loops, lowering arterial oxygen delivery.",
    ],
    guidedPrompts: [
      "Slide BPM from 65 (resting) to 150 (sprinting) and watch cardiac output (L/min) climb.",
      "Click Left Ventricle vs Right Ventricle to compare why the left muscular wall is thicker.",
    ],
    miniChallenge: {
      prompt: "Which vessel carries oxygen-POOR blood away from the heart toward the lungs?",
      options: ["Aorta", "Pulmonary artery", "Pulmonary vein", "Superior vena cava"],
      correctIndex: 1,
      explanation: "Arteries always carry blood away from the heart; the pulmonary artery is the key artery carrying deoxygenated blood.",
      hint: "Trace the blue stream leaving the Right Ventricle.",
    },
  },
  {
    id: "vis-newtons-laws",
    templateId: "newtons_laws",
    category: "physics",
    subject: "Physics",
    concept: "Newton's Laws & Gravity",
    title: "Force, Friction & Gravity Simulator",
    format: "simulation",
    oneLineHook: "Push a block with real F = ma physics, vary friction & mass, or drop objects across planets.",
    modelNote: "1D classical rigid-body model with constant kinetic friction f_k = μN and vacuum free-fall y = ½gt².",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "fnet", label: "Net Force (F_net)", shortNote: "Only unbalanced force causes acceleration (a = F_net / m). Zero net force means constant velocity." },
      { id: "friction", label: "Friction (μN)", shortNote: "Opposes relative motion across surfaces; set μ = 0 to verify inertia on frictionless ice." },
      { id: "gravity", label: "Planetary Gravity (g)", shortNote: "In vacuum, mass cancels out in ma = mg, so a feather and hammer accelerate at identical g." },
    ],
    realWorldApps: [
      "Spacecraft coast at thousands of km/h with engines off because zero net force preserves velocity.",
      "Anti-lock brakes prevent skidding to keep static friction higher than kinetic friction.",
    ],
    guidedPrompts: [
      "Set Applied Force = Friction Force while moving — observe velocity stays constant (a = 0)!",
      "Switch to Gravity Drop tab and drop two different masses on Earth vs the Moon.",
    ],
    miniChallenge: {
      prompt: "A 4 kg crate slides across frictionless ice (μ = 0) at 6 m/s with 0 N applied force. What happens next?",
      options: [
        "It keeps moving at a constant 6 m/s indefinitely",
        "It slows down steadily because no force pushes it forward",
        "It accelerates because its mass creates momentum",
        "It stops immediately once the push ends",
      ],
      correctIndex: 0,
      explanation: "By Newton's 1st & 2nd Laws, F_net = 0 ⇒ a = 0, so velocity stays unchanged at 6 m/s.",
      hint: "Set Friction μ = 0 in the simulator, give a push, then drag Applied Force back to 0 N.",
    },
  },
  {
    id: "vis-electric-circuits",
    templateId: "electric_circuits",
    category: "physics",
    subject: "Physics",
    concept: "Electric Circuits & Ohm's Law",
    title: "Interactive Circuit Workbench",
    format: "simulation",
    oneLineHook: "Switch between series & parallel, dial voltage & resistance, and watch live current & bulb power.",
    modelNote: "Ideal DC circuit model with negligible wire/battery internal resistance: I = V / R_eq and P = I²R.",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "battery", label: "Voltage Source (V)", shortNote: "Creates electric potential difference (energy per coulomb) that drives charge around the closed loop." },
      { id: "resistors", label: "Series vs Parallel", shortNote: "Series sums R_eq = R₁ + R₂; parallel provides multiple paths so 1/R_eq = 1/R₁ + 1/R₂ lowers total R." },
      { id: "switch", label: "Circuit Switch", shortNote: "Opening the loop breaks the continuous conductive path so current drops instantaneously to 0 A." },
    ],
    realWorldApps: [
      "Household outlets are wired in parallel so unplugging one lamp never shuts off the entire room.",
      "Circuit breakers trip when parallel appliances draw total current exceeding safe wire ratings.",
    ],
    guidedPrompts: [
      "Toggle from Series to Parallel at 12 V — watch total current surge and both bulbs brighten.",
      "Double R₁ while in Series and observe how current drops everywhere in the loop equally.",
    ],
    miniChallenge: {
      prompt: "Two identical 6 Ω bulbs are connected to a 12 V battery in PARALLEL. What is the total current from the battery?",
      options: ["1.0 A", "2.0 A", "4.0 A", "0.5 A"],
      correctIndex: 2,
      explanation: "In parallel, R_eq = (6 × 6) / (6 + 6) = 3 Ω, so total current I = 12 V / 3 Ω = 4.0 A (2 A per branch).",
      hint: "Set Voltage = 12 V, R₁ = 6 Ω, R₂ = 6 Ω, and switch topology to Parallel.",
    },
  },
  {
    id: "vis-electric-motor",
    templateId: "electric_motor",
    category: "physics",
    subject: "Physics",
    concept: "Electric Motor & Electromagnetism",
    title: "Animated DC Electric Motor",
    format: "simulation",
    oneLineHook: "See magnetic field lines, Lorentz force arrows, and the split-ring commutator spin the coil.",
    modelNote: "Idealized single-loop DC motor demonstrating Fleming's Left-Hand Rule (F = I L × B) and commutation.",
    source: "sample",
    hotspots: [
      { id: "stator", label: "Stator Magnets (N → S)", shortNote: "Establish a steady external magnetic field B pointing from North pole to South pole." },
      { id: "armature", label: "Current-Carrying Coil", shortNote: "Opposite coil sides carry opposite currents, generating opposing Lorentz forces that create torque." },
      { id: "commutator", label: "Split-Ring Commutator", shortNote: "Reverses coil current every 180° so torque always pushes rotation in the same direction." },
      { id: "brushes", label: "Carbon Brushes", shortNote: "Maintain sliding electrical contact between stationary battery terminals and the spinning commutator." },
    ],
    realWorldApps: [
      "Electric vehicles scale this exact Lorentz torque principle with multi-phase brushless stators.",
      "Spinning the same motor mechanically reverses it into a generator producing induced EMF.",
    ],
    guidedPrompts: [
      "Click 'Reverse Polarity' and watch the rotation direction flip instantly.",
      "Pause right at 90° and click the Split-Ring Commutator to see why current must reverse.",
    ],
    miniChallenge: {
      prompt: "Without a split-ring commutator, what would happen to a DC motor's coil after rotating half a turn?",
      options: [
        "Torque would reverse and rock the coil back and forth instead of spinning continuously",
        "It would spin twice as fast",
        "The magnets would lose their magnetic field",
        "Current would automatically turn into alternating current",
      ],
      correctIndex: 0,
      explanation: "After 180° the wire sides swap places; without flipping current, Lorentz forces push backward.",
      hint: "Watch the red/blue current arrows flip every half-turn in the motor animation.",
    },
  },
  {
    id: "vis-waves-optics",
    templateId: "waves_optics",
    category: "physics",
    subject: "Physics",
    concept: "Waves, Frequency & Refraction",
    title: "Wave Mechanics & Snell's Law Optics",
    format: "simulation",
    oneLineHook: "Sculpt transverse waves (v = fλ) or bend laser beams across Air, Water, Glass, and Diamond.",
    modelNote: "Ideal sinusoidal traveling wave y = A sin(kx − ωt) and monochromatic Snell's Law n₁ sin θ₁ = n₂ sin θ₂.",
    source: "sample",
    hotspots: [
      { id: "wavelength", label: "Wavelength (λ = v/f)", shortNote: "At fixed wave speed, increasing frequency compresses crests closer together proportionally." },
      { id: "amplitude", label: "Amplitude (A)", shortNote: "Controls wave energy (E ∝ A²) without changing frequency or wave speed." },
      { id: "refraction", label: "Snell's Law Bending", shortNote: "Light slows down entering higher-index media (n₂ > n₁), bending toward the normal." },
    ],
    realWorldApps: [
      "Optical fibers exploit total internal reflection when light hits a lower-index boundary past the critical angle.",
      "Noise-canceling headphones inject an inverted phase wave to destructively cancel cabin noise.",
    ],
    guidedPrompts: [
      "Double Frequency while keeping Speed fixed — confirm Wavelength halves.",
      "Switch to Optics tab and aim light from Diamond (n=2.42) to Air (n=1.00) past 25° to trigger Total Internal Reflection!",
    ],
    miniChallenge: {
      prompt: "If a wave travels at 300 m/s and its frequency triples, what happens to its wavelength?",
      options: ["Divides by 3", "Triples", "Stays constant", "Drops to zero"],
      correctIndex: 0,
      explanation: "Since λ = v / f and v is unchanged, tripling f makes λ one-third as long.",
      hint: "Increase frequency in the Wave Lab and watch the live λ readout.",
    },
  },
  {
    id: "vis-quadratic",
    templateId: "quadratic_explorer",
    category: "mathematics",
    subject: "Mathematics",
    concept: "Quadratic Equations",
    title: "Interactive Quadratic & Discriminant Lab",
    format: "graph",
    oneLineHook: "Drag a, b, and c — watch the parabola, vertex, axis of symmetry, and roots transform live.",
    modelNote: "Exact real-plane graph of f(x) = ax² + bx + c with discriminant Δ = b² − 4ac and vertex h = −b / 2a.",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "a", label: "Leading Coefficient (a)", shortNote: "Controls opening direction (up if a > 0, down if a < 0) and vertical stretch." },
      { id: "vertex", label: "Vertex (h, k)", shortNote: "Exact turning point at x = −b/(2a); shifting c lifts or drops the entire curve vertically." },
      { id: "discriminant", label: "Discriminant (b² − 4ac)", shortNote: "Positive → 2 real roots; Zero → 1 tangent root; Negative → parabola never crosses the x-axis." },
    ],
    realWorldApps: [
      "Projectile arcs under constant gravity follow downward parabolas (a < 0) whose vertex gives max height.",
      "Satellite dishes use parabolic reflectors so incoming parallel rays converge at one focal point.",
    ],
    guidedPrompts: [
      "Slide c upward on y = x² − 4x + c until Δ hits 0 — see the two roots merge into one tangent point.",
      "Flip a from +1 to −1 to watch the minimum become a maximum.",
    ],
    miniChallenge: {
      prompt: "For y = x² − 4x + 5, the discriminant Δ = (−4)² − 4(1)(5) = −4. What does this look like on the graph?",
      options: [
        "The parabola opens upward and stays entirely above the x-axis (0 real x-intercepts)",
        "The parabola touches the x-axis at exactly one point",
        "The parabola opens downward with two negative roots",
        "The graph becomes a straight line",
      ],
      correctIndex: 0,
      explanation: "With a = 1 > 0 and Δ < 0, the vertex sits at (2, 1) above the x-axis, so there are no real roots.",
      hint: "Set a = 1, b = -4, c = 5 in the explorer and inspect the roots readout.",
    },
  },
  {
    id: "vis-trig",
    templateId: "trig_unit_circle",
    category: "mathematics",
    subject: "Mathematics",
    concept: "Trigonometry & Unit Circle",
    title: "Interactive Unit Circle & Sine Wave",
    format: "graph",
    oneLineHook: "Sweep angle θ around the unit circle and watch sin θ, cos θ, and the sine wave unfold simultaneously.",
    modelNote: "Exact unit circle x = cos θ, y = sin θ (radius r = 1) synchronized with a 0°–360° wave trace.",
    source: "sample",
    hotspots: [
      { id: "sin", label: "Sine (Vertical Height)", shortNote: "The y-coordinate of the point on the unit circle; peaks at +1 at 90° and troughs at −1 at 270°." },
      { id: "cos", label: "Cosine (Horizontal Span)", shortNote: "The x-coordinate on the unit circle; equals +1 at 0° and turns negative in Quadrants II & III." },
      { id: "identity", label: "Pythagorean Identity", shortNote: "Because the radius is always 1, cos²θ + sin²θ = 1 holds for every angle θ." },
    ],
    realWorldApps: [
      "Game engines rotate 3D cameras and characters using sine and cosine rotation matrices.",
      "Alternating current (AC) electrical grids oscillate sinusoidally 50 or 60 times per second.",
    ],
    guidedPrompts: [
      "Move θ to 150° — verify sin θ stays positive while cos θ turns negative.",
      "Hit Animate and watch the vertical segment trace out the live sine wave!",
    ],
    miniChallenge: {
      prompt: "At θ = 180°, what are the exact values of (cos θ, sin θ)?",
      options: ["(−1, 0)", "(0, −1)", "(1, 0)", "(0, 1)"],
      correctIndex: 0,
      explanation: "At 180°, the unit circle point lies directly on the negative x-axis at (−1, 0).",
      hint: "Slide θ to 180° and read the horizontal (cos) and vertical (sin) segments.",
    },
  },
  {
    id: "vis-prob-frac",
    templateId: "probability_fractions",
    category: "mathematics",
    subject: "Mathematics",
    concept: "Probability & Visual Fractions",
    title: "Monte Carlo Probability & Fraction Studio",
    format: "simulation",
    oneLineHook: "Roll 1, 20, or 200 dice live to watch empirical frequencies converge to theory — or slice interactive fractions.",
    modelNote: "Pseudorandom independent uniform trials illustrating the Law of Large Numbers.",
    source: "sample",
    hotspots: [
      { id: "lln", label: "Law of Large Numbers", shortNote: "Small samples look noisy, but as trial count grows, empirical bars hug the theoretical bell curve." },
      { id: "fractions", label: "Equivalent Fractions", shortNote: "Dividing numerator & denominator slices finer pieces while preserving identical shaded area." },
    ],
    realWorldApps: [
      "Insurance actuaries and A/B testing engineers compute minimum sample sizes so noise doesn't fool decisions.",
    ],
    guidedPrompts: [
      "Roll 10 two-dice sums first, then click '+100 Rolls' twice and watch 7 emerge as the peak.",
    ],
    miniChallenge: {
      prompt: "When rolling two fair six-sided dice, why is a sum of 7 six times more likely than a sum of 2?",
      options: [
        "There are 6 ordered pairs summing to 7, compared to only 1 pair (1+1) summing to 2",
        "Dice naturally favor middle numbers physically",
        "7 is a prime number",
        "Only after 100 rolls does 7 become more likely",
      ],
      correctIndex: 0,
      explanation: "Six of the 36 equally likely outcomes sum to 7 ((1,6)..(6,1)) vs only (1,1) for 2.",
      hint: "Compare the purple theoretical dashed markers for sum 2 and sum 7.",
    },
  },
  {
    id: "vis-chemical-bonding",
    templateId: "chemical_bonding",
    category: "chemistry",
    subject: "Chemistry",
    concept: "Chemical Bonding & Molecules",
    title: "Interactive Chemical Bonding Studio",
    format: "builder",
    oneLineHook: "Switch between H₂O, NaCl, CO₂, and CH₄ — watch valence electrons transfer or share to fill octets.",
    modelNote: "Lewis valence-shell octet model with Pauling electronegativity difference ΔEN bond classification.",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "ionic", label: "Ionic Transfer (NaCl)", shortNote: "Large ΔEN (2.23) causes Na to donate its 3s¹ electron to Cl, forming electrostatic Na⁺ / Cl⁻ ions." },
      { id: "polar", label: "Polar Covalent (H₂O)", shortNote: "Oxygen shares electrons unequally (ΔEN = 1.24) and its two lone pairs bend the molecule to ~104.5°." },
      { id: "double", label: "Double Covalent (CO₂)", shortNote: "Carbon shares two pairs of electrons with each oxygen, creating a symmetric linear O=C=O molecule." },
    ],
    realWorldApps: [
      "Water's bent polarity creates hydrogen bonds that make ice float and let water dissolve salts.",
      "Ionic crystal lattices explain why table salt has an 801 °C melting point and conducts when dissolved.",
    ],
    guidedPrompts: [
      "Compare NaCl (Ionic) vs H₂O (Polar Covalent) and inspect ΔEN and the electron motion animation.",
      "Inspect CO₂ — notice polar C=O bonds cancel out geometrically because the molecule is linear!",
    ],
    miniChallenge: {
      prompt: "Why does sodium chloride (NaCl) form an ionic bond rather than sharing electrons evenly?",
      options: [
        "Chlorine's much higher electronegativity pulls Na's single valence electron completely, creating Na⁺ and Cl⁻",
        "Sodium has 7 valence electrons it wants to share",
        "Chlorine cannot participate in covalent bonds",
        "Both atoms already have full outer shells",
      ],
      correctIndex: 0,
      explanation: "Na (EN 0.93) easily loses 1 electron to reach Ne's octet while Cl (EN 3.16) gains 1 electron.",
      hint: "Select NaCl in the Bonding Studio and trigger the electron-transfer animation.",
    },
  },
  {
    id: "vis-atom-builder",
    templateId: "atom_builder",
    category: "chemistry",
    subject: "Chemistry",
    concept: "Atomic Structure & Periodic Table",
    title: "Interactive Atom Builder & Shell Visualizer",
    format: "builder",
    oneLineHook: "Add protons, neutrons, and electrons — identify elements, net charge, isotopes, and Bohr shells live.",
    modelNote: "Bohr shell filling visualization (2, 8, 8) for elements Z = 1–18 with light-element N/Z stability guide.",
    source: "sample",
    hotspots: [
      { id: "protons", label: "Protons (Atomic # Z)", shortNote: "Protons alone define the element's identity on the periodic table." },
      { id: "neutrons", label: "Neutrons (Isotopes)", shortNote: "Add nuclear binding stability without changing charge or element name." },
      { id: "electrons", label: "Valence Electrons", shortNote: "Outer-shell electrons determine chemical reactivity and net ion charge (Z − e⁻)." },
    ],
    realWorldApps: [
      "Carbon-14 dating measures the decay of unstable 8-neutron carbon isotopes in ancient artifacts.",
    ],
    guidedPrompts: [
      "Build Carbon (6p, 6n, 6e), then remove 1 electron — observe it stays Carbon but becomes a C⁺ ion!",
      "Add 1 proton to turn Carbon into Nitrogen immediately.",
    ],
    miniChallenge: {
      prompt: "An atom has 8 protons, 9 neutrons, and 10 electrons. What is it?",
      options: ["Oxygen ion (O²⁻)", "Fluorine atom", "Neon atom", "Oxygen ion (O²⁺)"],
      correctIndex: 0,
      explanation: "8 protons always means Oxygen; 8 − 10 = −2 gives the oxide ion O²⁻.",
      hint: "Dial Protons = 8, Neutrons = 9, Electrons = 10 in the Atom Builder.",
    },
  },
  {
    id: "vis-states-equations",
    templateId: "states_equations",
    category: "chemistry",
    subject: "Chemistry",
    concept: "States of Matter & Equation Balancing",
    title: "Particle Kinetics & Reaction Balancer",
    format: "simulation",
    oneLineHook: "Heat particles from solid crystal to gas plasma — and balance real chemical equations with live atom scales.",
    modelNote: "2D qualitative kinetic-molecular particle simulator (KE ∝ T) and exact stoichiometric atom conservation.",
    source: "sample",
    hotspots: [
      { id: "kinetic", label: "Temperature & Kinetic Energy", shortNote: "Heating increases average particle speed until thermal energy overcomes intermolecular attractions." },
      { id: "conservation", label: "Conservation of Mass", shortNote: "Coefficients scale whole molecules; never alter subscripts or you change the substance itself." },
    ],
    realWorldApps: [
      "Rocket engineers compute exact stoichiometric fuel-to-oxidizer ratios so zero unburnt mass is wasted.",
    ],
    guidedPrompts: [
      "Drag Temperature from 120 K (Solid) past 273 K (Liquid) to 420 K (Gas) and watch particle spacing.",
      "Switch to Balance Equations and balance Fe + O₂ → Fe₂O₃ until both atom pans level out.",
    ],
    miniChallenge: {
      prompt: "When balancing H₂ + O₂ → H₂O, why must you write 2H₂O instead of changing the formula to H₂O₂?",
      options: [
        "Changing subscripts creates hydrogen peroxide — a completely different chemical compound",
        "Subscripts can never be even numbers",
        "Coefficients only apply to gases",
        "Water molecules always travel in pairs",
      ],
      correctIndex: 0,
      explanation: "Subscripts define molecular composition; coefficients only adjust how many molecules participate.",
      hint: "Try balancing 2H₂ + 1O₂ → 2H₂O in the Equation Balancer tab.",
    },
  },
  {
    id: "vis-dna",
    templateId: "dna_replication",
    category: "biology",
    subject: "Biology",
    concept: "DNA Replication",
    title: "Interactive DNA Replication Fork",
    format: "builder",
    oneLineHook: "Unzip the double helix and match complementary bases (A–T, C–G) to synthesize a new strand.",
    modelNote: "Semiconservative base-pairing model illustrating Helicase unwinding and DNA Polymerase 5'→3' synthesis.",
    source: "sample",
    hotspots: [
      { id: "helicase", label: "Helicase Enzyme", shortNote: "Breaks hydrogen bonds between complementary bases to open the replication fork." },
      { id: "pairing", label: "Chargaff Base Pairing", shortNote: "Adenine always pairs with Thymine (2 H-bonds); Cytosine always pairs with Guanine (3 H-bonds)." },
      { id: "semiconservative", label: "Semiconservative Copies", shortNote: "Each finished helix keeps one original template strand paired with one newly built strand." },
    ],
    realWorldApps: [
      "PCR machines mimic DNA unzipping and polymerase copying to amplify tiny viral or forensic DNA samples.",
    ],
    guidedPrompts: [
      "Click the matching nucleotide buttons to complete the exposed template strand without a mismatch.",
    ],
    miniChallenge: {
      prompt: "If a DNA template segment reads 3'-A T G C C A-5', what is the complementary newly synthesized strand?",
      options: ["5'-T A C G G T-3'", "5'-U A C G G U-3'", "5'-A T G C C A-3'", "5'-G C A T T G-3'"],
      correctIndex: 0,
      explanation: "In DNA replication, A pairs with T and G pairs with C (Uracil is used in RNA, not DNA).",
      hint: "Complete the first 6 base pairs in the replication fork.",
    },
  },
  {
    id: "vis-solar-system",
    templateId: "solar_system",
    category: "geography",
    subject: "Geography",
    concept: "The Solar System & Orbits",
    title: "Interactive 3D / 2D Solar System",
    format: "3d_model",
    oneLineHook: "Orbit a live Three.js Solar System (with 2D mobile mode), adjust orbital speed, and compare planets.",
    modelNote: "Distances and planet radii are log-compressed so all 8 planets fit on screen; angular speeds reflect Kepler ordering (inner planets orbit faster).",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "kepler", label: "Orbital Speed vs Distance", shortNote: "Stronger solar gravity near the Sun makes Mercury complete an orbit in 88 days vs Neptune's 165 years." },
      { id: "rotation", label: "Rotation vs Revolution", shortNote: "Rotation (spinning on axis) creates day/night; revolution (orbiting the Sun) creates the year." },
      { id: "gravity", label: "Surface Gravity & Size", shortNote: "Compare rocky inner planets against gas/ice giants in the live side-by-side size scale." },
    ],
    realWorldApps: [
      "Mission planners use Hohmann transfer orbits to launch Mars probes when Earth and Mars align.",
    ],
    guidedPrompts: [
      "Click Mercury, Earth, and Jupiter — compare orbital period, surface gravity, and relative diameter.",
      "Boost orbital speed to 4× and watch inner planets lap outer planets continuously.",
    ],
    miniChallenge: {
      prompt: "Why does Venus take 225 Earth days to orbit the Sun while Mars takes 687 Earth days?",
      options: [
        "Venus orbits closer to the Sun where gravitational pull is stronger and orbital distance is shorter",
        "Venus has a smaller mass so it gets pushed faster",
        "Mars rotates slower on its axis",
        "Solar wind slows Mars down",
      ],
      correctIndex: 0,
      explanation: "By Kepler's 3rd Law (T² ∝ r³), planets at larger orbital radii move slower along longer paths.",
      hint: "Click Venus and Mars in the Solar System explorer and compare their AU distance and orbital speed.",
    },
  },
  {
    id: "vis-water-cycle",
    templateId: "water_cycle",
    category: "geography",
    subject: "Geography",
    concept: "Water Cycle & Plate Tectonics",
    title: "Interactive Water Cycle & Earth Plates",
    format: "diagram",
    oneLineHook: "Click Evaporation, Condensation, Precipitation & Collection, warm the sun, or shift tectonic boundaries.",
    modelNote: "Closed-loop hydrologic cycle schematic paired with 3 primary lithospheric plate boundary kinematics.",
    source: "sample",
    hotspots: [
      { id: "evaporation", label: "Evaporation", shortNote: "Solar energy heats surface water into rising invisible water vapor." },
      { id: "condensation", label: "Condensation", shortNote: "Rising vapor cools at altitude and condenses around aerosols into clouds." },
      { id: "precipitation", label: "Precipitation", shortNote: "Droplets coalesce until gravity pulls them down as rain, sleet, or snow." },
      { id: "collection", label: "Runoff & Collection", shortNote: "Gravity returns water via rivers and aquifers back to oceans, closing the loop." },
    ],
    realWorldApps: [
      "Warmer oceans accelerate evaporation (~7% more moisture per °C), intensifying extreme rainfall storms.",
    ],
    guidedPrompts: [
      "Increase Solar Energy from 20% to 95% and watch evaporation arrows & rainfall intensify.",
      "Switch to Tectonic Plates tab to compare Convergent mountains, Divergent rifts, and Transform faults.",
    ],
    miniChallenge: {
      prompt: "What directly causes water vapor to form visible clouds high in the troposphere?",
      options: [
        "Cooling as air rises causes vapor to condense into tiny liquid droplets or ice crystals",
        "Sunlight boils water droplets into steam",
        "Ocean salt lifts upward into the sky",
        "Gravity pulls clouds together from space",
      ],
      correctIndex: 0,
      explanation: "Cooler high-altitude air holds less water vapor, triggering condensation into cloud droplets.",
      hint: "Click the Condensation cloud hotspot in the Water Cycle diagram.",
    },
  },
  {
    id: "vis-sorting",
    templateId: "sorting_algorithms",
    category: "computer_science",
    subject: "Computer Science",
    concept: "Sorting Algorithms",
    title: "Live Sorting Algorithm Visualizer",
    format: "algorithm",
    oneLineHook: "Step through Bubble, Insertion, Selection, and Quick Sort live — inspect every comparison and swap.",
    modelNote: "Exact deterministic execution traces of each algorithm on the displayed array, counting real comparisons & swaps.",
    flagship: true,
    source: "sample",
    hotspots: [
      { id: "bubble", label: "Bubble Sort · O(n²)", shortNote: "Repeatedly compares adjacent pairs, bubbling the largest unsorted element to the right each pass." },
      { id: "insertion", label: "Insertion Sort · O(n²) / O(n) nearly sorted", shortNote: "Inserts each new element into its exact slot in the sorted left prefix — super fast on nearly sorted data." },
      { id: "quick", label: "Quick Sort · O(n log n) avg", shortNote: "Partitions elements around a pivot into smaller-left and larger-right subarrays recursively." },
    ],
    realWorldApps: [
      "Python's Timsort blends Insertion Sort (for small runs) with Merge Sort to sort real-world datasets quickly.",
    ],
    guidedPrompts: [
      "Click 'Step' manually on Bubble Sort to trace 3 adjacent comparisons, then switch to Quick Sort on the same size!",
      "Compare total comparisons between Bubble Sort and Quick Sort on 16 bars.",
    ],
    miniChallenge: {
      prompt: "Why does Quick Sort typically outperform Bubble Sort dramatically on 10,000 items?",
      options: [
        "Partitioning splits the problem logarithmically (~n log n) instead of comparing every pair (~n²)",
        "Quick Sort never compares elements",
        "Bubble Sort only works on numbers below 100",
        "Quick Sort skips half of the elements",
      ],
      correctIndex: 0,
      explanation: "Divide-and-conquer partitioning shrinks subproblem sizes rapidly (~133,000 ops vs ~50,000,000 ops).",
      hint: "Run Quick Sort and Bubble Sort in the visualizer and compare their Comparison counters.",
    },
  },
  {
    id: "vis-logic-gates",
    templateId: "logic_gates",
    category: "computer_science",
    subject: "Computer Science",
    concept: "Logic Gates & Binary Numbers",
    title: "Interactive Logic Gate & 8-Bit Binary Lab",
    format: "builder",
    oneLineHook: "Flip binary inputs through AND, OR, XOR, NAND & NOT gates — and construct any 8-bit integer visually.",
    modelNote: "Exact Boolean algebra gates and unsigned 8-bit positional binary (powers of 2 from 128 down to 1).",
    source: "sample",
    hotspots: [
      { id: "xor", label: "XOR Gate", shortNote: "Outputs 1 only when inputs differ — the exact building block of binary addition (Half Adder)." },
      { id: "nand", label: "NAND Gate (Universal)", shortNote: "Any digital circuit — even a full CPU — can be constructed exclusively from NAND gates." },
      { id: "binary", label: "Positional Powers of 2", shortNote: "Each bit flips a power of two (128, 64, 32, 16, 8, 4, 2, 1) on or off." },
    ],
    realWorldApps: [
      "Modern CPUs pack billions of transistor logic gates switching billions of times per second.",
    ],
    guidedPrompts: [
      "Select XOR and toggle inputs A & B — notice the output turns OFF when BOTH inputs are 1.",
      "Switch to 8-Bit Binary tab and flip the switches to build decimal 42 (32 + 8 + 2).",
    ],
    miniChallenge: {
      prompt: "Which 8-bit binary pattern represents decimal 13?",
      options: ["00001101", "00001011", "00010101", "00001110"],
      correctIndex: 0,
      explanation: "8 + 4 + 1 = 13 → bits 2³, 2², and 2⁰ are ON: 00001101.",
      hint: "Switch to the 8-Bit Binary tab and toggle the 8, 4, and 1 bit switches.",
    },
  },
];

export const FLAGSHIP_DEMO_IDS: ReadonlyArray<VisualTemplateId> = [
  "photosynthesis",
  "electric_circuits",
  "newtons_laws",
  "human_heart",
  "quadratic_explorer",
  "chemical_bonding",
  "solar_system",
  "sorting_algorithms",
];

export function getVisualSpecByTemplate(templateId: VisualTemplateId): VisualLessonSpec {
  return VISUAL_CATALOG.find((v) => v.templateId === templateId) ?? VISUAL_CATALOG[0];
}

export function matchVisualTemplate(subject?: string, conceptOrPrompt?: string): VisualLessonSpec | null {
  const hay = `${subject || ""} ${conceptOrPrompt || ""}`.toLowerCase();
  if (!hay.trim()) return null;

  const rules: Array<[RegExp, VisualTemplateId]> = [
    [/electric\s*motor|dc\s*motor|commutator|armature|lorentz|electromagnet/, "electric_motor"],
    [/photosynth|chloroplast|chlorophyll|calvin\s*cycle|thylakoid|stomata|plant/, "photosynthesis"],
    [/heart|ventricle|atrium|circulat|aorta|blood\s*flow|cardiac/, "human_heart"],
    [/dna|helicase|replication|nucleotide|base\s*pair|double\s*helix/, "dna_replication"],
    [/circuit|ohm|resistor|voltage|current|series|parallel|bulb/, "electric_circuits"],
    [/newton|gravity|friction|force|accelerat|inertia|inclined|free[\s-]*fall|kinematic|momentum|projectile/, "newtons_laws"],
    [/wave|frequency|wavelength|refract|snell|optics|light|prism|reflection/, "waves_optics"],
    [/quadratic|parabola|discriminant|vertex|x\^2|x²|factor|polynomial|linear\s*equation|algebra/, "quadratic_explorer"],
    [/trig|sine|cosine|unit\s*circle|radian|triangle|tangent|angle/, "trig_unit_circle"],
    [/probab|dice|coin|fraction|ratio|monte\s*carlo/, "probability_fractions"],
    [/bond|molecule|ionic|covalent|h2o|nacl|electronegativ|lewis|octet/, "chemical_bonding"],
    [/atom|proton|neutron|electron|periodic|isotope|bohr|ion/, "atom_builder"],
    [/state.*matter|solid|liquid|gas|kinetic|balanc.*equation|stoichiom|equilibrium/, "states_equations"],
    [/solar\s*system|planet|orbit|kepler|earth|mars|jupiter|venus|moon|rotation|revolution/, "solar_system"],
    [/water\s*cycle|evaporat|condensat|precipitat|tectonic|plate|weather|climate|ocean/, "water_cycle"],
    [/sort|bubble\s*sort|quick\s*sort|insertion\s*sort|selection\s*sort|algorithm|big[\s-]*o|data\s*struct/, "sorting_algorithms"],
    [/logic\s*gate|binary|boolean|xor|nand|truth\s*table|bit|cpu/, "logic_gates"],
  ];

  for (const [pattern, templateId] of rules) {
    if (pattern.test(hay)) {
      return getVisualSpecByTemplate(templateId);
    }
  }
  return null;
}

export function buildVisualPath(spec: VisualLessonSpec): VisualPathStage[] {
  return [
    {
      key: "discover",
      label: "Discover",
      goal: "Observe the core visual phenomenon first — before reading rules.",
      prompt: spec.oneLineHook,
    },
    {
      key: "explore",
      label: "Explore",
      goal: "Inspect clickable parts & relationships directly on the visual.",
      prompt: spec.hotspots[0]
        ? `Click ${spec.hotspots.map((h) => h.label).slice(0, 3).join(", ")} to see how each part contributes.`
        : "Click through the highlighted components below.",
    },
    {
      key: "experiment",
      label: "Experiment",
      goal: "Change variables and watch immediate cause-and-effect.",
      prompt: spec.guidedPrompts[0] || "Adjust the interactive controls and observe what changes.",
    },
    {
      key: "understand",
      label: "Understand",
      goal: "Lock in the concise causal principle behind what you saw.",
      prompt: spec.guidedPrompts[1] || spec.modelNote,
    },
    {
      key: "apply",
      label: "Apply",
      goal: "Connect this visual model to real-world systems and edge cases.",
      prompt: spec.realWorldApps[0] || "Trace how this exact mechanism operates outside the classroom.",
    },
    {
      key: "master",
      label: "Master",
      goal: "Verify true transfer with a concise visual knowledge check.",
      prompt: spec.miniChallenge.prompt,
    },
  ];
}

const VALID_TEMPLATES = new Set<string>([
  ...VISUAL_CATALOG.map((v) => v.templateId),
  "structured_visual",
]);

const VALID_FORMATS = new Set<string>([
  "simulation",
  "diagram",
  "3d_model",
  "builder",
  "algorithm",
  "graph",
  "flowchart",
  "timeline",
  "comparison",
]);

const VALID_CATEGORIES = new Set<string>([
  "physics",
  "chemistry",
  "biology",
  "mathematics",
  "geography",
  "computer_science",
]);

const safeText = (v: unknown, max = 360, fallback = "") =>
  typeof v === "string"
    ? v
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, max)
    : fallback;

/**
 * Strictly validates and sanitizes any AI-generated or external VisualLessonSpec.
 * Never allows raw HTML, JavaScript, or arbitrary executable markup.
 */
export function normalizeVisualSpec(raw: unknown, fallbackSubject = "Science", fallbackConcept = "Concept"): VisualLessonSpec {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawTemplate = safeText(obj.templateId, 48);
  const templateId: VisualTemplateId = VALID_TEMPLATES.has(rawTemplate)
    ? (rawTemplate as VisualTemplateId)
    : (matchVisualTemplate(safeText(obj.subject, 60, fallbackSubject), safeText(obj.concept, 100, fallbackConcept))
        ?.templateId ?? "structured_visual");

  const base = templateId !== "structured_visual" ? getVisualSpecByTemplate(templateId) : null;
  const rawFormat = safeText(obj.format, 32);
  const format: VisualFormat = VALID_FORMATS.has(rawFormat)
    ? (rawFormat as VisualFormat)
    : base?.format ?? "flowchart";

  const rawCat = safeText(obj.category, 32);
  const category: VisualLabCategory = VALID_CATEGORIES.has(rawCat)
    ? (rawCat as VisualLabCategory)
    : base?.category ?? "physics";

  const rawHotspots = Array.isArray(obj.hotspots) ? obj.hotspots : [];
  const hotspots: VisualHotspot[] = rawHotspots
    .slice(0, 6)
    .map((h, i) => {
      const o = (h && typeof h === "object" ? h : {}) as Record<string, unknown>;
      return {
        id: safeText(o.id, 32, `h-${i}`),
        label: safeText(o.label, 60, `Part ${i + 1}`),
        shortNote: safeText(o.shortNote, 240),
        role: safeText(o.role, 40) || undefined,
      };
    })
    .filter((h) => h.label && h.shortNote);

  const rawFlow = Array.isArray(obj.flowSteps) ? obj.flowSteps : [];
  const flowSteps: VisualFlowNode[] = rawFlow
    .slice(0, 6)
    .map((f, i) => {
      const o = (f && typeof f === "object" ? f : {}) as Record<string, unknown>;
      return {
        id: safeText(o.id, 32, `s-${i}`),
        title: safeText(o.title, 70, `Step ${i + 1}`),
        caption: safeText(o.caption, 200),
        badge: safeText(o.badge, 30) || undefined,
      };
    })
    .filter((f) => f.title && f.caption);

  const rawProof = Array.isArray(obj.stepProof) ? obj.stepProof : [];
  const stepProof: VisualStepProof[] = rawProof
    .slice(0, 8)
    .map((p, i) => {
      const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
      const hl = safeText(o.highlight, 16);
      const highlight: VisualStepProof["highlight"] = hl === "key" || hl === "caution" ? hl : "neutral";
      return {
        step: i + 1,
        label: safeText(o.label, 60, `Step ${i + 1}`),
        expression: safeText(o.expression, 140),
        why: safeText(o.why, 200),
        highlight,
      };
    })
    .filter((p) => p.expression);

  const rawQuiz = (obj.miniChallenge && typeof obj.miniChallenge === "object" ? obj.miniChallenge : {}) as Record<
    string,
    unknown
  >;
  const quizOpts = Array.isArray(rawQuiz.options)
    ? rawQuiz.options.map((o) => safeText(o, 140)).filter(Boolean).slice(0, 4)
    : [];
  const correctIdx =
    typeof rawQuiz.correctIndex === "number" && rawQuiz.correctIndex >= 0 && rawQuiz.correctIndex < quizOpts.length
      ? rawQuiz.correctIndex
      : 0;

  const miniChallenge: VisualQuizPrompt =
    quizOpts.length >= 2 && safeText(rawQuiz.prompt, 240)
      ? {
          prompt: safeText(rawQuiz.prompt, 240),
          options: quizOpts,
          correctIndex: correctIdx,
          explanation: safeText(rawQuiz.explanation, 280, "Check the visual interaction above to verify."),
          hint: safeText(rawQuiz.hint, 180, "Explore the interactive visual elements first."),
        }
      : base?.miniChallenge ?? {
          prompt: `Which statement best matches the visual mechanism of ${safeText(obj.concept, 80, fallbackConcept)}?`,
          options: [
            "Each step depends causally on the previous stage rather than isolated memorisation",
            "Changing input variables has no effect on the outcome",
            "Components act independently without interacting",
          ],
          correctIndex: 0,
          explanation: "Interactive models show how changing one variable propagates through the system.",
          hint: "Step through each visual node in sequence.",
        };

  return {
    id: safeText(obj.id, 48, `vis-ai-${Date.now()}`),
    templateId,
    category,
    subject: safeText(obj.subject, 60, base?.subject ?? fallbackSubject),
    concept: safeText(obj.concept, 100, base?.concept ?? fallbackConcept),
    title: safeText(obj.title, 100, base?.title ?? `Interactive ${fallbackConcept}`),
    format,
    oneLineHook: safeText(obj.oneLineHook, 200, base?.oneLineHook ?? "Explore each step interactively below."),
    modelNote: safeText(
      obj.modelNote,
      240,
      base?.modelNote ?? "Structured educational visualization — simplified to highlight core causal relationships.",
    ),
    source: obj.source === "live_ai" ? "live_ai" : "sample",
    hotspots: hotspots.length ? hotspots : base?.hotspots ?? [],
    flowSteps: flowSteps.length ? flowSteps : undefined,
    stepProof: stepProof.length ? stepProof : undefined,
    realWorldApps: Array.isArray(obj.realWorldApps)
      ? obj.realWorldApps.map((r) => safeText(r, 180)).filter(Boolean).slice(0, 3)
      : base?.realWorldApps ?? [],
    guidedPrompts: Array.isArray(obj.guidedPrompts)
      ? obj.guidedPrompts.map((r) => safeText(r, 180)).filter(Boolean).slice(0, 3)
      : base?.guidedPrompts ?? [],
    miniChallenge,
  };
}
