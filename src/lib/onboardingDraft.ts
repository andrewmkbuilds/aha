export interface OnboardingDraft {
  step: number;
  firstName: string;
  grade: string;
  subjects: string[];
  selectedGoals: string[];
  walkthroughIdx: number;
  actionSubject: string;
  actionConceptId: string;
  actionSelectedOption: string | null;
  updatedAt: number;
}

const PREFIX = "aha.onboarding.draft.";
const MAX_STEP = 5;

function storageKey(userId: string): string {
  return `${PREFIX}${userId}`;
}

export function loadOnboardingDraft(userId: string | undefined, isDemo: boolean): OnboardingDraft | null {
  if (!userId || isDemo || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    if (typeof parsed !== "object" || parsed === null) return null;
    const step =
      typeof parsed.step === "number" && Number.isInteger(parsed.step)
        ? Math.max(0, Math.min(MAX_STEP, parsed.step))
        : 0;
    return {
      step,
      firstName: typeof parsed.firstName === "string" ? parsed.firstName : "",
      grade: typeof parsed.grade === "string" ? parsed.grade : "",
      subjects: Array.isArray(parsed.subjects)
        ? parsed.subjects.filter((s): s is string => typeof s === "string").slice(0, 4)
        : [],
      selectedGoals: Array.isArray(parsed.selectedGoals)
        ? parsed.selectedGoals.filter((g): g is string => typeof g === "string").slice(0, 5)
        : [],
      walkthroughIdx:
        typeof parsed.walkthroughIdx === "number" && Number.isInteger(parsed.walkthroughIdx)
          ? Math.max(0, Math.min(5, parsed.walkthroughIdx))
          : 0,
      actionSubject: typeof parsed.actionSubject === "string" ? parsed.actionSubject : "",
      actionConceptId: typeof parsed.actionConceptId === "string" ? parsed.actionConceptId : "",
      actionSelectedOption:
        typeof parsed.actionSelectedOption === "string" ? parsed.actionSelectedOption : null,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveOnboardingDraft(
  userId: string | undefined,
  isDemo: boolean,
  draft: OnboardingDraft,
): void {
  if (!userId || isDemo || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(draft));
  } catch {
    /* ignore storage quota or private-mode failures */
  }
}

export function clearOnboardingDraft(userId: string | undefined): void {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(userId));
  } catch {
    /* ignore */
  }
}
