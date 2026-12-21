/**
 * ForgeHacks Judge Demo Sandbox — completely isolated, client-side interactive dataset.
 * NEVER accesses Supabase, NEVER touches real user accounts, and ALWAYS marks
 * pre-generated sample outputs transparently so judges know Demo vs Live AI.
 */

import type {
  ArenaRun,
  ArenaStatePayload,
  Classroom,
  ClassroomAssignment,
  ClassroomIntelligence,
  CognitiveTwinPayload,
  Concept,
  DailyMemoryMission,
  Difficulty,
  ExamAttempt,
  ExamQuestionType,
  ExplainMode,
  ExplanationAttempt,
  ForgettingItem,
  IntelligencePayload,
  KnowledgeGap,
  LearningInsight,
  LearningSession,
  Misconception,
  MisconceptionPattern,
  Question,
  RecommendationItem,
  RevisionPlanItem,
  StudyPlan,
  StudyPlanItem,
  TutorMode,
  TutorThread,
  UnderstandingState,
  UploadedMaterial,
  WhatIfScenario,
} from "@/types/database";

const now = Date.now();
const dayAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();
const dayFromNow = (d: number) => new Date(now + d * 86_400_000).toISOString().slice(0, 10);

const DEMO_CONCEPTS: Concept[] = [
  {
    id: "dc-1",
    user_id: "demo-student-maya",
    subject: "Mathematics",
    topic: "Algebra Foundations",
    name: "Linear Equations",
    mastery_score: 92,
    mastery_status: "mastered",
    attempts: 3,
    last_reviewed: dayAgo(2),
    prerequisites: ["Negative Number Operations"],
    summary: "Reliably isolates variables and checks solutions across multi-step word problems.",
    created_at: dayAgo(21),
    updated_at: dayAgo(2),
  },
  {
    id: "dc-2",
    user_id: "demo-student-maya",
    subject: "Mathematics",
    topic: "Algebra Foundations",
    name: "Negative Number Operations",
    mastery_score: 48,
    mastery_status: "needs_improvement",
    attempts: 2,
    last_reviewed: dayAgo(9),
    prerequisites: [],
    summary: "Drops negative signs when distributing across brackets or dividing both sides.",
    created_at: dayAgo(24),
    updated_at: dayAgo(9),
  },
  {
    id: "dc-3",
    user_id: "demo-student-maya",
    subject: "Mathematics",
    topic: "Quadratics",
    name: "Quadratic Equations",
    mastery_score: 54,
    mastery_status: "needs_improvement",
    attempts: 2,
    last_reviewed: dayAgo(4),
    prerequisites: ["Linear Equations", "Negative Number Operations"],
    summary: "Can factor monic quadratics, but sign errors under the discriminant break formula solutions.",
    created_at: dayAgo(14),
    updated_at: dayAgo(4),
  },
  {
    id: "dc-4",
    user_id: "demo-student-maya",
    subject: "Mathematics",
    topic: "Functions & Graphs",
    name: "Rate of Change & Slope",
    mastery_score: 86,
    mastery_status: "mastered",
    attempts: 2,
    last_reviewed: dayAgo(12),
    prerequisites: ["Linear Equations"],
    summary: "Connects rise/run directly to constant velocity graphs.",
    created_at: dayAgo(20),
    updated_at: dayAgo(12),
  },
  {
    id: "dc-5",
    user_id: "demo-student-maya",
    subject: "Physics",
    topic: "Mechanics",
    name: "Kinematics Equations",
    mastery_score: 74,
    mastery_status: "almost_mastered",
    attempts: 3,
    last_reviewed: dayAgo(3),
    prerequisites: ["Rate of Change & Slope", "Quadratic Equations"],
    summary: "Strong on 1D constant-acceleration selection; occasionally mixes initial and final velocity signs.",
    created_at: dayAgo(15),
    updated_at: dayAgo(3),
  },
  {
    id: "dc-6",
    user_id: "demo-student-maya",
    subject: "Physics",
    topic: "Mechanics",
    name: "Projectile Motion",
    mastery_score: 42,
    mastery_status: "learning",
    attempts: 1,
    last_reviewed: dayAgo(6),
    prerequisites: ["Kinematics Equations", "Vectors & Components"],
    summary: "Treats horizontal velocity as accelerating downward with gravity at the apex.",
    created_at: dayAgo(10),
    updated_at: dayAgo(6),
  },
  {
    id: "dc-7",
    user_id: "demo-student-maya",
    subject: "Physics",
    topic: "Mechanics",
    name: "Vectors & Components",
    mastery_score: 61,
    mastery_status: "learning",
    attempts: 2,
    last_reviewed: dayAgo(11),
    prerequisites: ["Linear Equations"],
    summary: "Confuses sin and cos projection when the angle is given relative to the vertical axis.",
    created_at: dayAgo(16),
    updated_at: dayAgo(11),
  },
  {
    id: "dc-8",
    user_id: "demo-student-maya",
    subject: "Physics",
    topic: "Dynamics",
    name: "Newton's Second Law",
    mastery_score: 88,
    mastery_status: "mastered",
    attempts: 3,
    last_reviewed: dayAgo(16),
    prerequisites: ["Vectors & Components", "Kinematics Equations"],
    summary: "Accurately draws net-force equations along tilted planes; needs a quick retention check.",
    created_at: dayAgo(23),
    updated_at: dayAgo(16),
  },
  {
    id: "dc-9",
    user_id: "demo-student-maya",
    subject: "Biology",
    topic: "Cellular Energetics",
    name: "Photosynthesis Light Reactions",
    mastery_score: 84,
    mastery_status: "mastered",
    attempts: 2,
    last_reviewed: dayAgo(5),
    prerequisites: ["Chemical Equilibrium"],
    summary: "Traces ATP and NADPH generation accurately across thylakoid membranes.",
    created_at: dayAgo(17),
    updated_at: dayAgo(5),
  },
  {
    id: "dc-10",
    user_id: "demo-student-maya",
    subject: "Biology",
    topic: "Cellular Energetics",
    name: "Cellular Respiration",
    mastery_score: 66,
    mastery_status: "almost_mastered",
    attempts: 2,
    last_reviewed: dayAgo(14),
    prerequisites: ["Photosynthesis Light Reactions"],
    summary: "Recalls glycolysis and Krebs outputs well, but struggles to predict oxygen-deprivation shifts.",
    created_at: dayAgo(18),
    updated_at: dayAgo(14),
  },
  {
    id: "dc-11",
    user_id: "demo-student-maya",
    subject: "Chemistry",
    topic: "Reaction Dynamics",
    name: "Chemical Equilibrium",
    mastery_score: 79,
    mastery_status: "almost_mastered",
    attempts: 2,
    last_reviewed: dayAgo(8),
    prerequisites: ["Rate of Change & Slope"],
    summary: "Applies Le Chatelier's principle reliably to concentration shifts; temperature shifts need work.",
    created_at: dayAgo(19),
    updated_at: dayAgo(8),
  },
  {
    id: "dc-12",
    user_id: "demo-student-maya",
    subject: "Physics",
    topic: "Energy",
    name: "Conservation of Momentum",
    mastery_score: 0,
    mastery_status: "not_started",
    attempts: 0,
    last_reviewed: null,
    prerequisites: ["Newton's Second Law", "Vectors & Components"],
    summary: "Scheduled next once vector component errors are cleared.",
    created_at: dayAgo(1),
    updated_at: dayAgo(1),
  },
];

const DEMO_PATTERNS: MisconceptionPattern[] = [
  {
    id: "dp-1",
    user_id: "demo-student-maya",
    name: "Drops negative when distributing",
    key: "drops-negative-when-distributing",
    description: "Applies a leading negative sign only to the first term inside parentheses and leaves the second term unchanged.",
    reasoning_error: "Expanded -2(x - 5) as -2x - 10 instead of -2x + 10.",
    correct_reasoning: "Multiply every term inside the parentheses by -2, so (-2)(-5) becomes +10.",
    subject: "Mathematics",
    concept: "Quadratic Equations",
    related_concepts: ["Linear Equations", "Kinematics Equations"],
    prerequisite_gaps: ["Negative Number Operations"],
    frequency: 3,
    first_identified: dayAgo(14),
    last_observed: dayAgo(4),
    resolved_at: null,
    origin: "ai",
    status: "recurring",
    evidence: [
      { session_id: "ds-1", quote: "-2(x - 5) = -2x - 10 so x = 7", observed_at: dayAgo(4) },
      { session_id: "ds-4", quote: "b^2 - 4ac = 9 - 4(1)(-2) = 1", observed_at: dayAgo(9) },
    ],
    created_at: dayAgo(14),
    updated_at: dayAgo(4),
  },
  {
    id: "dp-2",
    user_id: "demo-student-maya",
    name: "Zero velocity means zero acceleration",
    key: "zero-velocity-means-zero-acceleration",
    description: "Assumes that because a projectile momentarily pauses vertically at its peak, gravity stops accelerating it there.",
    reasoning_error: "Stated that vertical acceleration at the highest point is 0 m/s^2 because vy = 0.",
    correct_reasoning: "Gravity acts continuously at -9.8 m/s^2 even at the instant vertical velocity crosses zero.",
    subject: "Physics",
    concept: "Projectile Motion",
    related_concepts: ["Kinematics Equations", "Newton's Second Law"],
    prerequisite_gaps: ["Rate of Change & Slope"],
    frequency: 2,
    first_identified: dayAgo(10),
    last_observed: dayAgo(6),
    resolved_at: null,
    origin: "ai",
    status: "active",
    evidence: [
      { session_id: "ds-2", quote: "At the peak the ball stops so acceleration is 0 for a split second.", observed_at: dayAgo(6) },
    ],
    created_at: dayAgo(10),
    updated_at: dayAgo(6),
  },
  {
    id: "dp-3",
    user_id: "demo-student-maya",
    name: "Equilibrium means equal concentrations",
    key: "equilibrium-means-equal-concentrations",
    description: "Previously equated equal forward/reverse reaction rates with equal amounts of reactants and products.",
    reasoning_error: "Assumed [products] must equal [reactants] once dynamic equilibrium is reached.",
    correct_reasoning: "Equilibrium means forward and reverse rates are equal; concentrations stay constant, not necessarily equal.",
    subject: "Chemistry",
    concept: "Chemical Equilibrium",
    related_concepts: ["Photosynthesis Light Reactions"],
    prerequisite_gaps: [],
    frequency: 2,
    first_identified: dayAgo(19),
    last_observed: dayAgo(8),
    resolved_at: dayAgo(8),
    origin: "ai",
    status: "resolved",
    evidence: [
      { session_id: "ds-3", quote: "At equilibrium both sides have 50% concentration.", observed_at: dayAgo(19) },
    ],
    created_at: dayAgo(19),
    updated_at: dayAgo(8),
  },
];

