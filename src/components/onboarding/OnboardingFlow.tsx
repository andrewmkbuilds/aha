import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Loader2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import BrandMark from "@/components/app/BrandMark";
import {
  EligibilityConsentFields,
  INITIAL_ELIGIBILITY_CONSENT,
  type EligibilityConsentValue,
  validateEligibilityConsent,
} from "@/components/auth/EligibilityConsentFields";
import { GRADES, STYLES, SUBJECTS } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { POLICY_VERSIONS, evaluateDateOfBirth } from "@/lib/legal";
import { getSupabase } from "@/lib/supabase";
import { ApiError, ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { ExplanationStyle } from "@/types/database";

const STEP_TITLES = [
  "What should AHA call you?",
  "Which grade are you in?",
  "Which subjects matter most?",
  "How should AHA explain things?",
  "What are you trying to fix?",
];

export default function OnboardingFlow() {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState<EligibilityConsentValue>(INITIAL_ELIGIBILITY_CONSENT);
  const [consentGateDone, setConsentGateDone] = useState(() => Boolean(user?.accepted_terms_at));
  const [removingAccount, setRemovingAccount] = useState(false);
  const [firstName, setFirstName] = useState(user?.first_name ?? "");
  const [grade, setGrade] = useState(user?.grade_level ?? "");
  const [subjects, setSubjects] = useState<string[]>(user?.preferred_subjects ?? []);
  const [style, setStyle] = useState<ExplanationStyle | "">(user?.explanation_style ?? "");
  const [goals, setGoals] = useState(user?.learning_goals ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.accepted_terms_at) {
      setConsentGateDone(true);
    }
  }, [user?.accepted_terms_at]);

  useEffect(() => {
    if (user?.onboarded) {
      void navigate({ to: "/dashboard" });
    }
  }, [user?.onboarded, navigate]);

  const needsConsentGate = Boolean(user && !user.onboarded && !consentGateDone && !user.accepted_terms_at);
  const isUnder13 = evaluateDateOfBirth(consent.dob) === "under_13";

  async function saveConsentAndContinue() {
    if (!user) return;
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
    if (removingAccount) return;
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

  const toggleSubject = (s: string) =>
    setSubjects((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : prev.length >= 4 ? prev : [...prev, s],
    );

  const valid = [firstName.trim().length > 0, Boolean(grade), subjects.length > 0, Boolean(style), true][
    step
  ];

  async function finish() {
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      await ahaDb.upsertProfile(user.id, {
        first_name: firstName.trim(),
        grade_level: grade,
        preferred_subjects: subjects,
        explanation_style: (style || "simple") as ExplanationStyle,
        learning_goals: goals.trim(),
        onboarded: true,
      });
      await refresh();
      await navigate({ to: "/dashboard" });
    } catch {
      setError("We couldn't save your profile. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[0.85fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[#09090F] p-10 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-[#8B5CF6]/20 blur-[100px]"
        />
        <div className="relative flex items-center gap-2.5">
          <BrandMark size="md" />
          <span className="text-[15px] font-semibold text-[#F4F4F8]">AHA</span>
        </div>

        <div className="relative max-w-sm">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#A78BFA]">Setup</p>
          <h2 className="mt-4 text-[32px] font-medium leading-[1.1] tracking-[-0.035em] text-[#F4F4F8]">
            Five answers, then AHA starts diagnosing.
          </h2>
          <p className="mt-4 text-[13.5px] leading-relaxed text-[#A9A5B8]">
            Your grade and explanation style change how AHA teaches every concept, from the first question to
            the final verification.
          </p>
        </div>

        <div className="relative flex gap-1.5">
          {STEP_TITLES.map((t, i) => (
            <span
              key={t}
              className={`h-[3px] flex-1 rounded-full transition-colors ${i <= step ? "bg-[#8B5CF6]" : "bg-white/15"}`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {needsConsentGate ? (
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Before we begin
              </p>
              <h1 className="mt-3 text-[24px] font-medium tracking-[-0.03em]">
                Confirm eligibility &amp; terms
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                Please confirm your age eligibility and accept our Terms of Service and Privacy Policy before
                setting up your AHA workspace.
              </p>

              <div className="mt-6">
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
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-destructive px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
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
                    className="inline-flex h-10 items-center rounded-full px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  >
                    Sign out
                  </button>
                )}

                {!isUnder13 && (
                  <button
                    type="button"
                    onClick={() => void saveConsentAndContinue()}
                    disabled={saving}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#9F75FF] disabled:opacity-40"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Continue
                    {!saving && <ArrowRight className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Step {step + 1} of {STEP_TITLES.length}
                </p>
                <button
                  type="button"
                  onClick={() => void logout()}
                  disabled={saving}
                  className="text-[12px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                >
                  Sign out
                </button>
              </div>
              <h1 className="mt-3 text-[24px] font-medium tracking-[-0.03em]">{STEP_TITLES[step]}</h1>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="mt-7"
                >
                  {step === 0 && (
                    <div>
                      <input
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Your first name"
                        autoFocus
                        maxLength={40}
                        className="h-12 w-full rounded-xl border border-border bg-card px-4 text-[15px] outline-none transition-colors focus:border-primary"
                      />
                      <p className="mt-2.5 text-[12px] text-muted-foreground">
                        AHA uses this when it talks you through a gap.
                      </p>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="grid grid-cols-2 gap-2">
                      {GRADES.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGrade(g)}
                          className={`rounded-xl border px-4 py-3.5 text-left text-[14px] transition-colors ${
                            grade === g
                              ? "border-primary bg-primary/10 font-medium"
                              : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 2 && (
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {SUBJECTS.map((s) => {
                          const on = subjects.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => toggleSubject(s)}
                              className={`rounded-full border px-3.5 py-2 text-[13px] transition-colors ${
                                on
                                  ? "border-primary bg-primary/10 font-medium text-foreground"
                                  : "border-border bg-card text-muted-foreground hover:border-primary/40"
                              }`}
                            >
                              {on && <Check className="mr-1.5 inline h-3 w-3 text-primary" />}
                              {s}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-3 text-[12px] text-muted-foreground">Pick up to four.</p>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-2">
                      {STYLES.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => setStyle(s.key)}
                          className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-colors ${
                            style === s.key
                              ? "border-primary bg-primary/10"
                              : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          <span>
                            <span className="block text-[14px] font-medium">{s.label}</span>
                            <span className="mt-0.5 block text-[12px] text-muted-foreground">{s.hint}</span>
                          </span>
                          {style === s.key && <Check className="h-4 w-4 text-primary" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 4 && (
                    <div>
                      <textarea
                        value={goals}
                        onChange={(e) => setGoals(e.target.value)}
                        rows={5}
                        maxLength={400}
                        placeholder="e.g. I keep losing marks on algebra because I rush the steps."
                        className="w-full resize-none rounded-xl border border-border bg-card p-4 text-[14px] leading-relaxed outline-none transition-colors focus:border-primary"
                      />
                      <p className="mt-2.5 text-[12px] text-muted-foreground">
                        Optional, but it helps AHA pick what to diagnose first.
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {error && (
                <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive">
                  {error}
                </p>
              )}

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0 || saving}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>

                <button
                  type="button"
                  onClick={() => (step === STEP_TITLES.length - 1 ? void finish() : setStep((s) => s + 1))}
                  disabled={!valid || saving}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#9F75FF] disabled:opacity-40"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {step === STEP_TITLES.length - 1 ? "Enter AHA" : "Continue"}
                  {!saving && step < STEP_TITLES.length - 1 && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
