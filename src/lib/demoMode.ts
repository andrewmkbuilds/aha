import type { AuthenticatedUser } from "@/types/database";

const DEMO_STORAGE_KEY = "aha:forgehacks-demo-mode";

export const DEMO_USER: AuthenticatedUser = {
  id: "demo-student-maya",
  email: "maya.lin@demo.aha",
  full_name: "Maya Lin",
  first_name: "Maya",
  grade_level: "Grade 11",
  preferred_subjects: ["Mathematics", "Physics", "Biology", "Chemistry"],
  explanation_style: "real_world",
  learning_goals: "Prepare for end-of-term AP Physics & Algebra II exams by closing conceptual gaps.",
  onboarded: true,
  isDemo: true,
  age_bracket: "13_to_17",
  parental_consent_attested: true,
  accepted_terms_version: "2026-12-18-draft-1.1",
  accepted_privacy_version: "2026-12-18-draft-1.1",
};

export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(DEMO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function enableDemoMode(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(DEMO_STORAGE_KEY, "1");
  } catch {
    /* ignore storage errors */
  }
}

export function disableDemoMode(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
}