const DEMO_SESSIONS: LearningSession[] = [
  {
    id: "ds-1",
    user_id: "demo-student-maya",
    subject: "Mathematics",
    topic: "Quadratics",
    concept: "Quadratic Equations",
    question: "Why do I keep getting the wrong discriminant?",
    difficulty: "medium",
    explanation_style: "real_world",
    status: "completed",
    grade_level: "Grade 11",
    material_id: "dm-2",
    started_at: dayAgo(4),
    completed_at: dayAgo(4),
    duration_seconds: 780,
    mastery_score: 54,
    mastery_status: "needs_improvement",
    question_count: 7,
    correct_count: 4,
    hint_count: 2,
    diagnosis: {
      summary: "You set up the quadratic formula correctly, but subtracting a negative inside b² - 4ac flips your root count.",
      understood: ["Identifies coefficients a, b, and c accurately", "Factors monic quadratics reliably"],
      gaps: ["Signed multiplication inside -4ac", "Checking discriminant sign before taking square root"],
      misconceptions: [
        {
          concept: "Quadratic Equations",
          description: "Drops negative sign when multiplying -4ac with negative c.",
          evidence: "b^2 - 4ac = 9 - 4(1)(-2) = 1",
        },
      ],
      per_question: [
        { index: 0, correct: true, note: "Correctly factored x² - 5x + 6 = 0." },
        { index: 1, correct: false, note: "Treated -4(1)(-2) as -8 instead of +8." },
      ],
    },
    lesson: null,
    verification: {
      mastery_score: 54,
      mastery_status: "needs_improvement",
      transfer_correct: false,
      evidence: ["Solved standard factoring cleanly", "Missed sign flip in projectile-height transfer equation"],
      remaining_misconceptions: ["Drops negative when distributing across -4ac"],
      next_steps: ["Rebuild Negative Number Operations", "Retry Quadratic Equations transfer check"],
      prerequisites: ["Linear Equations", "Negative Number Operations"],
      summary: "Factoring is solid, but signed arithmetic still breaks quadratic formula applications.",
    },
    tutor_messages: [],
    created_at: dayAgo(4),
    updated_at: dayAgo(4),
  },
  {
    id: "ds-2",
    user_id: "demo-student-maya",
    subject: "Physics",
    topic: "Mechanics",
    concept: "Projectile Motion",
    question: "How do x and y motion stay independent?",
    difficulty: "medium",
    explanation_style: "visual",
    status: "completed",
    grade_level: "Grade 11",
    material_id: "dm-2",
    started_at: dayAgo(6),
    completed_at: dayAgo(6),
    duration_seconds: 910,
    mastery_score: 42,
    mastery_status: "learning",
    question_count: 7,
    correct_count: 3,
    hint_count: 3,
    diagnosis: null,
    lesson: null,
    verification: {
      mastery_score: 42,
      mastery_status: "learning",
      transfer_correct: false,
      evidence: ["Calculated horizontal range when time was given"],
      remaining_misconceptions: ["Assumes vertical acceleration is zero at peak height"],
      next_steps: ["Review Vectors & Components", "Practise apex velocity vs acceleration checks"],
      prerequisites: ["Kinematics Equations", "Vectors & Components"],
      summary: "Separating horizontal velocity from gravitational acceleration needs one more rebuild cycle.",
    },
    tutor_messages: [],
    created_at: dayAgo(6),
    updated_at: dayAgo(6),
  },
  {
    id: "ds-3",
    user_id: "demo-student-maya",
    subject: "Biology",
    topic: "Cellular Energetics",
    concept: "Photosynthesis Light Reactions",
    question: "",
    difficulty: "medium",
    explanation_style: "real_world",
    status: "completed",
    grade_level: "Grade 11",
    material_id: "dm-1",
    started_at: dayAgo(5),
    completed_at: dayAgo(5),
    duration_seconds: 660,
    mastery_score: 84,
    mastery_status: "mastered",
    question_count: 7,
    correct_count: 6,
    hint_count: 0,
    diagnosis: null,
    lesson: null,
    verification: {
      mastery_score: 84,
      mastery_status: "mastered",
      transfer_correct: true,
      evidence: ["Predicted NADPH drop accurately when water-splitting enzyme was inhibited"],
      remaining_misconceptions: [],
      next_steps: ["Connect ATP synthase proton gradient to Cellular Respiration"],
      prerequisites: ["Chemical Equilibrium"],
      summary: "Passed unseen inhibitor transfer scenario without hints.",
    },
    tutor_messages: [],
    created_at: dayAgo(5),
    updated_at: dayAgo(5),
  },
  {
    id: "ds-4",
    user_id: "demo-student-maya",
    subject: "Mathematics",
    topic: "Algebra Foundations",
    concept: "Linear Equations",
    question: "",
    difficulty: "medium",
    explanation_style: "step_by_step",
    status: "completed",
    grade_level: "Grade 11",
    material_id: null,
    started_at: dayAgo(2),
    completed_at: dayAgo(2),
    duration_seconds: 540,
    mastery_score: 92,
    mastery_status: "mastered",
    question_count: 7,
    correct_count: 7,
    hint_count: 0,
    diagnosis: null,
    lesson: null,
    verification: {
      mastery_score: 92,
      mastery_status: "mastered",
      transfer_correct: true,
      evidence: ["Verified balance principle cleanly in a two-plan phone billing comparison"],
      remaining_misconceptions: [],
      next_steps: ["Apply signed algebra cleanly inside Quadratic Equations"],
      prerequisites: ["Negative Number Operations"],
      summary: "Strong verified mastery across all challenge and transfer questions.",
    },
    tutor_messages: [],
    created_at: dayAgo(2),
    updated_at: dayAgo(2),
  },
];

const DEMO_QUESTIONS: Question[] = [
  {
    id: "dq-1",
    session_id: "ds-1",
    phase: "diagnostic",
    prompt: "Compute the discriminant b² - 4ac for x² + 3x - 2 = 0.",
    type: "numeric",
    options: [],
    student_response: "1",
    is_correct: false,
    feedback: "You evaluated 9 - 8 instead of 9 - (-8). Subtracting a negative adds 8, giving 17.",
    hint: "Keep the minus sign attached to c = -2 when multiplying -4ac.",
    hints_used: 1,
    difficulty: "medium",
    concept: "Quadratic Equations",
    time_spent_seconds: 10,
    order_index: 1,
    created_at: dayAgo(4),
  },
  {
    id: "dq-2",
    session_id: "ds-2",
    phase: "transfer",
    prompt: "A drone drops a package while flying horizontally at 15 m/s. Ignoring air drag, what is the package's vertical acceleration right at release?",
    type: "multiple_choice",
    options: ["0 m/s²", "9.8 m/s² downward", "15 m/s² forward", "Depends on horizontal speed"],
    student_response: "0 m/s²",
    is_correct: false,
    feedback: "Gravity acts immediately at 9.8 m/s² downward; horizontal motion does not delay vertical acceleration.",
    hint: "Ask which force is acting on the package the instant it leaves the drone.",
    hints_used: 1,
    difficulty: "medium",
    concept: "Projectile Motion",
    time_spent_seconds: 7,
    order_index: 90,
    created_at: dayAgo(6),
  },
  {
    id: "dq-3",
    session_id: "ds-3",
    phase: "transfer",
    prompt: "If a herbicide blocks Photosystem II electron flow, why does ATP production in the chloroplast slow down?",
    type: "short_answer",
    options: [],
    student_response: "Without electrons moving down the chain, H+ ions stop pumping into the thylakoid, so the gradient powering ATP synthase collapses.",
    is_correct: true,
    feedback: "Exact mechanistic chain: electron transport → H+ pumping → proton motive force → ATP synthase.",
    hint: "",
    hints_used: 0,
    difficulty: "hard",
    concept: "Photosynthesis Light Reactions",
    time_spent_seconds: 54,
    order_index: 90,
    created_at: dayAgo(5),
  },
];

const demoGaps: KnowledgeGap[] = [
  {
    id: "dg-1",
    subject: "Mathematics",
    concept: "Quadratic Inequalities",
    severity: "high",
    confidence: "high",
    why_identified:
      "You have not studied Quadratic Inequalities yet, but sign-flip errors in Negative Number Operations (48%) and Quadratic Equations (54%) make inequality sign reversal a high-risk bottleneck.",
    evidence: [
      "Negative Number Operations mastery is 48% (needs improvement)",
      "Recurring misconception: 'Drops negative when distributing' (3x observed)",
      "Quadratic Equations discriminant sign error in session ds-1",
    ],
    weak_prerequisites: ["Negative Number Operations", "Quadratic Equations"],
    blocked_concepts: ["Quadratic Inequalities", "Projectile Motion"],
    recommended_action: "Close Negative Number Operations first, then test signed inequalities.",
    status: "open",
    created_at: dayAgo(1),
  },
  {
    id: "dg-2",
    subject: "Physics",
    concept: "2D Inclined Plane Decomposition",
    severity: "high",
    confidence: "moderate",
    why_identified:
      "Vectors & Components (61%) showed sin/cos axis confusion, which directly impacts resolving gravity on tilted planes even though 1D Newton's Second Law is mastered.",
    evidence: [
      "Vectors & Components mastery is 61% (last reviewed 11 days ago)",
      "Projectile Motion mastery is 42% with failed transfer verification",
    ],
    weak_prerequisites: ["Vectors & Components", "Projectile Motion"],
    blocked_concepts: ["2D Inclined Plane Decomposition", "Conservation of Momentum"],
    recommended_action: "Practise resolving angles measured from both horizontal and vertical axes.",
    status: "open",
    created_at: dayAgo(1),
  },
  {
    id: "dg-3",
    subject: "Biology",
    concept: "Anaerobic Fermentation Pathways",
    severity: "medium",
    confidence: "moderate",
    why_identified:
      "Cellular Respiration (66%, 14 days since review) showed uncertainty predicting oxygen-deprivation shifts, pointing to an untested gap in anaerobic NAD+ regeneration.",
    evidence: [
      "Cellular Respiration last reviewed 14 days ago (retention predicted at risk)",
      "Explain It Back note: omitted electron acceptor bottleneck under low O2",
    ],
    weak_prerequisites: ["Cellular Respiration"],
    blocked_concepts: ["Anaerobic Fermentation Pathways"],
    recommended_action: "Run a quick Explain It Back on why cells need fermentation when oxygen drops.",
    status: "open",
    created_at: dayAgo(1),
  },
];

let demoExplanations: ExplanationAttempt[] = [
  {
    id: "de-1",
    user_id: "demo-student-maya",
    subject: "Physics",
    concept: "Projectile Motion",
    mode: "written",
    prompt: "Explain Projectile Motion in your own words.",
    response: "When you throw a ball it goes up and slows down until it stops at the top with no acceleration, then gravity pulls it down.",
    accuracy: 52,
    reasoning: 55,
    application: 60,
    completeness: 54,
    clarity: 72,
    overall: 57,
    strengths: ["Recognized that upward velocity decreases on the way up"],
    correct_reasoning: ["Correctly linked gravity to downward motion after the peak"],
    gaps: ["Independence of horizontal and vertical motion"],
    missing_reasoning: ["Did not explain why velocity changes direction if acceleration were zero"],
    incorrect_assumptions: ['"stops at the top with no acceleration" — gravity still accelerates it at -9.8 m/s² at the apex.'],
    suggestions: ["Separate vx (constant) and vy (changing by -9.8 m/s every second) explicitly."],
    feedback: "You captured the curved path intuitively, but conflated zero vertical velocity with zero acceleration at the peak.",
    attempt_number: 1,
    session_id: "ds-2",
    evaluated_at: dayAgo(10),
    created_at: dayAgo(10),
  },
  {
    id: "de-2",
    user_id: "demo-student-maya",
    subject: "Chemistry",
    concept: "Chemical Equilibrium",
    mode: "step_by_step",
    prompt: "Explain Chemical Equilibrium in your own words.",
    response: "1. Reversible reactions go forward and backward at the same time. 2. Equilibrium is reached when both rates match, not when amounts are equal. 3. Adding reactant temporarily speeds the forward rate until rates match again.",
    accuracy: 88,
    reasoning: 84,
    application: 80,
    completeness: 82,
    clarity: 90,
    overall: 85,
    strengths: ["Explicitly distinguished equal rates from equal concentrations"],
    correct_reasoning: ["Explained Le Chatelier shift via temporary forward-rate increase"],
    gaps: ["Effect of temperature on K itself"],
    missing_reasoning: ["Could note why catalysts change rate without shifting equilibrium position"],
    incorrect_assumptions: [],
    suggestions: ["Add a brief example comparing concentration shift vs temperature shift."],
    feedback: "Clear, mechanistic step-by-step reasoning that directly avoids the most common equilibrium trap.",
    attempt_number: 2,
    session_id: null,
    evaluated_at: dayAgo(7),
    created_at: dayAgo(7),
  },
  {
    id: "de-3",
    user_id: "demo-student-maya",
    subject: "Biology",
    concept: "Photosynthesis Light Reactions",
    mode: "voice",
    prompt: "Explain Photosynthesis Light Reactions in your own words.",
    response: "Light excites electrons in Photosystem II, splitting water to replace them and releasing oxygen. As electrons move down the chain they pump protons into the thylakoid space, building a gradient that drives ATP synthase while Photosystem I produces NADPH for the Calvin cycle.",
    accuracy: 94,
    reasoning: 91,
    application: 86,
    completeness: 90,
    clarity: 92,
    overall: 91,
    strengths: ["Accurate end-to-end causal chain from photon absorption to ATP and NADPH"],
    correct_reasoning: ["Linked proton gradient directly to ATP synthase output"],
    gaps: [],
    missing_reasoning: [],
    incorrect_assumptions: [],
    suggestions: ["Add a quick prediction of what happens if the thylakoid membrane becomes leaky to H+."],
    feedback: "Outstanding causal explanation — concise, accurate, and grounded in mechanism rather than memorised labels.",
    attempt_number: 1,
    session_id: "ds-3",
    evaluated_at: dayAgo(4),
    created_at: dayAgo(4),
  },
];

