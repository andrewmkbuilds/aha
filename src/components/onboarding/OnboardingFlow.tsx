import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import BrandMark from "@/components/app/BrandMark";
import {
  EligibilityConsentFields,
  INITIAL_ELIGIBILITY_CONSENT,
  type EligibilityConsentValue,
  validateEligibilityConsent,
} from "@/components/auth/EligibilityConsentFields";
import {
  LEARNING_GOAL_OPTIONS,
  LEARNING_LOOP_STAGES,
  ONBOARDING_DIAGNOSTICS,
  PLATFORM_WALKTHROUGH,
  STEP_META,
  pickDefaultDiagnostic,
} from "@/components/onboarding/onboardingData";
import { GRADES, SUBJECTS } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { POLICY_VERSIONS, evaluateDateOfBirth } from "@/lib/legal";
import { clearOnboardingDraft, loadOnboardingDraft, saveOnboardingDraft } from "@/lib/onboardingDraft";
import { getSupabase } from "@/lib/supabase";
import {
  btnGhost,
  btnPrimary,
  inputBase,
  surfaceCard,
  typeCardTitle,
  typeLabel,
  typePageTitle,
  typeSecondary,
} from "@/lib/ui";
import { ApiError, ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { ExplanationStyle } from "@/types/database";

const TOTAL_STEPS = STEP_META.length;

function parseGoalsFromProfile(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const lower = raw.toLowerCase();
  return LEARNING_GOAL_OPTIONS.filter((opt) => lower.includes(opt.toLowerCase()));
}

export default function OnboardingFlow({ isReplay = false }: { isReplay?: boolean }) {
  const { user, isDemo, enterDemo, refresh, logout } = useAuth();
  const navigate = useNavigate();

  const shouldPersistDraft = Boolean(user && !isDemo && !isReplay && !user.onboarded);
  const initialDraft = useMemo(
    () => (shouldPersistDraft ? loadOnboardingDraft(user?.id, isDemo) : null),
    // Initialize once per user session mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, isDemo, isReplay],
  );

  const [step, setStep] = useState<number>(() => (initialDraft ? initialDraft.step : 0));
  const [resumedNotice] = useState<boolean>(() => Boolean(initialDraft && initialDraft.step > 0));

  // Eligibility & consent gate (preserved for real new OAuth users without recorded terms acceptance)
  const [consent, setConsent] = useState<EligibilityConsentValue>(INITIAL_ELIGIBILITY_CONSENT);
  const [consentGateDone, setConsentGateDone] = useState(() => Boolean(user?.accepted_terms_at));
  const [removingAccount, setRemovingAccount] = useState(false);

  // Step 2: Essential student profile
  const [firstName, setFirstName] = useState<string>(() => initialDraft?.firstName || user?.first_name || "");
  const [grade, setGrade] = useState<string>(() => initialDraft?.grade || user?.grade_level || "");
  const [subjects, setSubjects] = useState<string[]>(() =>
    initialDraft?.subjects.length ? initialDraft.subjects : user?.preferred_subjects ?? [],
  );
  const [selectedGoals, setSelectedGoals] = useState<string[]>(() =>
    initialDraft?.selectedGoals.length
      ? initialDraft.selectedGoals
      : parseGoalsFromProfile(user?.learning_goals),
  );
  const [profileTouched, setProfileTouched] = useState(false);

  // Step 3: Learning loop highlight
  const [activeLoopIdx, setActiveLoopIdx] = useState(0);

  // Step 4: Platform walkthrough
  const [walkthroughIdx, setWalkthroughIdx] = useState<number>(() => initialDraft?.walkthroughIdx ?? 0);

  // Step 5: First interactive learning action
  const [actionConceptId, setActionConceptId] = useState<string>(() => {
    if (initialDraft?.actionConceptId) {
      const found = ONBOARDING_DIAGNOSTICS.find((d) => d.id === initialDraft.actionConceptId);
      if (found) return found.id;
    }
    return pickDefaultDiagnostic(
      initialDraft?.subjects.length ? initialDraft.subjects : user?.preferred_subjects ?? [],
    ).id;
  });
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    () => initialDraft?.actionSelectedOption ?? null,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.accepted_terms_at) {
      setConsentGateDone(true);
    }
  }, [user?.accepted_terms_at]);

  // Existing onboarded users are never forced through onboarding unless explicitly replaying
  useEffect(() => {
    if (user?.onboarded && !isReplay) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [user?.onboarded, isReplay, navigate]);

  // Auto-save resumable progress for real new users (never mixed with Judge Demo Mode)
  useEffect(() => {
    if (!shouldPersistDraft || !user) return;
    const activeDiag =
      ONBOARDING_DIAGNOSTICS.find((d) => d.id === actionConceptId) ?? ONBOARDING_DIAGNOSTICS[0];
    saveOnboardingDraft(user.id, isDemo, {
      step,
      firstName,
      grade,
      subjects,
      selectedGoals,
      walkthroughIdx,
      actionSubject: activeDiag.subject,
      actionConceptId,
      actionSelectedOption: selectedOptionId,
      updatedAt: Date.now(),
    });
  }, [
    shouldPersistDraft,
    user,
    isDemo,
    step,
    firstName,
    grade,
    subjects,
    selectedGoals,
    walkthroughIdx,
    actionConceptId,
    selectedOptionId,
  ]);

  // Keyboard navigation for Step 4 walkthrough tabs
  useEffect(() => {
    if (step !== 3) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") {
        setWalkthroughIdx((i) => (i + 1) % PLATFORM_WALKTHROUGH.length);
      } else if (e.key === "ArrowLeft") {
        setWalkthroughIdx((i) => (i - 1 + PLATFORM_WALKTHROUGH.length) % PLATFORM_WALKTHROUGH.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step]);

  const needsConsentGate = Boolean(
    user && !isDemo && !user.onboarded && !isReplay && !consentGateDone && !user.accepted_terms_at,
  );
  const isUnder13 = evaluateDateOfBirth(consent.dob) === "under_13";

  const activeDiagnostic =
    ONBOARDING_DIAGNOSTICS.find((d) => d.id === actionConceptId) ?? ONBOARDING_DIAGNOSTICS[0];
  const chosenOption = activeDiagnostic.options.find((o) => o.id === selectedOptionId) ?? null;
  const activeWalkthrough = PLATFORM_WALKTHROUGH[walkthroughIdx] ?? PLATFORM_WALKTHROUGH[0];
  const activeLoopStage = LEARNING_LOOP_STAGES[activeLoopIdx] ?? LEARNING_LOOP_STAGES[0];

  async function saveConsentAndContinue() {
    if (!user || isDemo) return;
    setError("");
    const check = validateEligibilityConsent(consent);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSaving(true);
    try {
      await ahaApi.recordConsent({
        terms_version: POLICY_VERSIONS.terms,
        privacy_version: POLICY_VERSIONS.privacy,
        age_bracket: check.ageBracket,
        parental_consent_attested: check.parentalAttested,
        guardian_email: check.guardianEmail,
        source: "onboarding",
      });
      await refresh();
      setConsentGateDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your eligibility confirmation. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function removeIneligibleAccount() {
    if (removingAccount || isDemo) return;
    setRemovingAccount(true);
    setError("");
    try {
      await ahaApi.deleteAccount();
      toast.success("Your account has been removed");
      await logout();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        const { error: userErr } = await getSupabase().auth.getUser();
        if (userErr) {
          toast.success("Your account has been removed");
          await logout();
          return;
        }
      }
      setError(e instanceof Error ? e.message : "Could not remove this account. Please try again.");
      setRemovingAccount(false);
    }
  }

  function toggleSubject(subject: string) {
    setProfileTouched(true);
    setSubjects((prev) => {
      const next = prev.includes(subject)
        ? prev.filter((x) => x !== subject)
        : prev.length >= 4
          ? prev
          : [...prev, subject];
      // Sync Step 5 default concept with first selected subject if unanswered
      if (!selectedOptionId && next.length > 0) {
        setActionConceptId(pickDefaultDiagnostic(next).id);
      }
      return next;
    });
  }

  function toggleGoal(goal: string) {
    setProfileTouched(true);
    setSelectedGoals((prev) => (prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]));
  }

  function handleExploreDemo() {
    if (isDemo) {
      void navigate({ to: "/dashboard" });
      return;
    }
    enterDemo("/dashboard");
  }

  async function completeOnboarding(destination: "dashboard" | "tutor" = "dashboard") {
    if (!user) return;

    // Judge Demo Mode stays completely isolated with zero Supabase calls
    if (isDemo) {
      if (destination === "tutor") {
        await navigate({
          to: "/tutor",
          search: { subject: activeDiagnostic.subject, concept: activeDiagnostic.concept },
        });
      } else {
        await navigate({ to: "/dashboard" });
      }
      return;
    }

    setSaving(true);
    setError("");
    try {
      const resolvedFirstName =
        firstName.trim() ||
        user.first_name ||
        user.full_name?.split(" ")[0] ||
        user.email.split("@")[0] ||
        "Student";
      const resolvedGoals = selectedGoals.length
        ? selectedGoals.join(" · ")
        : user.learning_goals || "";

      // In replay mode, only write profile updates if the user changed something; always keep onboarded: true
      if (!isReplay || profileTouched) {
        await ahaDb.upsertProfile(user.id, {
          first_name: resolvedFirstName,
          grade_level: grade || user.grade_level || "",
          preferred_subjects: subjects.length ? subjects : user.preferred_subjects ?? [],
          explanation_style: (user.explanation_style || "simple") as ExplanationStyle,
          learning_goals: resolvedGoals,
          onboarded: true,
        });
        await refresh();
      }

      clearOnboardingDraft(user.id);

      if (destination === "tutor") {
        await navigate({
          to: "/tutor",
          search: { subject: activeDiagnostic.subject, concept: activeDiagnostic.concept },
        });
      } else {
        await navigate({ to: "/dashboard" });
      }
    } catch {
      setError("We couldn't save your setup right now. Please try again.");
      setSaving(false);
    }
  }

  const goBack = () => setStep((s) => Math.max(0, s - 1));
  const goNext = () => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Minimal top chrome */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="text-[14px] font-semibold tracking-[-0.02em]">AHA!</span>
            {isReplay && (
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
                Walkthrough replay
              </span>
            )}
            {isDemo && (
              <span className="rounded-full border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                Demo preview
              </span>
            )}
          </div>

          {!needsConsentGate && (
            <div className="hidden items-center gap-2 sm:flex" aria-label="Onboarding progress">
              <div className="flex items-center gap-1">
                {STEP_META.map((item, idx) => {
                  const done = idx < step;
                  const current = idx === step;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        if (idx <= step || isReplay) setStep(idx);
                      }}
                      disabled={idx > step && !isReplay}
                      aria-label={`Step ${idx + 1}: ${item.short}`}
                      aria-current={current ? "step" : undefined}
                      className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                        current
                          ? "w-7 bg-primary"
                          : done
                            ? "w-3.5 bg-primary/55 hover:bg-primary"
                            : "w-3 bg-border"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-[11px] text-muted-foreground tnum">
                {step + 1}/{TOTAL_STEPS}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {isReplay ? (
              <button
                type="button"
                onClick={() => void navigate({ to: "/dashboard" })}
                className="rounded-full px-2.5 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                Exit walkthrough
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void logout()}
                disabled={saving}
                className="rounded-full px-2.5 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40"
              >
                Sign out
              </button>
            )}
          </div>
        </div>

        {/* Mobile progress strip */}
        {!needsConsentGate && (
          <div className="h-[2px] w-full bg-secondary sm:hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        )}
      </header>

      {/* Main step stage */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-10">
        {needsConsentGate ? (
          <div className={`mx-auto w-full max-w-md ${surfaceCard} p-6 sm:p-7`}>
            <p className={typeLabel}>Before we begin</p>
            <h1 className={`mt-2 ${typePageTitle}`}>Confirm eligibility &amp; terms</h1>
            <p className={`mt-2 ${typeSecondary}`}>
              Please confirm your age eligibility and accept our Terms of Service and Privacy Policy before
              setting up your AHA! workspace.
            </p>

            <div className="mt-5">
              <EligibilityConsentFields
                idPrefix="onboarding"
                value={consent}
                onChange={(next) => {
                  setConsent(next);
                  if (error) setError("");
                }}
                disabled={saving || removingAccount}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive"
              >
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              {isUnder13 ? (
                <button
                  type="button"
                  disabled={removingAccount}
                  onClick={() => void removeIneligibleAccount()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-destructive px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {removingAccount ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  {removingAccount ? "Removing account…" : "Delete this account"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void logout()}
                  disabled={saving}
                  className="inline-flex h-9 items-center rounded-full px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                >
                  Sign out
                </button>
              )}

              {!isUnder13 && (
                <button
                  type="button"
                  onClick={() => void saveConsentAndContinue()}
                  disabled={saving}
                  className={btnPrimary}
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Continue
                  {!saving && <ArrowRight className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full">
            {resumedNotice && step > 0 && (
              <div className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-[11.5px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Picked up where you left off
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              >
                {/* STEP 1: WELCOME */}
                {step === 0 && (
                  <section className={`mx-auto max-w-xl ${surfaceCard} p-6 text-center sm:p-10`}>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10">
                      <BrandMark size="md" />
                    </div>
                    <p className={`mt-5 ${typeLabel} text-primary`}>Step 1 of 6 · Welcome</p>
                    <h1 className={`mt-2 ${typePageTitle}`}>Welcome to AHA!</h1>
                    <p className={`mx-auto mt-3 max-w-md ${typeSecondary} sm:text-[14px]`}>
                      Your personal learning space. Understand concepts, discover what you need to improve,
                      and build lasting knowledge.
                    </p>

                    <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                      <button type="button" onClick={goNext} className={`${btnPrimary} h-10 w-full px-6 sm:w-auto`}>
                        Let&apos;s get started
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleExploreDemo}
                        className={`${btnGhost} h-10 w-full px-5 sm:w-auto`}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        Explore a demo
                      </button>
                    </div>

                    <p className="mt-5 text-[11.5px] text-muted-foreground">
                      Takes about 2 minutes · You can skip optional steps anytime
                    </p>
                  </section>
                )}

                {/* STEP 2: UNDERSTAND THE STUDENT */}
                {step === 1 && (
                  <section className={`mx-auto max-w-2xl ${surfaceCard} p-6 sm:p-8`}>
                    <p className={typeLabel}>Step 2 of 6 · Personalise</p>
                    <h1 className={`mt-1.5 ${typePageTitle}`}>Tell us a little about what you study</h1>
                    <p className={`mt-1.5 ${typeSecondary}`}>
                      Three quick choices help AHA! match your level and surface the right concepts first.
                    </p>

                    <div className="mt-6 space-y-5">
                      {!user?.first_name && (
                        <div>
                          <label htmlFor="onb-first-name" className="text-[12.5px] font-medium text-foreground">
                            First name <span className="font-normal text-muted-foreground">(optional)</span>
                          </label>
                          <input
                            id="onb-first-name"
                            value={firstName}
                            onChange={(e) => {
                              setProfileTouched(true);
                              setFirstName(e.target.value);
                            }}
                            placeholder="What should AHA! call you?"
                            maxLength={40}
                            className={`mt-1.5 ${inputBase}`}
                          />
                        </div>
                      )}

                      <div>
                        <p className="text-[12.5px] font-medium text-foreground">What grade are you in?</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {GRADES.map((g) => {
                            const active = grade === g;
                            return (
                              <button
                                key={g}
                                type="button"
                                onClick={() => {
                                  setProfileTouched(true);
                                  setGrade(active ? "" : g);
                                }}
                                aria-pressed={active}
                                className={`rounded-xl border px-3.5 py-2 text-[13px] transition-colors ${
                                  active
                                    ? "border-primary bg-primary/12 font-medium text-foreground"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                                }`}
                              >
                                {g}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-[12.5px] font-medium text-foreground">
                            Which subjects are you studying?
                          </p>
                          <span className="text-[11px] text-muted-foreground">Pick up to 4</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {SUBJECTS.map((s) => {
                            const on = subjects.includes(s);
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() => toggleSubject(s)}
                                aria-pressed={on}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${
                                  on
                                    ? "border-primary bg-primary/12 font-medium text-foreground"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                                }`}
                              >
                                {on && <Check className="h-3 w-3 text-primary" />}
                                {s}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="text-[12.5px] font-medium text-foreground">
                          What would you most like help with?
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {LEARNING_GOAL_OPTIONS.map((goal) => {
                            const on = selectedGoals.includes(goal);
                            return (
                              <button
                                key={goal}
                                type="button"
                                onClick={() => toggleGoal(goal)}
                                aria-pressed={on}
                                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] transition-colors ${
                                  on
                                    ? "border-primary bg-primary/12 font-medium text-foreground"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                                }`}
                              >
                                {on && <Check className="h-3 w-3 text-primary" />}
                                {goal}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                      <button type="button" onClick={goBack} className={btnGhost}>
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={goNext}
                          className="rounded-full px-3 py-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Skip for now
                        </button>
                        <button type="button" onClick={goNext} className={btnPrimary}>
                          Continue <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* STEP 3: INTRODUCE THE AHA! LEARNING LOOP */}
                {step === 2 && (
                  <section className={`mx-auto max-w-3xl ${surfaceCard} p-6 sm:p-8`}>
                    <p className={typeLabel}>Step 3 of 6 · How AHA! works</p>
                    <h1 className={`mt-1.5 ${typePageTitle}`}>Six stages built for real understanding</h1>
                    <p className={`mt-1.5 ${typeSecondary}`}>
                      Instead of handing out answers, every session follows one clear loop from first check to
                      verified mastery.
                    </p>

                    <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {LEARNING_LOOP_STAGES.map((stage, idx) => {
                        const Icon = stage.icon;
                        const active = idx === activeLoopIdx;
                        return (
                          <motion.button
                            key={stage.id}
                            type="button"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18, delay: idx * 0.03 }}
                            onClick={() => setActiveLoopIdx(idx)}
                            aria-pressed={active}
                            className={`flex flex-col rounded-xl border p-4 text-left transition-colors ${
                              active
                                ? "border-primary/60 bg-primary/[0.07]"
                                : "border-border bg-background/70 hover:border-primary/35 hover:bg-secondary/40"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card"
                                style={{ color: stage.accent }}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <span className="font-mono text-[10.5px] text-muted-foreground tnum">
                                {stage.number}
                              </span>
                            </div>
                            <h2 className={`mt-3 ${typeCardTitle}`}>{stage.title}</h2>
                            <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
                              {stage.description}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Focused stage micro-callout */}
                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-[12.5px]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: activeLoopStage.accent }}
                      />
                      <p className="text-muted-foreground">
                        <strong className="font-medium text-foreground">{activeLoopStage.title}:</strong>{" "}
                        {activeLoopStage.example}
                      </p>
                    </div>

                    <div className="mt-7 flex items-center justify-between gap-3 border-t border-border pt-5">
                      <button type="button" onClick={goBack} className={btnGhost}>
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <button type="button" onClick={goNext} className={btnPrimary}>
                        See the platform <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </section>
                )}

                {/* STEP 4: SHOW USERS THE ACTUAL PLATFORM */}
                {step === 3 && (
                  <section className={`mx-auto max-w-[840px] ${surfaceCard} p-5 sm:p-7`}>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className={typeLabel}>Step 4 of 6 · Inside AHA!</p>
                        <h1 className={`mt-1.5 ${typePageTitle}`}>Your workspace at a glance</h1>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setWalkthroughIdx(
                              (i) => (i - 1 + PLATFORM_WALKTHROUGH.length) % PLATFORM_WALKTHROUGH.length,
                            )
                          }
                          aria-label="Previous workspace view"
                          className="grid h-8 w-8 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="min-w-[38px] text-center font-mono text-[11px] text-muted-foreground tnum">
                          {walkthroughIdx + 1}/{PLATFORM_WALKTHROUGH.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setWalkthroughIdx((i) => (i + 1) % PLATFORM_WALKTHROUGH.length)}
                          aria-label="Next workspace view"
                          className="grid h-8 w-8 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Feature selector pills */}
                    <div
                      role="tablist"
                      aria-label="AHA platform tour"
                      className="mt-4 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0"
                    >
                      {PLATFORM_WALKTHROUGH.map((item, idx) => {
                        const Icon = item.icon;
                        const active = idx === walkthroughIdx;
                        return (
                          <button
                            key={item.id}
                            role="tab"
                            type="button"
                            aria-selected={active}
                            onClick={() => setWalkthroughIdx(idx)}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                              active
                                ? "border-primary bg-primary/12 font-medium text-foreground"
                                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                            }`}
                          >
                            <Icon className={`h-3.5 w-3.5 ${active ? "text-primary" : ""}`} />
                            {item.name}
                          </button>
                        );
                      })}
                    </div>

                    {/* Real product screenshot frame */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-background">
                      <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-3.5 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-border" />
                          <span className="h-2 w-2 rounded-full bg-border" />
                          <span className="h-2 w-2 rounded-full bg-border" />
                          <span className="ml-2 font-mono text-[10.5px] text-muted-foreground">
                            aha{activeWalkthrough.route}
                          </span>
                        </div>
                        <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">
                          {activeWalkthrough.badge}
                        </span>
                      </div>

                      <div className="relative aspect-video w-full overflow-hidden bg-[#09090F]">
                        <AnimatePresence mode="wait">
                          <motion.img
                            key={activeWalkthrough.id}
                            src={activeWalkthrough.image}
                            alt={`AHA ${activeWalkthrough.name} preview`}
                            initial={{ opacity: 0.4 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0.4 }}
                            transition={{ duration: 0.16 }}
                            className="h-full w-full object-cover object-top"
                          />
                        </AnimatePresence>
                      </div>

                      <div className="flex flex-col gap-1.5 border-t border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <h2 className="text-[14.5px] font-medium text-foreground">{activeWalkthrough.name}</h2>
                          <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                            {activeWalkthrough.summary}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg border border-border bg-secondary/50 px-2.5 py-1 text-[11px] text-muted-foreground">
                          {activeWalkthrough.highlight}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
                      <button type="button" onClick={goBack} className={btnGhost}>
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <button type="button" onClick={goNext} className={btnPrimary}>
                        Try a quick check <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </section>
                )}

                {/* STEP 5: COMPLETE A FIRST LEARNING ACTION */}
                {step === 4 && (
                  <section className={`mx-auto max-w-2xl ${surfaceCard} p-6 sm:p-8`}>
                    <p className={typeLabel}>Step 5 of 6 · First learning check</p>
                    <h1 className={`mt-1.5 ${typePageTitle}`}>See how AHA! diagnoses reasoning</h1>
                    <p className={`mt-1.5 ${typeSecondary}`}>
                      Pick a subject and answer one quick concept check — watch how AHA! responds to your
                      thinking.
                    </p>

                    {/* Subject & concept picker */}
                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {ONBOARDING_DIAGNOSTICS.map((diag) => {
                        const active = diag.id === activeDiagnostic.id;
                        return (
                          <button
                            key={diag.id}
                            type="button"
                            onClick={() => {
                              setActionConceptId(diag.id);
                              setSelectedOptionId(null);
                            }}
                            aria-pressed={active}
                            className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                              active
                                ? "border-primary bg-primary/12 font-medium text-foreground"
                                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                            }`}
                          >
                            {diag.subject} · {diag.concept}
                          </button>
                        );
                      })}
                    </div>

                    {/* Diagnostic prompt & options */}
                    <div className="mt-5 rounded-xl border border-border bg-background/70 p-4 sm:p-5">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-primary">
                        {activeDiagnostic.subject} · {activeDiagnostic.concept}
                      </p>
                      <p className="mt-2 text-[14px] font-medium leading-snug text-foreground">
                        {activeDiagnostic.prompt}
                      </p>

                      <div className="mt-4 space-y-2">
                        {activeDiagnostic.options.map((opt) => {
                          const picked = selectedOptionId === opt.id;
                          const tone = !selectedOptionId
                            ? "border-border bg-card hover:border-primary/50"
                            : picked && opt.correct
                              ? "border-emerald-500/60 bg-emerald-500/10"
                              : picked && !opt.correct
                                ? "border-amber-500/60 bg-amber-500/10"
                                : opt.correct
                                  ? "border-emerald-500/35 bg-emerald-500/[0.04]"
                                  : "border-border bg-card opacity-60";

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedOptionId(opt.id)}
                              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[13px] transition-colors ${tone}`}
                            >
                              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-border font-mono text-[10.5px] uppercase text-muted-foreground">
                                {opt.id}
                              </span>
                              <span className="flex-1 leading-snug text-foreground">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Immediate AHA! diagnostic feedback */}
                      <div aria-live="polite">
                        {chosenOption && (
                          <motion.div
                            key={chosenOption.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.16 }}
                            className={`mt-4 rounded-xl border p-4 ${
                              chosenOption.correct
                                ? "border-emerald-500/35 bg-emerald-500/[0.07]"
                                : "border-amber-500/35 bg-amber-500/[0.07]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5">
                                {chosenOption.correct ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                ) : (
                                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                                )}
                                <div>
                                  <p className="text-[13px] font-medium text-foreground">
                                    {chosenOption.feedbackTitle}
                                  </p>
                                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                                    {chosenOption.feedbackBody}
                                  </p>
                                  <p className="mt-2 border-l-2 border-primary/50 pl-2.5 text-[12px] leading-relaxed text-foreground/90">
                                    {chosenOption.rebuildTip}
                                  </p>
                                </div>
                              </div>
                              {!chosenOption.correct && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOptionId(null)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                                >
                                  <RotateCcw className="h-3 w-3" /> Retry
                                </button>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                      <button type="button" onClick={goBack} className={btnGhost}>
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <div className="flex items-center gap-2">
                        {!chosenOption && (
                          <button
                            type="button"
                            onClick={goNext}
                            className="rounded-full px-3 py-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
                          >
                            Skip for now
                          </button>
                        )}
                        <button type="button" onClick={goNext} className={btnPrimary}>
                          {chosenOption ? "Finish setup" : "Continue"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* STEP 6: ENTER THE DASHBOARD */}
                {step === 5 && (
                  <section className={`mx-auto max-w-xl ${surfaceCard} p-6 text-center sm:p-9`}>
                    <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-500">
                      <Check className="h-5 w-5" />
                    </div>
                    <p className={`mt-4 ${typeLabel} text-primary`}>Step 6 of 6 · All set</p>
                    <h1 className={`mt-2 ${typePageTitle}`}>You&apos;re ready to learn differently.</h1>
                    <p className={`mx-auto mt-2.5 max-w-md ${typeSecondary}`}>
                      Your workspace is personalised and ready. Start from your dashboard or jump right into
                      the AI Tutor.
                    </p>

                    {/* Compact configuration recap */}
                    <div className="mt-6 rounded-xl border border-border bg-background/70 p-4 text-left">
                      <dl className="grid gap-3 text-[12.5px] sm:grid-cols-2">
                        <div>
                          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            Grade level
                          </dt>
                          <dd className="mt-0.5 font-medium text-foreground">{grade || "Set anytime in Settings"}</dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            Subjects
                          </dt>
                          <dd className="mt-0.5 font-medium text-foreground">
                            {subjects.length ? subjects.join(", ") : "All subjects open"}
                          </dd>
                        </div>
                        {selectedGoals.length > 0 && (
                          <div className="sm:col-span-2">
                            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                              Focus goals
                            </dt>
                            <dd className="mt-1 flex flex-wrap gap-1.5">
                              {selectedGoals.map((g) => (
                                <span
                                  key={g}
                                  className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11.5px] text-muted-foreground"
                                >
                                  {g}
                                </span>
                              ))}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive"
                      >
                        {error}
                      </p>
                    )}

                    <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void completeOnboarding("dashboard")}
                        className={`${btnPrimary} h-10 w-full px-6 sm:w-auto`}
                      >
                        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Go to my dashboard
                        {!saving && <ArrowRight className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void completeOnboarding("tutor")}
                        className={`${btnGhost} h-10 w-full px-5 sm:w-auto`}
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-primary" />
                        Open AI Tutor ({activeDiagnostic.concept})
                      </button>
                    </div>

                    <div className="mt-5 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={goBack}
                        disabled={saving}
                        className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                      >
                        <ArrowLeft className="h-3 w-3" /> Back to previous step
                      </button>
                    </div>
                  </section>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
