import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { localDayKey } from "@/lib/aha";
import { POLICY_VERSIONS, evaluateDateOfBirth, isValidOptionalEmail } from "@/lib/legal";
import type { AgeBracket } from "@/types/database";

export interface EligibilityConsentValue {
  dob: string;
  parentalAttested: boolean;
  guardianEmail: string;
  policiesAccepted: boolean;
}

export const INITIAL_ELIGIBILITY_CONSENT: EligibilityConsentValue = {
  dob: "",
  parentalAttested: false,
  guardianEmail: "",
  policiesAccepted: false,
};

export type EligibilityValidation =
  | { ok: true; ageBracket: AgeBracket; parentalAttested: boolean; guardianEmail: string }
  | { ok: false; error: string };

export function validateEligibilityConsent(value: EligibilityConsentValue): EligibilityValidation {
  const dobState = evaluateDateOfBirth(value.dob);
  if (dobState === "empty") {
    return {
      ok: false,
      error: "Enter your date of birth to confirm you meet AHA's minimum age requirement.",
    };
  }
  if (dobState === "invalid") {
    return { ok: false, error: "Enter a valid date of birth." };
  }
  if (dobState === "future") {
    return { ok: false, error: "Date of birth cannot be in the future." };
  }
  if (dobState === "under_13") {
    return {
      ok: false,
      error: "AHA is for learners aged 13 and older. Accounts cannot be created for anyone under 13.",
    };
  }
  if (dobState === "13_to_17") {
    if (!value.parentalAttested) {
      return {
        ok: false,
        error: "Please confirm that a parent or legal guardian has given you permission to use AHA.",
      };
    }
    if (!isValidOptionalEmail(value.guardianEmail)) {
      return {
        ok: false,
        error: "Enter a valid parent or guardian email address, or leave it blank.",
      };
    }
  }
  if (!value.policiesAccepted) {
    return { ok: false, error: "Please agree to the Terms of Service and Privacy Policy to continue." };
  }
  return {
    ok: true,
    ageBracket: dobState,
    parentalAttested: dobState === "13_to_17",
    guardianEmail: dobState === "13_to_17" ? value.guardianEmail.trim() : "",
  };
}

export function EligibilityConsentFields({
  value,
  onChange,
  disabled,
  idPrefix,
  onUnder13Change,
}: {
  value: EligibilityConsentValue;
  onChange: (next: EligibilityConsentValue) => void;
  disabled?: boolean;
  idPrefix: string;
  onUnder13Change?: (isUnder13: boolean) => void;
}) {
  const dobState = evaluateDateOfBirth(value.dob);
  const isUnder13 = dobState === "under_13";
  const isMinor = dobState === "13_to_17";
  const todayIso = localDayKey(new Date());

  return (
    <div className="space-y-3.5 rounded-xl border border-border bg-secondary/35 p-3.5 sm:p-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-dob`} className="text-[12.5px]">
          Date of birth
        </Label>
        <Input
          id={`${idPrefix}-dob`}
          type="date"
          min="1900-01-01"
          max={todayIso}
          value={value.dob}
          disabled={disabled}
          onChange={(e) => {
            const nextDob = e.target.value;
            const nextEval = evaluateDateOfBirth(nextDob);
            onChange({
              ...value,
              dob: nextDob,
              parentalAttested: nextEval === "13_to_17" ? value.parentalAttested : false,
              guardianEmail: nextEval === "13_to_17" ? value.guardianEmail : "",
            });
            onUnder13Change?.(nextEval === "under_13");
          }}
          className="bg-background"
          required
        />
        <p className="text-[11px] leading-snug text-muted-foreground">
          Used only to check age eligibility. Only your age bracket (13–17 or 18+) is saved — never your exact
          date of birth.
        </p>
      </div>

      {isUnder13 && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-[12px] leading-relaxed text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">AHA is for learners aged 13 and older.</p>
            <p className="mt-0.5 text-destructive/90">
              Accounts cannot be created for anyone under 13. If you entered the wrong date, update it above.
            </p>
          </div>
        </div>
      )}

      {isMinor && (
        <div className="space-y-3 rounded-lg border border-primary/25 bg-primary/[0.05] p-3">
          <label
            htmlFor={`${idPrefix}-guardian-consent`}
            className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-relaxed text-foreground"
          >
            <input
              id={`${idPrefix}-guardian-consent`}
              type="checkbox"
              checked={value.parentalAttested}
              disabled={disabled}
              onChange={(e) => onChange({ ...value, parentalAttested: e.target.checked })}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
            />
            <span>
              I confirm that my parent or legal guardian has reviewed AHA&apos;s Terms of Service and Privacy
              Policy and given me permission to create an account (where required by the laws where I live).
            </span>
          </label>

          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-guardian-email`} className="text-[11.5px] text-muted-foreground">
              Parent or guardian email <span className="font-normal">(optional)</span>
            </Label>
            <Input
              id={`${idPrefix}-guardian-email`}
              type="email"
              inputMode="email"
              placeholder="parent@example.com"
              value={value.guardianEmail}
              disabled={disabled}
              maxLength={254}
              onChange={(e) => onChange({ ...value, guardianEmail: e.target.value })}
              className="h-9 bg-background text-[12.5px]"
            />
            <p className="text-[10.5px] leading-snug text-muted-foreground">
              Saved for your account record only. AHA does not automatically send a verification email to this
              address.
            </p>
          </div>
        </div>
      )}

      {!isUnder13 && (
        <label
          htmlFor={`${idPrefix}-policies`}
          className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-relaxed text-muted-foreground"
        >
          <input
            id={`${idPrefix}-policies`}
            type="checkbox"
            checked={value.policiesAccepted}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, policiesAccepted: e.target.checked })}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
          />
          <span>
            I agree to the{" "}
            <a
              href="/terms"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Terms of Service
            </a>{" "}
            and acknowledge the{" "}
            <a
              href="/privacy"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Privacy Policy
            </a>
            . We record the policy version (
            <span className="whitespace-nowrap font-mono text-[10.5px] text-foreground">
              {POLICY_VERSIONS.terms}
            </span>
            ) and acceptance time.
          </span>
        </label>
      )}
    </div>
  );
}