const demoMaterials: UploadedMaterial[] = [
  {
    id: "dm-1",
    user_id: "demo-student-maya",
    file_name: "chloroplast-thylakoid-diagram.png",
    file_type: "image/png",
    storage_path: "demo/chloroplast-thylakoid-diagram.png",
    title: "Chloroplast Light Reactions Diagram",
    subject: "Biology",
    summary: "Annotated schematic of Photosystem II, electron transport chain, proton gradient, and ATP synthase across the thylakoid membrane.",
    topics: [
      { name: "Photosystem II & Photolysis", key_points: ["Light excites chlorophyll P680", "Water splits into O2, H+, and electrons"] },
      { name: "Chemiosmosis", key_points: ["Proton buildup in thylakoid lumen", "ATP synthase synthesizes ATP in stroma"] },
    ],
    extracted_content:
      "[Diagram Panel 1: Thylakoid Membrane] Photosystem II absorbs 680nm light and splits H2O into 2H+ + 1/2 O2 + 2e-. Plastoquinone carries electrons to Cytochrome b6f, pumping H+ from stroma into thylakoid lumen. [Diagram Panel 2: ATP Synthase] Protons flow down concentration gradient back to stroma, synthesizing ATP. Student pencil label near NADP+ reductase incorrectly writes 'NADH' instead of 'NADPH'.",
    extraction_status: "ready",
    error_message: "",
    lab_analysis: {
      content_kind: "diagram",
      diagram: {
        has_diagram: true,
        summary: "Cross-section diagram of the thylakoid membrane tracing electron flow from water to NADP+ and proton-driven ATP synthesis.",
        labeled_components: [
          { name: "Photosystem II (P680)", role: "Captures photons and splits water to supply replacement electrons." },
          { name: "Cytochrome b6f complex", role: "Uses electron energy to actively pump H+ ions into the thylakoid lumen." },
          { name: "Photosystem I (P700)", role: "Re-energizes electrons to reduce NADP+ into NADPH." },
          { name: "ATP Synthase", role: "Channels H+ back into the stroma to phosphorylate ADP into ATP." },
        ],
        relationships: [
          "Electron transport powers H+ pumping into the lumen, creating the electrochemical gradient.",
          "Both ATP and NADPH are released into the stroma to power the Calvin cycle.",
        ],
        potential_label_errors: [
          "Handwritten arrow at NADP+ reductase is labeled 'NADH' — in photosynthesis the carrier is NADPH (NADH belongs to cellular respiration).",
        ],
        component_questions: [
          { component: "Cytochrome b6f", question: "What happens to lumen pH if electron flow into Cytochrome b6f stops?" },
          { component: "ATP Synthase", question: "Why do protons move through ATP synthase toward the stroma rather than the reverse?" },
        ],
      },
      handwritten: {
        is_handwritten: true,
        important_concepts: ["Photolysis", "Proton motive force", "Chemiosmosis", "NADP+ reduction"],
        definitions: [
          { term: "Photolysis", definition: "Light-driven splitting of water molecules at Photosystem II." },
          { term: "Stroma", definition: "Fluid-filled region surrounding thylakoids where the Calvin cycle occurs." },
        ],
        equations: ["2H2O + 2NADP+ + 3ADP + 3Pi + light → O2 + 2NADPH + 3ATP"],
        possible_errors: ["Margin note writes 'NADH' instead of 'NADPH'."],
        missing_explanations: ["No note explaining why oxygen is a byproduct rather than an input to the Calvin cycle."],
      },
      sections: [
        { label: "Diagram Panel 1 — Thylakoid Membrane", excerpt: "Photosystem II absorbs 680nm light and splits H2O into 2H+ + 1/2 O2 + 2e-." },
        { label: "Diagram Panel 2 — ATP Synthase", excerpt: "Protons flow down concentration gradient back to stroma, synthesizing ATP." },
      ],
      analyzed_at: dayAgo(4),
    },
    generated_kits: {
      flashcards: [
        {
          front: "Why does Photosystem II need to split water molecules continuously?",
          back: "To replace the high-energy electrons it donates to the electron transport chain.",
          concept: "Photosynthesis Light Reactions",
        },
        {
          front: "How is the proton gradient across the thylakoid membrane maintained?",
          back: "Water splitting releases H+ inside the lumen and Cytochrome b6f pumps additional H+ from the stroma.",
          concept: "Chemiosmosis",
        },
        {
          front: "Why does the margin note 'NADH' conflict with chloroplast biochemistry?",
          back: "Photosynthesis reduces NADP+ to NADPH; NADH is the primary carrier in cellular respiration.",
          concept: "Photosynthesis Light Reactions",
        },
      ],
      practice_questions: [
        {
          prompt: "Predict the immediate change in thylakoid lumen pH when a plant is moved from bright light into total darkness.",
          type: "short_answer",
          options: [],
          hint: "Ask whether H+ ions are still being pumped into the lumen without light.",
          concept: "Chemiosmosis",
        },
      ],
      concept_map: {
        nodes: [
          { id: "n1", label: "Photon Absorption (PSII)", summary: "Excites electrons and drives water splitting." },
          { id: "n2", label: "Electron Transport Chain", summary: "Transfers electrons and powers H+ pumping." },
          { id: "n3", label: "Proton Gradient", summary: "High H+ concentration inside thylakoid lumen." },
          { id: "n4", label: "ATP Synthase", summary: "Converts proton flow into ATP in the stroma." },
        ],
        edges: [
          { from: "n1", to: "n2", relation: "supplies excited electrons" },
          { from: "n2", to: "n3", relation: "pumps H+ into lumen" },
          { from: "n3", to: "n4", relation: "drives chemiosmosis" },
        ],
      },
      revision_plan: [
        { concept: "NADPH vs NADH distinction", priority: 1, reason: "Correct the label error spotted in the diagram margin." },
        { concept: "Chemiosmosis gradient", priority: 2, reason: "Connect light reactions directly to mitochondrial ATP synthesis." },
      ],
      mock_exam_topics: ["Photosystem II & Photolysis", "Electron Transport Chain", "Chemiosmosis"],
      lesson_outline: [
        { heading: "1. Water splitting supplies electrons", takeaway: "O2 is released as a byproduct of replacing PSII electrons." },
        { heading: "2. Electron flow builds a proton battery", takeaway: "Cytochrome b6f concentrates H+ inside the lumen." },
        { heading: "3. ATP & NADPH feed the Calvin cycle", takeaway: "Energy carriers exit into the stroma for carbon fixation." },
      ],
      generated_at: dayAgo(4),
    },
    created_at: dayAgo(5),
    updated_at: dayAgo(4),
  },
  {
    id: "dm-2",
    user_id: "demo-student-maya",
    file_name: "kinematics-handwritten-notes.jpg",
    file_type: "image/jpeg",
    storage_path: "demo/kinematics-handwritten-notes.jpg",
    title: "Handwritten Mechanics & Projectile Notes",
    subject: "Physics",
    summary: "Two pages of class notebook equations covering 1D kinematics, vector decomposition, and parabolic trajectories.",
    topics: [
      { name: "SUVAT / Kinematics", key_points: ["v = v0 + at", "Δx = v0t + 1/2 a t^2", "Only valid for constant acceleration"] },
      { name: "Projectile Decomposition", key_points: ["vx = v cos(θ) stays constant", "ay = -9.8 m/s² throughout flight"] },
    ],
    extracted_content:
      "[Notebook Page 1] Kinematics (constant a): v = v0 + at; Δx = v0t + 0.5at^2; v^2 = v0^2 + 2aΔx. [Notebook Page 2] Projectile launch at angle θ: vx = v cos(θ), vy0 = v sin(θ). Note written in box: 'At top vy = 0, a = 0??' — flagged uncertain by student.",
    extraction_status: "ready",
    error_message: "",
    lab_analysis: {
      content_kind: "handwritten_notes",
      diagram: {
        has_diagram: false,
        summary: "Primarily handwritten equations with a small parabolic arc sketch.",
        labeled_components: [],
        relationships: [],
        potential_label_errors: [],
        component_questions: [],
      },
      handwritten: {
        is_handwritten: true,
        important_concepts: ["Constant Acceleration Equations", "Vector Components", "Independent Horizontal & Vertical Motion"],
        definitions: [
          { term: "Constant acceleration", definition: "Velocity changes by the same amount every second." },
        ],
        equations: ["v = v0 + at", "Δx = v0t + 1/2 a t^2", "vx = v cos(θ)", "vy0 = v sin(θ)"],
        possible_errors: ["Page 2 boxed note asks 'At top vy = 0, a = 0??' — vertical acceleration remains -9.8 m/s², NOT 0."],
        missing_explanations: ["No note clarifying that θ must be measured from the horizontal for vx = v cos(θ)."],
      },
      sections: [
        { label: "Notebook Page 1 — Kinematics Equations", excerpt: "v = v0 + at; Δx = v0t + 0.5at^2; v^2 = v0^2 + 2aΔx" },
        { label: "Notebook Page 2 — Projectile Launch", excerpt: "vx = v cos(θ), vy0 = v sin(θ). Boxed question: At top vy = 0, a = 0??" },
      ],
      analyzed_at: dayAgo(3),
    },
    generated_kits: {},
    created_at: dayAgo(6),
    updated_at: dayAgo(3),
  },
];

let demoThreads: TutorThread[] = [
  {
    id: "dt-1",
    user_id: "demo-student-maya",
    subject: "Physics",
    concept: "Projectile Motion",
    mode: "socratic",
    material_id: "dm-2",
    latest_understanding: "misconception",
    messages: [
      {
        role: "student",
        content: "At the very top of a projectile's arc, the ball stops moving up, so isn't acceleration zero for a split second?",
        at: dayAgo(1),
        mode: "socratic",
      },
      {
        role: "aha",
        content:
          "That's one of the most natural intuitions in physics — and a great catch to test! Suppose vertical acceleration really WERE zero at the peak while vertical velocity is also zero. What would happen to the ball one second later?",
        at: dayAgo(1),
        mode: "socratic",
        check_question: "If both vy = 0 and ay = 0 at the top, could the ball ever start falling back down?",
        understanding_state: "misconception",
        understanding_confidence: "high",
        understanding_evidence: "Student equated instantaneous zero velocity (vy = 0) with zero acceleration (ay = 0).",
        adaptation_note: "Used a Socratic reductio question to let the student expose the contradiction themselves.",
        citations: ["Notebook Page 2 — Projectile Launch"],
      },
    ],
    created_at: dayAgo(1),
    updated_at: dayAgo(1),
  },
];

