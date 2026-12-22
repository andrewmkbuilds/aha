import {
  Activity,
  Atom,
  BookOpen,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  Mic,
  Network,
  Radar,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  type LucideIcon,
} from "lucide-react";

export const LEARNING_GOAL_OPTIONS = [
  "Understand difficult concepts",
  "Prepare for exams",
  "Identify my weak areas",
  "Improve my problem-solving",
  "Build better study habits",
] as const;

export interface LoopStage {
  id: string;
  number: string;
  title: string;
  description: string;
  example: string;
  icon: LucideIcon;
  accent: string;
}

export const LEARNING_LOOP_STAGES: readonly LoopStage[] = [
  {
    id: "diagnose",
    number: "01",
    title: "Diagnose",
    description: "Discover what you already understand.",
    example: "Quick concept probes test reasoning rather than memorised definitions.",
    icon: Search,
    accent: "#8B5CF6",
  },
  {
    id: "identify",
    number: "02",
    title: "Identify",
    description: "Find misconceptions and knowledge gaps.",
    example: "AHA names the exact step where your logic broke — with evidence.",
    icon: Compass,
    accent: "#F59E0B",
  },
  {
    id: "rebuild",
    number: "03",
    title: "Rebuild",
    description: "Learn concepts in a way that makes sense.",
    example: "Explanations adapt visually, step-by-step, or through analogies.",
    icon: RefreshCw,
    accent: "#22D3EE",
  },
  {
    id: "challenge",
    number: "04",
    title: "Challenge",
    description: "Apply your knowledge.",
    example: "Adaptive problems scale in difficulty with hints instead of spoilers.",
    icon: Swords,
    accent: "#6366F1",
  },
  {
    id: "verify",
    number: "05",
    title: "Verify",
    description: "Check whether you genuinely understand.",
    example: "Mastery only unlocks when you solve a brand-new transfer context alone.",
    icon: ShieldCheck,
    accent: "#10B981",
  },
  {
    id: "track",
    number: "06",
    title: "Track",
    description: "See your progress over time.",
    example: "Your Neural Map, Cognitive Twin, and Forgetting Radar stay up to date.",
    icon: Activity,
    accent: "#A78BFA",
  },
];

export interface PlatformWalkthroughItem {
  id: string;
  name: string;
  route: string;
  badge: string;
  summary: string;
  highlight: string;
  image: string;
  icon: LucideIcon;
}

export const PLATFORM_WALKTHROUGH: readonly PlatformWalkthroughItem[] = [
  {
    id: "dashboard",
    name: "Dashboard",
    route: "/dashboard",
    badge: "Personal learning overview",
    summary:
      "See your verified mastery, active sessions, and cross-platform AI insights in one calm workspace.",
    highlight: "Surfaces your highest-impact next step automatically.",
    image: "/onboarding/dashboard.webp",
    icon: LayoutDashboard,
  },
  {
    id: "ai-tutor",
    name: "AI Tutor",
    route: "/tutor",
    badge: "8 adaptive teaching modes",
    summary:
      "Ask questions by text or voice and switch teaching styles — from Socratic questioning to visual breakdowns.",
    highlight: "Detects live whether you understand, guess, or hold a misconception.",
    image: "/onboarding/ai-tutor.webp",
    icon: Mic,
  },
  {
    id: "visual-lab",
    name: "Visual Learning Lab",
    route: "/visual-lab",
    badge: "Interactive simulations",
    summary:
      "Explore Physics, Chemistry, Biology, Maths, Geography, and CS through hands-on interactive models instead of walls of text.",
    highlight: "Show first, explain second, test third.",
    image: "/onboarding/visual-lab.webp",
    icon: Atom,
  },
  {
    id: "neural-map",
    name: "Neural Map",
    route: "/knowledge-map",
    badge: "Knowledge universe",
    summary:
      "Visualise how concepts connect across subjects, inspect prerequisite dependencies, and uncover hidden knowledge gaps.",
    highlight: "Click any node to see evidence or jump straight into a session.",
    image: "/onboarding/neural-map.webp",
    icon: Network,
  },
  {
    id: "exam-simulator",
    name: "Exam Simulator",
    route: "/exam",
    badge: "Rubric-graded practice",
    summary:
      "Take custom timed exams and receive partial-mark rubric feedback alongside a topic-level weakness breakdown.",
    highlight: "Turns every test mistake into a targeted revision priority.",
    image: "/onboarding/exam-simulator.webp",
    icon: ClipboardCheck,
  },
  {
    id: "forgetting-radar",
    name: "Forgetting Radar",
    route: "/understanding",
    badge: "Retention forecast",
    summary:
      "Track which learned concepts are starting to fade and complete quick daily memory missions before exams.",
    highlight: "Prioritises weak prerequisites instead of random flashcards.",
    image: "/onboarding/forgetting-radar.webp",
    icon: Radar,
  },
];

