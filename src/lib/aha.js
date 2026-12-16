export const GRADES = ["Grade 9", "Grade 10", "Grade 11", "Grade 12", "Other"];

export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "English",
  "History",
  "Geography",
  "Economics",
];

export const STYLES = [
  { key: "simple", label: "Simple", hint: "Plain language, no jargon" },
  { key: "step_by_step", label: "Step by step", hint: "One small move at a time" },
  { key: "real_world", label: "Real world", hint: "Concrete situations first" },
  { key: "visual", label: "Visual", hint: "Structured, sketchable layout" },
  { key: "analogy", label: "Analogy", hint: "One strong comparison" },
];

export const DIFFICULTIES = [
  { key: "easy", label: "Foundation", hint: "Start gentle" },
  { key: "medium", label: "Standard", hint: "Grade-level problems" },
  { key: "hard", label: "Challenge", hint: "Push past grade level" },
];

export const MASTERY = {
  not_started: { label: "Not started", hex: "#94A3B8" },
  learning: { label: "Learning", hex: "#8B5CF6" },
  needs_improvement: { label: "Needs improvement", hex: "#F59E0B" },
  almost_mastered: { label: "Almost mastered", hex: "#22D3EE" },
  mastered: { label: "Mastered", hex: "#10B981" },
};

export const masteryMeta = (status) => MASTERY[status] || MASTERY.learning;

export const FORGETTING = {
  strong: { label: "Strong", hex: "#10B981" },
  reinforce: { label: "Reinforcement recommended", hex: "#22D3EE" },
  at_risk: { label: "At risk", hex: "#F59E0B" },
  needs_review: { label: "Needs review", hex: "#F43F5E" },
};

export const PATTERN_STATUS = {
  active: { label: "Active", hex: "#8B5CF6" },
  recurring: { label: "Recurring", hex: "#F59E0B" },
  resolved: { label: "Resolved", hex: "#10B981" },
};

export const GENOME_COLORS = {
  conceptual: "#8B5CF6",
  application: "#22D3EE",
  retention: "#10B981",
  reasoning: "#6366F1",
  consistency: "#F59E0B",
};

export const GENOME_SHORT = {
  conceptual: "Conceptual",
  application: "Application",
  retention: "Retention",
  reasoning: "Reasoning",
  consistency: "Consistency",
};

export const styleLabel = (key) => STYLES.find((s) => s.key === key)?.label || "Simple";

export const difficultyLabel = (key) =>
  DIFFICULTIES.find((d) => d.key === key)?.label || "Standard";

export const SESSION_STATUS = {
  diagnosing: "Diagnosing",
  rebuilding: "Rebuilding",
  challenging: "Challenging",
  verifying: "Verifying",
  completed: "Completed",
  abandoned: "Paused",
};

export function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function relativeDate(iso) {
  if (!iso) return "never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "never";
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? "" : "s"} ago`;
  return formatDate(iso);
}

export const profileOf = (user) => {
  if (!user) return {};
  const extra = user.data && typeof user.data === "object" ? user.data : {};
  return { ...user, ...extra };
};

export const initials = (name) =>
  (name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "A";