let demoExams: ExamAttempt[] = [
  {
    id: "dex-1",
    user_id: "demo-student-maya",
    title: "AP Physics Mechanics — Kinematics & Forces Mock",
    subject: "Physics",
    topics: ["Kinematics Equations", "Projectile Motion", "Vectors & Components", "Newton's Second Law"],
    difficulty: "medium",
    duration_minutes: 25,
    question_types: ["mcq", "numerical", "structured", "application"],
    status: "completed",
    questions: [
      {
        id: "q1",
        number: 1,
        topic: "Projectile Motion",
        type: "mcq",
        difficulty: "medium",
        marks: 2,
        prompt: "A ball is launched at 30° above the horizontal. Ignoring air resistance, what is its acceleration at the highest point?",
        options: ["0 m/s²", "9.8 m/s² downward", "9.8 m/s² upward", "4.9 m/s² downward"],
      },
      {
        id: "q2",
        number: 2,
        topic: "Kinematics Equations",
        type: "numerical",
        difficulty: "medium",
        marks: 3,
        prompt: "A car accelerates uniformly from 6 m/s to 22 m/s over 4.0 seconds. Calculate the displacement during these 4.0 seconds.",
        options: [],
      },
      {
        id: "q3",
        number: 3,
        topic: "Vectors & Components",
        type: "structured",
        difficulty: "hard",
        marks: 5,
        prompt: "A 40 N tension force pulls a sled at 35° measured from the VERTICAL.",
        options: [],
        sub_parts: [
          "(a) Determine the horizontal component of tension.",
          "(b) Explain why cos(35°) gives the vertical component here rather than horizontal.",
        ],
      },
      {
        id: "q4",
        number: 4,
        topic: "Newton's Second Law",
        type: "application",
        difficulty: "medium",
        marks: 5,
        prompt: "A 5 kg crate on a frictionless surface is pushed right with 25 N and pulled left with 10 N. Find its acceleration and explain how doubling mass affects it.",
        options: [],
      },
    ],
    answers: {
      q1: { response: "0 m/s²", time_spent_seconds: 18 },
      q2: { response: "a = (22-6)/4 = 4 m/s². d = 6(4) + 0.5(4)(16) = 24 + 32 = 56 m", time_spent_seconds: 195 },
      q3: { response: "(a) 40 cos(35°) = 32.8 N. (b) Horizontal usually uses cosine.", time_spent_seconds: 310 },
      q4: { response: "F_net = 25 - 10 = 15 N right. a = 15/5 = 3 m/s² right. Doubling mass halves acceleration to 1.5 m/s².", time_spent_seconds: 210 },
    },
    overall_score: 67,
    earned_marks: 10,
    total_marks: 15,
    time_spent_seconds: 733,
    started_at: dayAgo(3),
    completed_at: dayAgo(3),
    created_at: dayAgo(3),
    report: {
      question_results: [
        {
          question_id: "q1",
          number: 1,
          topic: "Projectile Motion",
          type: "mcq",
          difficulty: "medium",
          max_marks: 2,
          earned_marks: 0,
          status: "incorrect",
          student_response: "0 m/s²",
          time_spent_seconds: 18,
          model_answer: "9.8 m/s² downward",
          rubric_key_points: ["Gravity remains constant throughout the trajectory", "Zero vertical velocity does not mean zero acceleration"],
          marking_decision: "0/2 — Selected 0 m/s², reflecting the apex velocity/acceleration confusion.",
          reasoning_evaluation: "Answered in 18s without checking net force at the peak.",
          missing_concepts: ["Continuous gravitational acceleration"],
          misconception_detected: "Zero velocity means zero acceleration",
        },
        {
          question_id: "q2",
          number: 2,
          topic: "Kinematics Equations",
          type: "numerical",
          difficulty: "medium",
          max_marks: 3,
          earned_marks: 3,
          status: "full",
          student_response: "a = (22-6)/4 = 4 m/s². d = 6(4) + 0.5(4)(16) = 24 + 32 = 56 m",
          time_spent_seconds: 195,
          model_answer: "56 m",
          rubric_key_points: ["Compute a = 4 m/s² (1 mark)", "Correct kinematic substitution (1 mark)", "Final value 56 m with units (1 mark)"],
          marking_decision: "3/3 — Complete method, correct units, and clean arithmetic.",
          reasoning_evaluation: "Demonstrates dependable equation selection and step execution.",
          missing_concepts: [],
        },
        {
          question_id: "q3",
          number: 3,
          topic: "Vectors & Components",
          type: "structured",
          difficulty: "hard",
          max_marks: 5,
          earned_marks: 2,
          status: "partial",
          student_response: "(a) 40 cos(35°) = 32.8 N. (b) Horizontal usually uses cosine.",
          time_spent_seconds: 310,
          model_answer: "(a) 40 sin(35°) ≈ 22.9 N. (b) Because 35° is adjacent to the vertical axis, cos(35°) gives vertical and sin(35°) gives horizontal.",
          rubric_key_points: ["Identify 35° is adjacent to vertical (2 marks)", "Compute 40 sin(35°) = 22.9 N (2 marks)", "State trig ratio reasoning clearly (1 mark)"],
          marking_decision: "2/5 — Partial credit awarded for correct vector magnitude setup, but defaulted to cos for horizontal without checking angle reference.",
          reasoning_evaluation: "Relied on a memorised shortcut ('horizontal = cos') instead of checking the adjacent side.",
          missing_concepts: ["Reference-axis triangle geometry"],
          misconception_detected: "Assumes horizontal component always uses cosine",
        },
        {
          question_id: "q4",
          number: 4,
          topic: "Newton's Second Law",
          type: "application",
          difficulty: "medium",
          max_marks: 5,
          earned_marks: 5,
          status: "full",
          student_response: "F_net = 25 - 10 = 15 N right. a = 15/5 = 3 m/s² right. Doubling mass halves acceleration to 1.5 m/s².",
          time_spent_seconds: 210,
          model_answer: "a = 3.0 m/s² right; doubling mass halves acceleration to 1.5 m/s² (inverse proportionality).",
          rubric_key_points: ["Net force 15 N right (2 marks)", "a = 3 m/s² right (1 mark)", "Inverse mass-acceleration explanation (2 marks)"],
          marking_decision: "5/5 — Accurate calculation, direction, and proportional reasoning.",
          reasoning_evaluation: "Strong application under timed conditions.",
          missing_concepts: [],
        },
      ],
      topic_breakdown: [
        { topic: "Newton's Second Law", earned: 5, max: 5, percentage: 100, questions: 1 },
        { topic: "Kinematics Equations", earned: 3, max: 3, percentage: 100, questions: 1 },
        { topic: "Vectors & Components", earned: 2, max: 5, percentage: 40, questions: 1 },
        { topic: "Projectile Motion", earned: 0, max: 2, percentage: 0, questions: 1 },
      ],
      difficulty_breakdown: [
        { difficulty: "medium", earned: 8, max: 10, percentage: 80, questions: 3 },
        { difficulty: "hard", earned: 2, max: 5, percentage: 40, questions: 1 },
      ],
      knowledge_gaps: [
        "Resolving angles measured from the vertical axis",
        "Separating velocity from acceleration at trajectory apex",
      ],
      common_mistakes: [
        "Using memorised trig shortcuts ('x = cos') instead of drawing the right triangle",
        "Submitting conceptual MCQs quickly (18s) without checking forces",
      ],
      misconception_patterns: [
        "Zero velocity means zero acceleration",
        "Horizontal component always uses cosine",
      ],
      time_management_analysis:
        "Finished in 12.2 of 25 minutes. Pacing on numerical/application problems was strong, while Q1 was answered hastily (18s) despite having 12+ minutes remaining.",
      revision_priorities: [
        { topic: "Vectors & Components", priority: "high", reason: "Lost 3/5 marks due to vertical-reference angle confusion." },
        { topic: "Projectile Motion", priority: "high", reason: "Apex acceleration misconception resurfaced under exam timing." },
      ],
      readiness_summary:
        "1D kinematics and Newton's 2nd Law are exam-ready (100%). Closing 2D vector decomposition and apex acceleration will lift mock performance significantly.",
      readiness_band: "developing",
      readiness_disclaimer:
        "Evidence-based practice estimate only — not an official predicted exam grade or standardized score.",
    },
  },
];

let demoArenaRuns: ArenaRun[] = [
  {
    id: "dar-1",
    run_type: "daily_challenge",
    title: "Sign Precision Daily Sprint",
    subject: "Mathematics",
    concepts: ["Negative Number Operations", "Quadratic Equations"],
    difficulty: "medium",
    stages: [
      {
        index: 0,
        title: "Distributive Check",
        concept: "Negative Number Operations",
        prompt: "Expand and simplify: -3(2x - 4) + 5x",
        type: "short_answer",
        options: [],
        difficulty: "easy",
        student_response: "-x + 12",
        is_correct: true,
        feedback: "Exact: -6x + 12 + 5x = -x + 12.",
        explanation: "Multiplying -3 by -4 flips the sign to +12.",
      },
      {
        index: 1,
        title: "Discriminant Trap",
        concept: "Quadratic Equations",
        prompt: "How many real solutions does 2x² - 3x - 5 = 0 have?",
        type: "multiple_choice",
        options: ["0 real solutions", "1 real solution", "2 real solutions", "Cannot be determined"],
        difficulty: "medium",
        student_response: "2 real solutions",
        is_correct: true,
        feedback: "Correct — b² - 4ac = 9 - 4(2)(-5) = 9 + 40 = 49 > 0.",
        explanation: "Positive discriminant guarantees two distinct real roots.",
      },
    ],
    current_stage: 1,
    status: "won",
    score: 100,
    completed_at: dayAgo(1),
    created_at: dayAgo(1),
  },
];

let demoWhatIfs: WhatIfScenario[] = [
  {
    id: "dw-1",
    scenario_prompt: "What if I have only 3 days before my Physics exam and 45 minutes per day?",
    scenario_summary:
      "With 135 total minutes across 3 days, highest leverage comes from fixing Vectors & Components and Projectile Motion rather than re-reviewing already-mastered Newton's Second Law.",
    assumptions: [
      "45 focused minutes/day using active recall and timed checks (not passive rereading).",
      "Baseline drawn from Maya's 4 recorded Physics concepts and 67% mechanics mock score.",
      "No new unseen chapters added before the exam.",
    ],
    outcomes: [
      {
        label: "Vectors & Components",
        metric: "Projected mastery range",
        baseline: "61% (40% on mock)",
        projected: "75–85% (planning estimate)",
        rationale: "Focused 35-minute rebuild on vertical vs horizontal angle triangles directly targets the 3 lost marks.",
      },
      {
        label: "Projectile Motion",
        metric: "Projected mastery range",
        baseline: "42% (apex misconception open)",
        projected: "68–78% (planning estimate)",
        rationale: "Two active transfer cycles plus Explain It Back target the zero-acceleration trap.",
      },
      {
        label: "Newton's Second Law",
        metric: "Retention protection",
        baseline: "88% (16d since review)",
        projected: "Hold 82–88% with 10-min refresh",
        rationale: "A brief 10-minute recall check prevents drift without stealing time from weak topics.",
      },
    ],
    recommended_actions: [
      {
        title: "Day 1: Rebuild Vectors & Components (35m)",
        detail: "Practise angle projections from both axes, then run a 10m Newton's 2nd Law refresh.",
        route: "/learn",
        subject: "Physics",
        concept: "Vectors & Components",
      },
      {
        title: "Day 2: Resolve Projectile Motion misconception (45m)",
        detail: "Complete a 6-stage loop + Explain It Back on apex velocity vs acceleration.",
        route: "/explain",
        subject: "Physics",
        concept: "Projectile Motion",
      },
      {
        title: "Day 3: 20-min timed Mechanics Exam Simulator + review",
        detail: "Verify transfer under exam timing and inspect the updated Exam Intelligence Report.",
        route: "/exam",
      },
    ],
    confidence_level: "moderate",
    uncertainty_note:
      "Planning scenario only — actual exam outcomes depend on test format, sleep, and completion quality.",
    baseline_snapshot: { conceptsCount: 12, masteredCount: 4, atRiskCount: 3, openMisconceptions: 2 },
    created_at: dayAgo(1),
  },
];

let demoPlan: StudyPlan = {
  id: "dpl-1",
  title: "AP Physics & Algebra II Adaptive Plan",
  exam_date: dayFromNow(10),
  subjects: ["Physics", "Mathematics", "Biology"],
  topics: ["Projectile Motion", "Vectors & Components", "Quadratic Equations", "Cellular Respiration"],
  daily_minutes: 45,
  goals: "Clear recurring sign and projectile misconceptions before the unit test.",
  strategy_summary:
    "Front-loads weak prerequisites (Negative Number Operations & Vectors) before scheduling timed exam verification.",
  adaptation_log: [
    {
      at: dayAgo(2),
      trigger: "Initial schedule generated",
      summary: "Prioritized 2 open misconceptions and 3 at-risk retention concepts within 45 min/day.",
    },
    {
      at: dayAgo(1),
      trigger: "Adapted after 67% Physics mock exam",
      summary: "Moved Vectors & Components ahead of Conservation of Momentum to close the 3-mark angle-reference gap.",
    },
  ],
  active: true,
  created_at: dayAgo(2),
};

let demoPlanItems: StudyPlanItem[] = [
  {
    id: "dpi-1",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(0),
    subject: "Mathematics",
    topic: "Algebra Foundations",
    concept: "Negative Number Operations",
    activity_type: "learn",
    duration_minutes: 20,
    priority: 1,
    status: "pending",
    rationale: "Prerequisite weakness (48%) driving recurring sign errors in Quadratic Equations.",
    sort_order: 0,
  },
  {
    id: "dpi-2",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(0),
    subject: "Physics",
    topic: "Mechanics",
    concept: "Vectors & Components",
    activity_type: "tutor",
    duration_minutes: 20,
    priority: 1,
    status: "pending",
    rationale: "Mock exam lost 3/5 marks on vertical-axis angle projections.",
    sort_order: 1,
  },
  {
    id: "dpi-3",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(1),
    subject: "Physics",
    topic: "Mechanics",
    concept: "Projectile Motion",
    activity_type: "explain",
    duration_minutes: 20,
    priority: 1,
    status: "pending",
    rationale: "Explain apex acceleration vs velocity to clear active misconception.",
    sort_order: 2,
  },
  {
    id: "dpi-4",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(1),
    subject: "Biology",
    topic: "Cellular Energetics",
    concept: "Cellular Respiration",
    activity_type: "revise",
    duration_minutes: 15,
    priority: 2,
    status: "pending",
    rationale: "14 days since last review — predicted retention dipping below 50%.",
    sort_order: 3,
  },
  {
    id: "dpi-5",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(2),
    subject: "Mathematics",
    topic: "Quadratics",
    concept: "Quadratic Equations",
    activity_type: "arena",
    duration_minutes: 20,
    priority: 2,
    status: "pending",
    rationale: "Verify signed discriminant mastery under escalating Arena stages.",
    sort_order: 4,
  },
  {
    id: "dpi-6",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(3),
    subject: "Physics",
    topic: "Mechanics",
    concept: "Kinematics & Projectiles Mock",
    activity_type: "exam",
    duration_minutes: 25,
    priority: 1,
    status: "pending",
    rationale: "Timed exam simulation to verify improvement over the 67% baseline.",
    sort_order: 5,
  },
  {
    id: "dpi-7",
    plan_id: "dpl-1",
    scheduled_date: dayFromNow(-1),
    subject: "Mathematics",
    topic: "Algebra Foundations",
    concept: "Linear Equations",
    activity_type: "learn",
    duration_minutes: 20,
    priority: 3,
    status: "completed",
    rationale: "Verified mastery achieved (92%).",
    sort_order: 6,
  },
];

let demoClassrooms: Classroom[] = [
  {
    id: "dcl-1",
    teacher_id: "demo-student-maya",
    name: "Period 3 · Honors Physics",
    subject: "Physics",
    grade_level: "Grade 11",
    description: "Mechanics, 2D motion, and energy conservation cohort.",
    join_code: "PHY3H8",
    created_at: dayAgo(20),
  },
];