export interface DiagnosticOption {
  id: string;
  label: string;
  correct: boolean;
  misconceptionTag?: string;
  feedbackTitle: string;
  feedbackBody: string;
  rebuildTip: string;
}

export interface OnboardingDiagnostic {
  id: string;
  subject: string;
  concept: string;
  prompt: string;
  options: readonly DiagnosticOption[];
}

export const ONBOARDING_DIAGNOSTICS: readonly OnboardingDiagnostic[] = [
  {
    id: "phys-newton2",
    subject: "Physics",
    concept: "Newton's Second Law",
    prompt:
      "A hockey puck glides across frictionless ice at a constant velocity of 8 m/s. What is the net horizontal force acting on it?",
    options: [
      {
        id: "a",
        label: "A steady forward force equal to its mass times velocity",
        correct: false,
        misconceptionTag: "Force-velocity confusion",
        feedbackTitle: "Misconception detected: Force vs. velocity",
        feedbackBody:
          "Many students assume motion always requires a continuing force. In reality, net force causes acceleration — a change in velocity — not velocity itself.",
        rebuildTip:
          "Since velocity is constant, acceleration a = 0, so F_net = m × 0 = 0 N. AHA would rebuild this with an interactive friction slider in Visual Lab.",
      },
      {
        id: "b",
        label: "Zero newtons — no net force is needed to keep moving at constant velocity",
        correct: true,
        feedbackTitle: "Strong conceptual reasoning",
        feedbackBody:
          "Correct. Constant velocity means zero acceleration, so the net horizontal force is 0 N. Motion continues because of inertia.",
        rebuildTip:
          "Next, AHA would test transfer with an inclined plane or elevator problem to verify the intuition holds in a new context.",
      },
      {
        id: "c",
        label: "A small backward force keeping it from speeding up",
        correct: false,
        misconceptionTag: "Hidden friction assumption",
        feedbackTitle: "Misconception detected: Balanced drag intuition",
        feedbackBody:
          "A backward net force would slow the puck down instead of keeping it at a steady 8 m/s.",
        rebuildTip:
          "Zero acceleration requires balanced forces (F_net = 0). AHA tracks this gap so your Physics sessions tackle inertia early.",
      },
    ],
  },
  {
    id: "math-quadratics",
    subject: "Mathematics",
    concept: "Quadratic Equations",
    prompt: "You solve (x - 3)² = 16 by taking the square root of both sides. What are all real values of x?",
    options: [
      {
        id: "a",
        label: "x = 7 only",
        correct: false,
        misconceptionTag: "Dropped negative square root",
        feedbackTitle: "Misconception detected: Missing negative root",
        feedbackBody:
          "Taking √16 gives +4, which finds x = 7 — but (-4)² is also 16, leaving out a second valid solution.",
        rebuildTip:
          "Solve both x - 3 = +4 and x - 3 = -4 to get x = 7 and x = -1. AHA's Quadratic Explorer shows both roots symmetrically around the vertex x = 3.",
      },
      {
        id: "b",
        label: "x = 7 and x = -1",
        correct: true,
        feedbackTitle: "Spot on — both branches checked",
        feedbackBody:
          "Correct. Because both (+4)² and (-4)² equal 16, x - 3 = ±4 yields x = 7 and x = -1.",
        rebuildTip:
          "AHA would next verify transfer using a vertex-form parabola graph or word problem with domain constraints.",
      },
      {
        id: "c",
        label: "x = 19 only",
        correct: false,
        misconceptionTag: "Skipped square root inverse",
        feedbackTitle: "Misconception detected: Order of inverse operations",
        feedbackBody:
          "Adding 3 before undoing the square treats (x - 3)² as if the exponent were not enclosing the subtraction.",
        rebuildTip:
          "Undo outer operations first: take ±√16 = ±4, then add 3. AHA breaks multi-step algebra into highlighted visual moves.",
      },
    ],
  },
  {
    id: "bio-photosynthesis",
    subject: "Biology",
    concept: "Photosynthesis",
    prompt: "Where does most of the dry mass of a growing oak tree originally come from?",
    options: [
      {
        id: "a",
        label: "Minerals and soil absorbed through the roots",
        correct: false,
        misconceptionTag: "Soil-as-food misconception",
        feedbackTitle: "Misconception detected: Soil as primary mass source",
        feedbackBody:
          "Roots absorb water and trace minerals, yet soil provides only a tiny fraction of a tree's solid dry weight.",
        rebuildTip:
          "Carbon dioxide (CO₂) from the air supplies the carbon atoms built into glucose and cellulose. Explore this live in AHA's Interactive Plant Lab.",
      },
      {
        id: "b",
        label: "Carbon dioxide from the air, combined with water using light energy",
        correct: true,
        feedbackTitle: "Exact scientific mechanism",
        feedbackBody:
          "Correct. Photosynthesis fixes atmospheric CO₂ into carbon-rich glucose molecules that build plant tissue.",
        rebuildTip:
          "AHA would follow up by checking how cellular respiration reverses this carbon flow at night.",
      },
      {
        id: "c",
        label: "Sunlight converted directly into solid matter",
        correct: false,
        misconceptionTag: "Energy-to-mass conflation",
        feedbackTitle: "Misconception detected: Sunlight as matter",
        feedbackBody:
          "Sunlight supplies the energy to drive chemical bonds, not the physical carbon atoms that form plant mass.",
        rebuildTip:
          "Matter is conserved: atoms come from CO₂ and H₂O, while light powers the chloroplast reactions.",
      },
    ],
  },
  {
    id: "chem-bonding",
    subject: "Chemistry",
    concept: "Chemical Bonding",
    prompt: "Why do sodium (Na) and chlorine (Cl) form an ionic bond rather than sharing electrons equally?",
    options: [
      {
        id: "a",
        label: "Sodium transfers its valence electron to chlorine, creating oppositely charged ions that attract",
        correct: true,
        feedbackTitle: "Clear bonding intuition",
        feedbackBody:
          "Correct. Chlorine's much higher electronegativity draws sodium's single valence electron, forming Na⁺ and Cl⁻ ions held by electrostatic attraction.",
        rebuildTip:
          "AHA would next check polar covalent vs. ionic boundaries with a hands-on molecule builder challenge.",
      },
      {
        id: "b",
        label: "Both atoms are non-metals that want to share one pair equally",
        correct: false,
        misconceptionTag: "Bond type classification gap",
        feedbackTitle: "Misconception detected: Metal vs. non-metal bonding",
        feedbackBody:
          "Sodium is an alkali metal with 1 valence electron and low electronegativity, unlike non-metals that share electrons covalently.",
        rebuildTip:
          "Large electronegativity difference → electron transfer (ionic). AHA's Chemistry Lab lets you compare NaCl and H₂O side by side.",
      },
      {
        id: "c",
        label: "Protons move from chlorine to sodium until both nuclei match",
        correct: false,
        misconceptionTag: "Proton-transfer confusion",
        feedbackTitle: "Misconception detected: Moving protons in chemical bonds",
        feedbackBody:
          "Changing proton count changes the element itself! Chemical bonding only involves outer-shell (valence) electrons.",
        rebuildTip:
          "Nuclei stay unchanged during chemical reactions; only valence electrons rearrange.",
      },
    ],
  },
  {
    id: "cs-sorting",
    subject: "Computer Science",
    concept: "Algorithm Efficiency",
    prompt:
      "You need to look up a single student ID in an already-sorted list of 1,000,000 IDs. Which strategy takes far fewer comparisons?",
    options: [
      {
        id: "a",
        label: "Linear scan from start to finish — at most 20 steps on average",
        correct: false,
        misconceptionTag: "Linear-scale underestimate",
        feedbackTitle: "Misconception detected: Linear vs. logarithmic growth",
        feedbackBody:
          "A linear scan checks ~500,000 items on average (up to 1,000,000 in the worst case), ignoring the sorted order.",
        rebuildTip:
          "Binary search halves the remaining range each step: log₂(1,000,000) ≈ 20 comparisons total!",
      },
      {
        id: "b",
        label: "Binary search — repeatedly checking the middle element takes at most ~20 comparisons",
        correct: true,
        feedbackTitle: "Sharp algorithmic thinking",
        feedbackBody:
          "Correct. Cutting the search space in half each step finds any element in 1,000,000 sorted items in at most 20 checks (O(log n)).",
        rebuildTip:
          "AHA's CS Visual Lab lets you step through sorting and searching comparisons visually.",
      },
      {
        id: "c",
        label: "Both take the same number of steps because the list size is fixed",
        correct: false,
        misconceptionTag: "Order-independence assumption",
        feedbackTitle: "Misconception detected: Ignoring sorted structure",
        feedbackBody:
          "Sorted data carries information: comparing with the middle element immediately rules out half the entire dataset.",
        rebuildTip:
          "Choosing the right algorithm turns 1,000,000 operations into 20. AHA helps you trace why complexity scales.",
      },
    ],
  },
];

export function pickDefaultDiagnostic(preferredSubjects: string[]): OnboardingDiagnostic {
  for (const subj of preferredSubjects) {
    const match = ONBOARDING_DIAGNOSTICS.find(
      (d) => d.subject.toLowerCase() === subj.toLowerCase(),
    );
    if (match) return match;
  }
  return ONBOARDING_DIAGNOSTICS[0];
}

export const STEP_META = [
  { key: "welcome", short: "Welcome", icon: Sparkles },
  { key: "profile", short: "About you", icon: BookOpen },
  { key: "loop", short: "How AHA works", icon: RefreshCw },
  { key: "tour", short: "Platform tour", icon: LayoutDashboard },
  { key: "action", short: "First check", icon: Compass },
  { key: "ready", short: "Ready", icon: ShieldCheck },
] as const;