let demoAssignments: ClassroomAssignment[] = [
  {
    id: "das-1",
    classroom_id: "dcl-1",
    teacher_id: "demo-student-maya",
    title: "Apex Acceleration Diagnostic Check",
    subject: "Physics",
    topic: "Mechanics",
    concept: "Projectile Motion",
    description: "Complete the 6-stage loop and focus on separating horizontal velocity from gravity.",
    activity_type: "learn",
    due_date: dayFromNow(3),
    created_at: dayAgo(2),
  },
  {
    id: "das-2",
    classroom_id: "dcl-1",
    teacher_id: "demo-student-maya",
    title: "Explain Vector Decomposition in Your Own Words",
    subject: "Physics",
    topic: "Mechanics",
    concept: "Vectors & Components",
    description: "Explain how to decide between sin and cos when angles are measured from either axis.",
    activity_type: "explain",
    due_date: dayFromNow(5),
    created_at: dayAgo(1),
  },
];

function buildDemoForgetting(): ForgettingItem[] {
  return [
    {
      id: "dc-2",
      name: "Negative Number Operations",
      subject: "Mathematics",
      topic: "Algebra Foundations",
      mastery: 48,
      retention: 24,
      daysSince: 9,
      status: "needs_review",
      verified: false,
      attempts: 2,
      factors: ["Last reviewed 9 days ago", "Recorded mastery 48%", "Not yet verified by a transfer question"],
      halfLifeDays: 8.5,
      nextReviewInDays: 0,
      nextReviewDate: dayFromNow(0),
      forecast: [
        { day: 0, label: "Today", retention: 24 },
        { day: 3, label: "+3d", retention: 19 },
        { day: 7, label: "+7d", retention: 14 },
        { day: 14, label: "+14d", retention: 8 },
      ],
      weakPrerequisites: [],
    },
    {
      id: "dc-6",
      name: "Projectile Motion",
      subject: "Physics",
      topic: "Mechanics",
      mastery: 42,
      retention: 29,
      daysSince: 6,
      status: "needs_review",
      verified: false,
      attempts: 1,
      factors: ["Last reviewed 6 days ago", "Recorded mastery 42%", "3 hints used", "Not yet verified by a transfer question"],
      halfLifeDays: 7.2,
      nextReviewInDays: 0,
      nextReviewDate: dayFromNow(0),
      forecast: [
        { day: 0, label: "Today", retention: 29 },
        { day: 3, label: "+3d", retention: 22 },
        { day: 7, label: "+7d", retention: 15 },
        { day: 14, label: "+14d", retention: 8 },
      ],
      weakPrerequisites: [{ name: "Vectors & Components", mastery: 61, studied: true }],
    },
    {
      id: "dc-10",
      name: "Cellular Respiration",
      subject: "Biology",
      topic: "Cellular Energetics",
      mastery: 66,
      retention: 38,
      daysSince: 14,
      status: "at_risk",
      verified: false,
      attempts: 2,
      factors: ["Last reviewed 14 days ago", "Recorded mastery 66%", "Not yet verified by a transfer question"],
      halfLifeDays: 16.4,
      nextReviewInDays: 0,
      nextReviewDate: dayFromNow(0),
      forecast: [
        { day: 0, label: "Today", retention: 38 },
        { day: 3, label: "+3d", retention: 33 },
        { day: 7, label: "+7d", retention: 28 },
        { day: 14, label: "+14d", retention: 21 },
      ],
      weakPrerequisites: [],
    },
    {
      id: "dc-7",
      name: "Vectors & Components",
      subject: "Physics",
      topic: "Mechanics",
      mastery: 61,
      retention: 41,
      daysSince: 11,
      status: "at_risk",
      verified: false,
      attempts: 2,
      factors: ["Last reviewed 11 days ago", "Recorded mastery 61%", "Not yet verified by a transfer question"],
      halfLifeDays: 14.8,
      nextReviewInDays: 0,
      nextReviewDate: dayFromNow(0),
      forecast: [
        { day: 0, label: "Today", retention: 41 },
        { day: 3, label: "+3d", retention: 36 },
        { day: 7, label: "+7d", retention: 30 },
        { day: 14, label: "+14d", retention: 21 },
      ],
      weakPrerequisites: [],
    },
    {
      id: "dc-8",
      name: "Newton's Second Law",
      subject: "Physics",
      topic: "Dynamics",
      mastery: 88,
      retention: 62,
      daysSince: 16,
      status: "reinforce",
      verified: true,
      attempts: 3,
      factors: ["Last reviewed 16 days ago", "Recorded mastery 88%", "Verified by a transfer question"],
      halfLifeDays: 31.1,
      nextReviewInDays: 2,
      nextReviewDate: dayFromNow(2),
      forecast: [
        { day: 0, label: "Today", retention: 62 },
        { day: 3, label: "+3d", retention: 58 },
        { day: 7, label: "+7d", retention: 53 },
        { day: 14, label: "+14d", retention: 45 },
      ],
      weakPrerequisites: [{ name: "Vectors & Components", mastery: 61, studied: true }],
    },
    {
      id: "dc-1",
      name: "Linear Equations",
      subject: "Mathematics",
      topic: "Algebra Foundations",
      mastery: 92,
      retention: 88,
      daysSince: 2,
      status: "strong",
      verified: true,
      attempts: 3,
      factors: ["Last reviewed 2 days ago", "Recorded mastery 92%", "Verified by a transfer question"],
      halfLifeDays: 32.1,
      nextReviewInDays: 17,
      nextReviewDate: dayFromNow(17),
      forecast: [
        { day: 0, label: "Today", retention: 88 },
        { day: 3, label: "+3d", retention: 83 },
        { day: 7, label: "+7d", retention: 76 },
        { day: 14, label: "+14d", retention: 65 },
      ],
      weakPrerequisites: [{ name: "Negative Number Operations", mastery: 48, studied: true }],
    },
  ];
}

function buildDemoInsights(): LearningInsight[] {
  return [
    {
      id: "di-1",
      category: "prerequisite_bottleneck",
      severity: "high",
      title: "Negative Number Operations is holding back Quadratic Equations",
      explanation:
        "Your factoring is accurate, but recurring sign-distribution errors from Negative Number Operations (48%) caused the discriminant failure in Quadratic Equations (54%). Fixing the foundation unblocks both Algebra and Kinematics.",
      evidence: [
        "Negative Number Operations mastery: 48% (needs improvement)",
        "Misconception DNA: 'Drops negative when distributing' observed 3 times",
        "Session quote: 'b^2 - 4ac = 9 - 4(1)(-2) = 1'",
      ],
      recommended_action: {
        label: "Rebuild Negative Number Operations",
        route: "/learn",
        subject: "Mathematics",
        concept: "Negative Number Operations",
      },
      related_concepts: ["Negative Number Operations", "Quadratic Equations", "Kinematics Equations"],
    },
    {
      id: "di-2",
      category: "transfer_gap",
      severity: "high",
      title: "Mock exam revealed shortcut reliance on Vectors & Components",
      explanation:
        "You score 100% on 1D Kinematics and Newton's Second Law, but lost 3/5 marks on Q3 of your Physics mock because you defaulted to cosine for horizontal components even when the angle was measured from the vertical.",
      evidence: [
        "AP Physics Mock Exam Q3: 2/5 marks (Vectors & Components)",
        "1D Kinematics & Newton's 2nd Law: 8/8 marks (100%)",
        "Projectile Motion transfer check: incorrect",
      ],
      recommended_action: {
        label: "Inspect Exam Report",
        route: "/exam",
      },
      related_concepts: ["Vectors & Components", "Projectile Motion"],
    },
    {
      id: "di-3",
      category: "retention_risk",
      severity: "medium",
      title: "Newton's Second Law verified twice, but overdue for a retention check",
      explanation:
        "You proved mastery on Newton's Second Law (88%), but 16 days have elapsed since your last check. A 5-minute active recall check locks in retention before the upcoming exam.",
      evidence: [
        "Last reviewed 16 days ago (predicted retention: 62%)",
        "Upcoming Physics & Math exam in 10 days",
      ],
      recommended_action: {
        label: "Run retention check",
        route: "/learn",
        subject: "Physics",
        concept: "Newton's Second Law",
      },
      related_concepts: ["Newton's Second Law", "Conservation of Momentum"],
    },
    {
      id: "di-4",
      category: "momentum",
      severity: "info",
      title: "Explain It Back clarity climbed +34 points across recent attempts",
      explanation:
        "Your explanation quality rose from 57/100 (Projectile Motion) to 85/100 (Chemical Equilibrium) and 91/100 (Photosynthesis Light Reactions), driven by stronger step-by-step causal chains.",
      evidence: [
        "Attempt progression: 57 → 85 → 91 overall score",
        "Zero unsupported assumptions on your latest Biology explanation",
      ],
      recommended_action: {
        label: "Open Explain It Back",
        route: "/explain",
        subject: "Physics",
        concept: "Projectile Motion",
      },
      related_concepts: ["Photosynthesis Light Reactions", "Chemical Equilibrium", "Projectile Motion"],
    },
  ];
}

function buildDemoMissions(): DailyMemoryMission[] {
  return [
    {
      id: "dmm-1",
      concept: "Negative Number Operations",
      subject: "Mathematics",
      activity: "rebuild",
      estimatedMinutes: 10,
      retention: 24,
      status: "needs_review",
      rationale: "Open misconception 'Drops negative when distributing' plus 24% estimated retention.",
      recoveryPrerequisite: null,
    },
    {
      id: "dmm-2",
      concept: "Projectile Motion",
      subject: "Physics",
      activity: "explain",
      estimatedMinutes: 8,
      retention: 29,
      status: "needs_review",
      rationale: "Estimated retention at 29% with shaky prerequisite: Vectors & Components.",
      recoveryPrerequisite: "Vectors & Components",
    },
    {
      id: "dmm-3",
      concept: "Cellular Respiration",
      subject: "Biology",
      activity: "verify",
      estimatedMinutes: 8,
      retention: 38,
      status: "at_risk",
      rationale: "14 days since last review — estimated retention dropped to 38%.",
      recoveryPrerequisite: null,
    },
  ];
}

export const demoStore = {
  listConcepts(): Concept[] {
    return [...DEMO_CONCEPTS];
  },
  listSessions(): LearningSession[] {
    return [...DEMO_SESSIONS];
  },
  listConceptSessions(subject: string, concept: string): LearningSession[] {
    return DEMO_SESSIONS.filter(
      (s) => s.subject.toLowerCase() === subject.toLowerCase() && s.concept.toLowerCase() === concept.toLowerCase(),
    );
  },
  listQuestions(): Question[] {
    return [...DEMO_QUESTIONS];
  },
  listIncorrectQuestions(): Question[] {
    return DEMO_QUESTIONS.filter((q) => q.is_correct === false);
  },
  listMisconceptions(): Misconception[] {
    return DEMO_PATTERNS.map((p) => ({
      id: `m-${p.id}`,
      user_id: p.user_id,
      session_id: p.evidence[0]?.session_id || null,
      subject: p.subject,
      concept: p.concept,
      description: p.description,
      evidence: p.evidence[0]?.quote || "",
      resolved: p.status === "resolved",
      resolved_at: p.resolved_at,
      created_at: p.first_identified,
    }));
  },
  listPatterns(): MisconceptionPattern[] {
    return [...DEMO_PATTERNS];
  },
  listExplanationAttempts(concept?: string): ExplanationAttempt[] {
    if (!concept) return [...demoExplanations];
    return demoExplanations.filter((e) => e.concept.toLowerCase() === concept.toLowerCase());
  },
  listMaterials(): UploadedMaterial[] {
    return [...demoMaterials];
  },
  listKnowledgeGaps(): KnowledgeGap[] {
    return [...demoGaps];
  },
  listTutorThreads(): TutorThread[] {
    return [...demoThreads];
  },
  listExams(): ExamAttempt[] {
    return [...demoExams];
  },
  listWhatIfs(): WhatIfScenario[] {
    return [...demoWhatIfs];
  },
  getActiveStudyPlan(): { plan: StudyPlan | null; items: StudyPlanItem[] } {
    return { plan: demoPlan, items: [...demoPlanItems] };
  },
  updatePlanItemStatus(itemId: string, status: "pending" | "completed" | "missed"): StudyPlanItem[] {
    demoPlanItems = demoPlanItems.map((i) => (i.id === itemId ? { ...i, status } : i));
    return [...demoPlanItems];
  },
  addPlanItem(item: Omit<StudyPlanItem, "id" | "plan_id" | "sort_order">): StudyPlanItem[] {
    demoPlanItems = [
      ...demoPlanItems,
      {
        ...item,
        id: `dpi-${Date.now()}`,
        plan_id: demoPlan.id,
        sort_order: demoPlanItems.length,
      },
    ];
    return [...demoPlanItems];
  },
  deletePlanItem(itemId: string): StudyPlanItem[] {
    demoPlanItems = demoPlanItems.filter((i) => i.id !== itemId);
    return [...demoPlanItems];
  },
  listClassrooms(): { teaching: Classroom[]; enrolled: Classroom[] } {
    return { teaching: [...demoClassrooms], enrolled: [] };
  },
  listClassroomAssignments(classroomId: string): ClassroomAssignment[] {
    return demoAssignments.filter((a) => a.classroom_id === classroomId);
  },

  /* ---------------- Demo API Action Handlers ---------------- */

  getIntelligence(): IntelligencePayload {
    const forgetting = buildDemoForgetting();
    return {
      genome: {
        dimensions: [
          {
            key: "conceptual",
            label: "Conceptual understanding",
            explanation: "Blends recorded mastery (60%) with diagnostic accuracy (40%).",
            basis: "Verified mastery scores and diagnostic answers",
            value: 74,
            sample: 15,
            insufficient: false,
          },
          {
            key: "application",
            label: "Application",
            explanation: "Accuracy on challenge and unseen transfer questions.",
            basis: "Challenge and transfer answers",
            value: 64,
            sample: 11,
            insufficient: false,
          },
          {
            key: "retention",
            label: "Retention",
            explanation: "Compares mastery on return visits against earlier scores.",
            basis: "Concepts studied more than once",
            value: 79,
            sample: 4,
            insufficient: false,
          },
          {
            key: "reasoning",
            label: "Reasoning",
            explanation: "Blends Explain It Back scores (60%) with short-answer accuracy (40%).",
            basis: "Explain It Back scores and short answers",
            value: 78,
            sample: 8,
            insufficient: false,
          },
          {
            key: "consistency",
            label: "Consistency",
            explanation: "Counts separate days and weeks studied over the last 28 days.",
            basis: "Session dates in the last 28 days",
            value: 72,
            sample: 10,
            insufficient: false,
          },
        ],
        evidence: { concepts: 12, sessions: 10, completedSessions: 8, answers: 44, explanations: demoExplanations.length },
      },
      history: [
        { at: dayAgo(21), label: "Dec 1", conceptual: 58, application: 46, retention: null, reasoning: 57, consistency: 42 },
        { at: dayAgo(16), label: "Dec 6", conceptual: 63, application: 52, retention: 71, reasoning: 64, consistency: 55 },
        { at: dayAgo(10), label: "Dec 12", conceptual: 68, application: 58, retention: 75, reasoning: 72, consistency: 64 },
        { at: dayAgo(5), label: "Dec 17", conceptual: 72, application: 61, retention: 78, reasoning: 76, consistency: 70 },
        { at: dayAgo(1), label: "Dec 20", conceptual: 74, application: 64, retention: 79, reasoning: 78, consistency: 72 },
      ],
      forgetting,
      missions: buildDemoMissions(),
      insights: buildDemoInsights(),
      patterns: [...DEMO_PATTERNS],
      explanations: demoExplanations.map((a) => ({
        id: a.id,
        subject: a.subject,
        concept: a.concept,
        mode: a.mode,
        overall: a.overall,
        accuracy: a.accuracy,
        reasoning: a.reasoning,
        application: a.application,
        completeness: a.completeness,
        clarity: a.clarity,
        attempt_number: a.attempt_number,
        created_at: a.created_at,
        words: a.response.trim().split(/\s+/).length,
      })),
      verified: DEMO_CONCEPTS.filter((c) => c.mastery_status === "mastered").map((c) => ({
        id: c.id,
        name: c.name,
        subject: c.subject,
        mastery_score: c.mastery_score,
        attempts: c.attempts,
        last_reviewed: c.last_reviewed,
      })),
      counts: {
        active: 1,
        recurring: 1,
        resolved: 1,
        verified: 4,
        atRisk: 4,
        explanations: demoExplanations.length,
      },
    };
  },

  getCognitiveTwin(): CognitiveTwinPayload {
    const intel = this.getIntelligence();
    return {
      observed: {
        genome: intel.genome,
        avgResponseSeconds: 34.5,
        rushingRate: 28,
        guessingSignals: 2,
        hintRelianceRate: 24,
        avgSessionDurationMin: 12.1,
        diagnosticAccuracy: 78,
        transferAccuracy: 56,
        transferGap: 22,
        byDifficulty: [
          { difficulty: "easy", attempts: 12, accuracy: 92 },
          { difficulty: "medium", attempts: 22, accuracy: 73 },
          { difficulty: "hard", attempts: 10, accuracy: 50 },
        ],
        subjectBreakdown: [
          { subject: "Chemistry", averageMastery: 79, concepts: 1 },
          { subject: "Biology", averageMastery: 75, concepts: 2 },
          { subject: "Mathematics", averageMastery: 70, concepts: 4 },
          { subject: "Physics", averageMastery: 66, concepts: 4 },
        ],
        explanationQuality: {
          count: demoExplanations.length,
          avgOverall: 78,
          avgAccuracy: 78,
          avgReasoning: 77,
          avgApplication: 75,
          avgClarity: 85,
        },
        examAverage: 67,
        examCount: 1,
        tutorSignals: { misconception: 1, understands: 2, partial: 1 },
        openPatternsCount: 2,
        resolvedPatternsCount: 1,
        observedBehaviours: [
          {
            signal: "Fast incorrect responses on conceptual MCQs (possible rushing)",
            severity: "watch",
            evidence: "28% of timed misses occurred in ≤12 seconds, including Physics Mock Q1 (18s).",
          },
          {
            signal: "Stronger recall than novel transfer (+22pt gap)",
            severity: "watch",
            evidence: "78% accuracy on initial diagnostics vs 56% on unseen transfer verification.",
          },
          {
            signal: "Strong mechanistic verbal/written explanations",
            severity: "positive",
            evidence: "Explain It Back clarity averages 85/100 and climbed +34 points across recent attempts.",
          },
          {
            signal: "Demonstrated misconception recovery",
            severity: "positive",
            evidence: "Resolved 'Equilibrium means equal concentrations' after verified transfer check.",
          },
        ],
      },
      history: intel.history,
      synthesis: {
        thinking_profile: {
          headline: "Strong mechanistic narrator who occasionally rushes symbolic setup",
          observed_summary:
            "Across 10 sessions, 44 graded answers, and 1 mock exam, Maya performs strongest when explaining biological and chemical mechanisms step by step (85–91/100), while losing marks in Physics and Algebra on quick sign/axis assumptions.",
          ai_hypotheses: [
            "Hypothesis: Pausing 10 seconds to draw axes or bracket signs before computing may recover most lost Algebra/Physics marks.",
            "Hypothesis: Switching from formula shortcuts ('x = cos') to quick mental sketches improves unseen transfer performance.",
          ],
        },
        strengths: [
          {
            title: "Causal mechanism explanations",
            detail: "Traces multi-step biological and chemical chains cleanly without falling back on rote definitions.",
            evidence: "Photosynthesis Explain It Back 91/100; Chemical Equilibrium 85/100.",
          },
          {
            title: "1D procedural execution",
            detail: "Executes standard linear, kinematics, and 1D force equations cleanly with zero hint dependence.",
            evidence: "Linear Equations 92%, Newton's Second Law 88%, Mock Q2 & Q4 8/8 marks.",
          },
        ],
        weaknesses: [
          {
            title: "Signed algebra distribution",
            detail: "Drops negative signs inside brackets and inside -4ac when working quickly.",
            evidence: "Recurring pattern (3x) blocking Quadratic Equations (54%).",
          },
          {
            title: "Shortcut reliance in 2D physics",
            detail: "Defaults to memorised rules (vy=0 ⇒ a=0, horizontal=cos) instead of checking forces or reference axes.",
            evidence: "Lost 5/7 marks across Projectile Motion & Vectors on the Physics mock.",
          },
        ],
        learning_behaviours: [
          {
            pattern: "Fast MCQ submission under pressure",
            basis: "observed",
            explanation: "Timed misses cluster under 12s while deliberate 3-minute responses score near 100%.",
          },
          {
            pattern: "Responds well to Socratic contradiction prompts",
            basis: "hypothesis",
            explanation: "Working hypothesis from tutor history: testing edge cases surfaces hidden shortcuts faster than re-reading notes.",
          },
        ],
        recommendations: [
          {
            action: "Run a 10-minute bracket-sign drill on Negative Number Operations",
            why: "Eliminates the #1 prerequisite blocker across Quadratics and Kinematics.",
            target_subject: "Mathematics",
            target_concept: "Negative Number Operations",
          },
          {
            action: "Use Visual Thinker mode in Live Tutor for Vectors & Components",
            why: "Replaces 'horizontal = cos' shortcut with reference-axis triangle sketching.",
            target_subject: "Physics",
            target_concept: "Vectors & Components",
          },
        ],
      },
      generated_at: dayAgo(1),
      disclaimer:
        "DEMO SANDBOX · Pre-generated sample Cognitive Twin for Maya Lin. Does not measure intelligence or diagnose psychological conditions. Sign in to generate a live AI synthesis from your own records.",
    };
  },

  discoverKnowledgeGaps(): { gaps: KnowledgeGap[]; empty: boolean } {
    return { gaps: [...demoGaps], empty: false };
  },

  recommendNext(): { recommendations: RecommendationItem[]; empty: boolean } {
    return {
      recommendations: [
        {
          subject: "Mathematics",
          concept: "Negative Number Operations",
          reason: "At 48% mastery and linked to 3 recurring sign-distribution errors in Quadratics.",
          focus: "weak",
        },
        {
          subject: "Physics",
          concept: "Vectors & Components",
          reason: "Mock exam lost 3/5 marks on vertical-reference angles; unblocks Projectile Motion.",
          focus: "weak",
        },
        {
          subject: "Biology",
          concept: "Cellular Respiration",
          reason: "Last reviewed 14 days ago — estimated retention dipped to 38%.",
          focus: "review",
        },
      ],
      empty: false,
    };
  },

  buildRevisionPlan(): { items: RevisionPlanItem[]; summary: string; empty: boolean } {
    return {
      summary: "Focus first on clearing your two open misconceptions before refreshing overdue Biology and Physics mastery.",
      items: [
        {
          subject: "Mathematics",
          concept: "Negative Number Operations",
          reason: "Recurring sign-distribution errors (3x) and 24% estimated retention.",
          priority: 1,
        },
        {
          subject: "Physics",
          concept: "Projectile Motion",
          reason: "Open apex-acceleration misconception plus failed transfer check.",
          priority: 1,
        },
        {
          subject: "Physics",
          concept: "Vectors & Components",
          reason: "Lost 3/5 marks on recent timed mock exam.",
          priority: 2,
        },
        {
          subject: "Biology",
          concept: "Cellular Respiration",
          reason: "14 days since review; quick verification prevents drift.",
          priority: 3,
        },
      ],
      empty: false,
    };
  },

  liveTutorTurn(input: {
    threadId?: string;
    subject?: string;
    concept?: string;
    mode?: TutorMode;
    materialId?: string | null;
    message: string;
  }) {
    const mode: TutorMode = input.mode || "socratic";
    const lower = input.message.toLowerCase();
    let state: UnderstandingState = "partial";
    let evidence = "Shows partial intuition — probing causal mechanism next.";
    const adaptation = `Adapted reply using ${mode.replace(/_/g, " ")} mode (Demo sample response).`;
    let reply = "";
    let checkQuestion = "";

    if (/don't get|confused|stuck|help|zero|start over/i.test(lower)) {
      state = "needs_reexplanation";
      evidence = "Explicitly asked for a clearer breakdown from fundamentals.";
      reply =
        "[Demo Sample] Let's reset completely. Think of a ball tossed straight up like a bank account losing $9.80 every single second: even at the exact instant your balance hits $0, the automatic -$9.80/sec deduction never stops — that's why the next second goes negative (falling downward).";
      checkQuestion = "If vertical velocity starts at +19.6 m/s upward, what is vy after 1s, 2s, and 3s?";
    } else if (/just|formula|always|memor|cos/i.test(lower)) {
      state = "memorised";
      evidence = "Cited a shortcut rule without verifying how it depends on the scenario setup.";
      reply =
        "[Demo Sample] Careful — relying on a formula shortcut breaks whenever a problem rotates the reference axis. Draw the right triangle first: whichever component touches the given angle gets cosine, and the opposite side gets sine.";
      checkQuestion = "If a 50 N cable makes a 25° angle with the ceiling (horizontal), which component is 50 sin(25°)?";
    } else if (/zero|stops|no accel|cancel/i.test(lower)) {
      state = "misconception";
      evidence = "Equated zero instantaneous velocity with zero acceleration.";
      reply =
        "[Demo Sample] Look closely at the forces at the apex: Earth hasn't turned off gravity! Velocity is instantaneously 0 m/s, but acceleration is the RATE OF CHANGE of velocity — which stays -9.8 m/s² so velocity can reverse from positive to negative.";
      checkQuestion = "In your own words, what is the difference between velocity being zero and velocity changing?";
    } else if (/because|since|therefore|gradient|gravity stays|rate/i.test(lower) && input.message.length > 45) {
      state = "understands";
      evidence = "Connected causal mechanism accurately in your own words.";
      reply =
        "[Demo Sample] Solid reasoning — you tied the behavior directly to the underlying cause rather than a surface cue. Let's stress-test that model with an unfamiliar twist so we know it transfers.";
      checkQuestion = "How would your answer change if the same launch happened on the Moon where g ≈ 1.6 m/s²?";
    } else {
      const modeIntro: Record<TutorMode, string> = {
        eli10: "[Demo Sample · ELI10] Picture two invisible referees: one only watches sideways speed (never changes), the other only pulls downward every second.",
        step_by_step: "[Demo Sample · Step-by-Step] Step 1: List knowns along x and y separately. Step 2: Lock ax = 0 and ay = -9.8 m/s². Step 3: Solve time from y, then plug into x.",
        real_world: "[Demo Sample · Real World] Think of a basketball arc: its forward speed stays nearly steady while gravity curves the vertical drop smoothly.",
        visual: "[Demo Sample · Visual] Sketch two parallel columns — [X: constant arrow →] and [Y: arrow shrinks ↑ → 0 → grows ↓] — connected only by shared time t.",
        socratic: "[Demo Sample · Socratic] Good start. Before we compute anything, which physical force acts horizontally once the object leaves your hand?",
        exam_prep: "[Demo Sample · Exam Prep] Examiners award 1 mark for explicitly stating ax = 0 and ay = -9.8 m/s² separately before substituting values.",
        challenge_me: "[Demo Sample · Challenge] Now push it further: what launch angle maximizes height vs horizontal range, and why aren't they the same?",
        from_zero: "[Demo Sample · From Zero] Start with one rule: motion in perpendicular directions is independent — gravity only changes up/down speed.",
      };
      reply = modeIntro[mode];
      checkQuestion = "Test yourself: if horizontal speed doubles while launch height stays identical, does time to hit the ground change?";
    }

    const ts = new Date().toISOString();
    const concept = input.concept || "Projectile Motion";
    const subject = input.subject || "Physics";
    let thread = demoThreads.find((t) => t.id === input.threadId);
    if (!thread) {
      thread = {
        id: `dt-${Date.now()}`,
        user_id: "demo-student-maya",
        subject,
        concept,
        mode,
        material_id: input.materialId ?? null,
        latest_understanding: state,
        messages: [],
        created_at: ts,
        updated_at: ts,
      };
      demoThreads = [thread, ...demoThreads];
    }
    thread.mode = mode;
    thread.latest_understanding = state;
    thread.updated_at = ts;
    thread.messages = [
      ...thread.messages,
      { role: "student", content: input.message, at: ts, mode },
      {
        role: "aha",
        content: reply,
        at: ts,
        mode,
        check_question: checkQuestion,
        understanding_state: state,
        understanding_confidence: "moderate",
        understanding_evidence: evidence,
        adaptation_note: adaptation,
        citations: input.materialId ? ["Demo source note (sign in for live grounded AI)"] : [],
      },
    ];
    return {
      thread: { ...thread },
      turn: {
        understanding_state: state,
        understanding_confidence: "moderate" as const,
        understanding_evidence: evidence,
        adaptation_note: adaptation,
        reply,
        check_question: checkQuestion,
      },
    };
  },

  evaluateExplanation(input: { subject: string; concept: string; response: string; mode?: ExplainMode }) {
    const words = input.response.trim().split(/\s+/).filter(Boolean).length;
    const hasCausal = /because|therefore|causes|leads to|so that|results in|gradient|force|rate/i.test(input.response);
    const hasExample = /for example|suppose|if you|imagine|e\.g\.|instance|when a/i.test(input.response);
    const accuracy = hasCausal ? 84 : 68;
    const reasoning = hasCausal ? 82 : 58;
    const application = hasExample ? 85 : 60;
    const completeness = words >= 35 && hasCausal ? 80 : 62;
    const clarity = 84;
    const overall = Math.round(accuracy * 0.3 + reasoning * 0.25 + application * 0.2 + completeness * 0.15 + clarity * 0.1);
    const attempt: ExplanationAttempt = {
      id: `de-${Date.now()}`,
      user_id: "demo-student-maya",
      subject: input.subject || "General",
      concept: input.concept,
      mode: input.mode || "written",
      prompt: `Explain ${input.concept} in your own words.`,
      response: input.response,
      accuracy,
      reasoning,
      application,
      completeness,
      clarity,
      overall,
      strengths: [hasCausal ? "Included causal 'why' connectors rather than bare recall" : "Named the core topic clearly"],
      correct_reasoning: [hasCausal ? "Explained the underlying mechanism rather than just stating a rule" : "Clear opening framing"],
      gaps: hasExample ? [] : ["Add a concrete worked example or unfamiliar scenario to prove transfer"],
      missing_reasoning: hasCausal ? [] : ["State WHY the mechanism behaves this way, not only what happens"],
      incorrect_assumptions: [],
      suggestions: [
        "Note: Demo Sandbox rubric estimate — sign in for live AI line-by-line claim verification.",
        "Include one edge case where naive shortcuts fail.",
      ],
      feedback: `[Demo Sandbox Estimate] Scored ${overall}/100 across 5 rubric dimensions without rewarding raw word count. Sign in for live AI semantic evaluation of every claim.`,
      attempt_number: demoExplanations.filter((e) => e.concept.toLowerCase() === input.concept.toLowerCase()).length + 1,
      session_id: null,
      evaluated_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    demoExplanations = [attempt, ...demoExplanations];
    return { attempt, genome: this.getIntelligence().genome };
  },

  askMaterialSource(materialId: string, question: string) {
    const mat = demoMaterials.find((m) => m.id === materialId) ?? demoMaterials[0];
    return {
      answer: `[Demo Sandbox Grounded Answer] Based on "${mat.title}", ${mat.summary} Specifically regarding "${question.slice(0, 80)}": ${mat.lab_analysis?.sections?.[0]?.excerpt || mat.extracted_content.slice(0, 220)} Sign in for live AI source-grounded Q&A on your own uploaded files.`,
      covered_in_source: true,
      citations: (mat.lab_analysis?.sections ?? []).slice(0, 2).map((s) => ({
        section: s.label,
        quote: s.excerpt,
      })),
      follow_up_question: `Can you explain how the main mechanism in "${mat.title}" changes if one input is removed?`,
    };
  },

  generateExam(input: {
    subject: string;
    topics: string[];
    difficulty: Difficulty;
    questionCount: number;
    durationMinutes: number;
    questionTypes: ExamQuestionType[];
  }): { exam: ExamAttempt } {
    const topic = input.topics[0] || input.subject;
    const exam: ExamAttempt = {
      id: `dex-${Date.now()}`,
      user_id: "demo-student-maya",
      title: `${input.subject}: ${topic} (Demo Practice Paper)`,
      subject: input.subject,
      topics: input.topics,
      difficulty: input.difficulty,
      duration_minutes: input.durationMinutes,
      question_types: input.questionTypes,
      status: "in_progress",
      questions: [
        {
          id: "q1",
          number: 1,
          topic,
          type: "mcq",
          difficulty: "easy",
          marks: 2,
          prompt: `[Demo Exam] Which statement best explains why ${topic} behaves consistently across different scenarios?`,
          options: [
            "It relies on an underlying invariant relationship rather than surface numbers",
            "It only holds when values are positive integers",
            "It requires memorising a unique formula per problem",
            "It ignores boundary conditions",
          ],
        },
        {
          id: "q2",
          number: 2,
          topic: input.topics[1] || topic,
          type: "short_answer",
          difficulty: input.difficulty,
          marks: 3,
          prompt: `[Demo Exam] Identify one common misconception students make in ${input.topics[1] || topic} and explain why it leads to the wrong conclusion.`,
          options: [],
        },
        {
          id: "q3",
          number: 3,
          topic,
          type: "application",
          difficulty: "hard",
          marks: 5,
          prompt: `[Demo Exam] Apply ${topic} to an unfamiliar real-world scenario and justify each step of your reasoning clearly.`,
          options: [],
        },
      ],
      answers: {},
      report: null,
      overall_score: null,
      total_marks: 10,
      earned_marks: 0,
      time_spent_seconds: 0,
      started_at: new Date().toISOString(),
      completed_at: null,
      created_at: new Date().toISOString(),
    };
    demoExams = [exam, ...demoExams];
    return { exam };
  },

  submitExam(input: {
    examId: string;
    timeSpentSeconds: number;
    answers: Record<string, { response: string; time_spent_seconds?: number }>;
  }): { exam: ExamAttempt } {
    const existing = demoExams.find((e) => e.id === input.examId);
    if (!existing) throw new Error("Demo exam not found.");
    const results = existing.questions.map((q) => {
      const resp = (input.answers[q.id]?.response || "").trim();
      const earned = !resp
        ? 0
        : q.type === "mcq"
          ? resp === q.options[0]
            ? q.marks
            : 0
          : resp.length > 40
            ? Math.max(1, q.marks - 1)
            : Math.max(1, Math.floor(q.marks / 2));
      return {
        question_id: q.id,
        number: q.number,
        topic: q.topic,
        type: q.type,
        difficulty: q.difficulty,
        max_marks: q.marks,
        earned_marks: earned,
        status: (!resp ? "unanswered" : earned >= q.marks ? "full" : earned > 0 ? "partial" : "incorrect") as
          | "full"
          | "partial"
          | "incorrect"
          | "unanswered",
        student_response: resp,
        time_spent_seconds: input.answers[q.id]?.time_spent_seconds ?? 20,
        model_answer: q.type === "mcq" ? q.options[0] : "Clear mechanistic explanation citing underlying principle + edge case.",
        rubric_key_points: ["Core mechanism identified", "Stepwise justification", "Transfer to context"],
        marking_decision: !resp
          ? "0 marks — No answer submitted."
          : `[Demo Sandbox Grading] Awarded ${earned}/${q.marks} marks. Sign in for live AI rubric evaluation.`,
        reasoning_evaluation: resp ? "Demonstrated attempt at conceptual reasoning." : "Unanswered.",
        missing_concepts: earned < q.marks ? ["Explicit boundary-condition check"] : [],
      };
    });
    const earnedTotal = results.reduce((s, r) => s + r.earned_marks, 0);
    const overall = Math.round((earnedTotal / Math.max(1, existing.total_marks)) * 100);
    const updated: ExamAttempt = {
      ...existing,
      status: "completed",
      answers: input.answers,
      earned_marks: earnedTotal,
      overall_score: overall,
      time_spent_seconds: input.timeSpentSeconds,
      completed_at: new Date().toISOString(),
      report: {
        question_results: results,
        topic_breakdown: existing.topics.map((t) => {
          const subset = results.filter((r) => r.topic === t);
          const e = subset.reduce((s, r) => s + r.earned_marks, 0);
          const m = subset.reduce((s, r) => s + r.max_marks, 0);
          return { topic: t, earned: e, max: m, percentage: m ? Math.round((e / m) * 100) : 0, questions: subset.length };
        }),
        difficulty_breakdown: [
          { difficulty: "easy", earned: results[0]?.earned_marks ?? 0, max: 2, percentage: Math.round(((results[0]?.earned_marks ?? 0) / 2) * 100), questions: 1 },
          { difficulty: "medium", earned: results[1]?.earned_marks ?? 0, max: 3, percentage: Math.round(((results[1]?.earned_marks ?? 0) / 3) * 100), questions: 1 },
          { difficulty: "hard", earned: results[2]?.earned_marks ?? 0, max: 5, percentage: Math.round(((results[2]?.earned_marks ?? 0) / 5) * 100), questions: 1 },
        ],
        knowledge_gaps: ["Verify boundary conditions on multi-step application items"],
        common_mistakes: ["Skipping explicit justification for why each step holds"],
        misconception_patterns: [],
        time_management_analysis: `Completed in ${Math.max(1, Math.round(input.timeSpentSeconds / 60))} min out of ${existing.duration_minutes} min allowed.`,
        revision_priorities: existing.topics.slice(0, 2).map((t) => ({
          topic: t,
          priority: "high" as const,
          reason: "Re-test in an unseen application prompt to verify transfer.",
        })),
        readiness_summary: `[Demo Sandbox] Scored ${overall}% (${earnedTotal}/${existing.total_marks}). Sign in for full live AI rubric grading.`,
        readiness_band: overall >= 80 ? "strong_readiness" : overall >= 60 ? "developing" : "early_foundation",
        readiness_disclaimer: "Demo Sandbox estimate — not an official predicted exam grade.",
      },
    };
    demoExams = demoExams.map((e) => (e.id === existing.id ? updated : e));
    return { exam: updated };
  },

  getArenaState(): ArenaStatePayload {
    return {
      progress: {
        verified_streak: 4,
        longest_streak: 6,
        last_verified_date: dayFromNow(0),
        difficulty_tier: "advanced",
        bosses_defeated: 1,
        daily_completed: 5,
        weekly_completed: 2,
      },
      achievements: [
        {
          key: "first_verified_mastery",
          title: "First Verified Mastery",
          description: "Prove genuine understanding by passing an unseen transfer check.",
          unlocked: true,
          unlocked_at: dayAgo(21),
          evidence: "Verified mastery on 4 concepts, including Linear Equations.",
        },
        {
          key: "misconception_resolver",
          title: "Misconception Resolver",
          description: "Eliminate a previously diagnosed reasoning error through verified re-assessment.",
          unlocked: true,
          unlocked_at: dayAgo(8),
          evidence: "Resolved 'Equilibrium means equal concentrations'.",
        },
        {
          key: "consistent_reviser",
          title: "Consistent Reviser",
          description: "Complete verified learning or revision sessions across at least 3 separate days.",
          unlocked: true,
          unlocked_at: dayAgo(5),
          evidence: "4-day verified learning streak.",
        },
        {
          key: "transfer_proven",
          title: "Knowledge Transfer",
          description: "Apply concepts successfully to unseen transfer problems across 3+ sessions.",
          unlocked: true,
          unlocked_at: dayAgo(2),
          evidence: "4 transfer-verified concepts completed.",
        },
        {
          key: "explanation_growth",
          title: "Clarity Breakthrough",
          description: "Improve your Explain It Back score by at least +10 points.",
          unlocked: true,
          unlocked_at: dayAgo(4),
          evidence: "Clarity climbed from 57 to 91 across recent explanations.",
        },
        {
          key: "boss_slayer",
          title: "Synthesis Challenger",
          description: "Clear a multi-stage Boss Battle connecting multiple related concepts.",
          unlocked: true,
          unlocked_at: dayAgo(3),
          evidence: "Defeated 1 multi-concept Boss Battle.",
        },
      ],
      subjectMissions: [
        { subject: "Mathematics", mastered: 2, target: 4, percent: 50, nextConcept: "Negative Number Operations" },
        { subject: "Physics", mastered: 1, target: 4, percent: 25, nextConcept: "Projectile Motion" },
        { subject: "Biology", mastered: 1, target: 3, percent: 33, nextConcept: "Cellular Respiration" },
        { subject: "Chemistry", mastered: 0, target: 3, percent: 0, nextConcept: "Chemical Equilibrium" },
      ],
      runs: [...demoArenaRuns],
    };
  },

  startArenaRun(input: { runType: ArenaRun["run_type"]; subject?: string; difficulty?: Difficulty }): { run: ArenaRun } {
    const subj = input.subject || "Physics";
    const run: ArenaRun = {
      id: `dar-${Date.now()}`,
      run_type: input.runType,
      title:
        input.runType === "boss_battle"
          ? `${subj} Synthesis Boss Battle (Demo)`
          : `${subj} ${input.runType.replace(/_/g, " ")} (Demo)`,
      subject: subj,
      concepts: subj === "Physics" ? ["Vectors & Components", "Projectile Motion", "Newton's Second Law"] : ["Negative Number Operations", "Quadratic Equations"],
      difficulty: input.difficulty || "medium",
      stages: [
        {
          index: 0,
          title: "Stage 1 · Foundation Gate",
          concept: subj === "Physics" ? "Vectors & Components" : "Negative Number Operations",
          prompt:
            subj === "Physics"
              ? "A 20 N force acts at 30° from the VERTICAL. Which expression gives its HORIZONTAL component?"
              : "Simplify -4(x - 3) cleanly.",
          type: "multiple_choice",
          options:
            subj === "Physics"
              ? ["20 sin(30°)", "20 cos(30°)", "20 tan(30°)", "20 / sin(30°)"]
              : ["-4x + 12", "-4x - 12", "-4x - 3", "4x + 12"],
          difficulty: "easy",
        },
        {
          index: 1,
          title: "Stage 2 · Misconception Breaker",
          concept: subj === "Physics" ? "Projectile Motion" : "Quadratic Equations",
          prompt:
            subj === "Physics"
              ? "At the highest point of a projectile's arc (vy = 0), what is the vertical acceleration?"
              : "Evaluate b² - 4ac for x² + 2x - 3 = 0.",
          type: "multiple_choice",
          options:
            subj === "Physics"
              ? ["-9.8 m/s² (downward)", "0 m/s²", "+9.8 m/s² (upward)", "Depends on mass"]
              : ["16", "-8", "8", "4"],
          difficulty: "medium",
        },
        {
          index: 2,
          title: "Stage 3 · Synthesis Finale",
          concept: subj === "Physics" ? "Newton's Second Law" : "Quadratic Equations",
          prompt:
            subj === "Physics"
              ? "Two identical balls are released from the same height: Ball A drops straight down, Ball B is launched horizontally at 12 m/s. Which hits the flat floor first (no air drag)?"
              : "Why does a negative discriminant imply no real x-intercepts on the graph of a parabola?",
          type: "multiple_choice",
          options:
            subj === "Physics"
              ? ["Both hit at the exact same time", "Ball A hits first", "Ball B hits first", "Cannot determine without mass"]
              : [
                  "Square root of a negative number has no real value, so the curve never crosses y = 0",
                  "The parabola is always upside down",
                  "The slope becomes zero everywhere",
                  "a must equal zero",
                ],
          difficulty: "hard",
        },
      ],
      current_stage: 0,
      status: "active",
      score: 0,
      completed_at: null,
      created_at: new Date().toISOString(),
    };
    demoArenaRuns = [run, ...demoArenaRuns];
    return { run };
  },

  submitArenaAnswer(runId: string, stageIndex: number, response: string) {
    const run = demoArenaRuns.find((r) => r.id === runId);
    if (!run) throw new Error("Demo Arena run not found.");
    const stage = run.stages[stageIndex];
    const expected = stage.options[0] || "";
    const correct = response.trim().toLowerCase() === expected.trim().toLowerCase();
    const updatedStages = run.stages.map((s, idx) =>
      idx === stageIndex
        ? {
            ...s,
            student_response: response,
            is_correct: correct,
            feedback: correct
              ? "[Demo] Spot on — clean conceptual reasoning."
              : `[Demo] Not quite — the correct answer is "${expected}".`,
            explanation: `Core idea tested: ${s.concept}.`,
          }
        : s,
    );
    const answered = updatedStages.filter((s) => typeof s.is_correct === "boolean");
    const score = Math.round((answered.filter((s) => s.is_correct).length / updatedStages.length) * 100);
    const done = answered.length >= updatedStages.length;
    const updated: ArenaRun = {
      ...run,
      stages: updatedStages,
      current_stage: Math.min(updatedStages.length - 1, stageIndex + 1),
      status: done ? (score >= 65 ? "won" : "failed") : "active",
      score,
      completed_at: done ? new Date().toISOString() : null,
    };
    demoArenaRuns = demoArenaRuns.map((r) => (r.id === runId ? updated : r));
    return {
      run: updated,
      grade: {
        correct,
        feedback: updatedStages[stageIndex].feedback || "",
        correct_answer: expected,
        explanation: updatedStages[stageIndex].explanation || "",
      },
    };
  },

  runWhatIf(scenarioPrompt: string): { scenario: WhatIfScenario } {
    const scenario: WhatIfScenario = {
      id: `dw-${Date.now()}`,
      scenario_prompt: scenarioPrompt,
      scenario_summary: `[Demo Sandbox Simulation] Modeling "${scenarioPrompt}" against Maya's 12 recorded concepts and 2 open misconceptions suggests prioritizing prerequisite repair before breadth review.`,
      assumptions: [
        "Demo Sandbox scenario — sign in for live AI modeling against your personal data.",
        "Assumes active diagnostic & transfer practice rather than passive re-reading.",
        "Uses current baseline: 4 mastered concepts, 2 open misconceptions, 4 at-risk retention items.",
      ],
      outcomes: [
        {
          label: "Prerequisite Bottlenecks",
          metric: "Risk reduction",
          baseline: "2 high-severity gaps open",
          projected: "0–1 open within 5 days",
          rationale: "Addressing Negative Number Operations & Vectors first removes cascading errors.",
        },
        {
          label: "Retention Stability",
          metric: "Average estimated retention",
          baseline: "47% across 6 tracked items",
          projected: "68–76% (illustrative range)",
          rationale: "Short spaced recall checks stabilize forgetting half-life on mastered topics.",
        },
      ],
      recommended_actions: [
        {
          title: "Start with highest-leverage weak prerequisite",
          detail: "Run a 15-minute diagnostic loop on Negative Number Operations or Vectors & Components.",
          route: "/learn",
          subject: "Physics",
          concept: "Vectors & Components",
        },
        {
          title: "Schedule tasks inside Adaptive Study Planner",
          detail: "Lock the simulated cadence into your 7-day rolling schedule.",
          route: "/planner",
        },
      ],
      confidence_level: "moderate",
      uncertainty_note:
        "Illustrative planning scenario from Demo Sandbox — not a guaranteed prediction or official grade.",
      baseline_snapshot: { conceptsCount: 12, masteredCount: 4 },
      created_at: new Date().toISOString(),
    };
    demoWhatIfs = [scenario, ...demoWhatIfs];
    return { scenario };
  },

  adaptStudyPlan(trigger: string) {
    demoPlan = {
      ...demoPlan,
      strategy_summary: `[Demo Rebalanced] Reprioritized schedule in response to: "${trigger}". High-risk concepts moved to today.`,
      adaptation_log: [
        ...demoPlan.adaptation_log,
        { at: new Date().toISOString(), trigger, summary: "Re-ordered pending tasks to protect high-risk concepts." },
      ],
    };
    return { plan: { ...demoPlan }, items: [...demoPlanItems] };
  },

  getClassroomIntelligence(classroomId: string): {
    classroom: Classroom;
    assignments: ClassroomAssignment[];
    intelligence: ClassroomIntelligence;
  } {
    const classroom = demoClassrooms.find((c) => c.id === classroomId) ?? demoClassrooms[0];
    return {
      classroom,
      assignments: demoAssignments.filter((a) => a.classroom_id === classroom.id),
      intelligence: {
        enrolledStudents: 24,
        activeStudents: 21,
        averageMastery: 68,
        privacyMode: "anonymized_aggregate",
        smallCohortNotice: null,
        masteryDistribution: [
          { bucket: "Mastered (80–100%)", count: 9 },
          { bucket: "Developing (60–79%)", count: 7 },
          { bucket: "Needs work (40–59%)", count: 5 },
          { bucket: "Struggling (<40%)", count: 3 },
        ],
        misunderstoodConcepts: [
          { concept: "Projectile Motion", averageMastery: 49, affectedStudents: 19, strugglingCount: 12 },
          { concept: "Vectors & Components", averageMastery: 57, affectedStudents: 21, strugglingCount: 9 },
          { concept: "Kinematics Equations", averageMastery: 74, affectedStudents: 21, strugglingCount: 4 },
          { concept: "Newton's Second Law", averageMastery: 83, affectedStudents: 20, strugglingCount: 2 },
        ],
        commonMisconceptions: [
          { name: "Zero velocity means zero acceleration", concept: "Projectile Motion", occurrences: 16, affectedStudents: 13 },
          { name: "Horizontal component always uses cosine", concept: "Vectors & Components", occurrences: 12, affectedStudents: 10 },
          { name: "Heavier objects fall faster without air drag", concept: "Kinematics Equations", occurrences: 6, affectedStudents: 5 },
        ],
        conceptsNeedingTeaching: [
          { concept: "Projectile Motion", averageMastery: 49, affectedStudents: 19, strugglingCount: 12 },
          { concept: "Vectors & Components", averageMastery: 57, affectedStudents: 21, strugglingCount: 9 },
        ],
        progressTrend: [
          { label: "Nov 28", averageMastery: 54, sessions: 18 },
          { label: "Dec 5", averageMastery: 60, sessions: 26 },
          { label: "Dec 12", averageMastery: 64, sessions: 31 },
          { label: "Dec 19", averageMastery: 68, sessions: 29 },
        ],
      },
    };
  },

  createClassroom(input: { name: string; subject: string; grade_level?: string; description?: string }) {
    const room: Classroom = {
      id: `dcl-${Date.now()}`,
      teacher_id: "demo-student-maya",
      name: input.name,
      subject: input.subject,
      grade_level: input.grade_level || "Grade 11",
      description: input.description || "",
      join_code: `DEMO${Math.floor(10 + Math.random() * 89)}`,
      created_at: new Date().toISOString(),
    };
    demoClassrooms = [room, ...demoClassrooms];
    return { classroom: room };
  },

  createAssignment(input: {
    classroomId: string;
    title: string;
    subject: string;
    topic?: string;
    concept: string;
    description?: string;
    activityType?: "learn" | "explain" | "exam";
    dueDate?: string | null;
  }) {
    const a: ClassroomAssignment = {
      id: `das-${Date.now()}`,
      classroom_id: input.classroomId,
      teacher_id: "demo-student-maya",
      title: input.title,
      subject: input.subject,
      topic: input.topic || "",
      concept: input.concept,
      description: input.description || "",
      activity_type: input.activityType || "learn",
      due_date: input.dueDate ?? null,
      created_at: new Date().toISOString(),
    };
    demoAssignments = [a, ...demoAssignments];
    return { assignment: a };
  },
};
