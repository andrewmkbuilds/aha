import { useEffect } from "react";
import type { AgeBracket, ConsentSource } from "@/types/database";

export const POLICY_VERSIONS = {
  terms: "2026-12-18-draft-1.1",
  privacy: "2026-12-18-draft-1.1",
} as const;

export const PENDING_CONSENT_KEY = "aha:pending-consent";

export interface PendingConsent {
  age_bracket: AgeBracket;
  parental_consent_attested: boolean;
  guardian_email: string;
  terms_version: string;
  privacy_version: string;
  source: ConsentSource;
  saved_at: string;
}

export type DobEvaluation = "empty" | "invalid" | "future" | "under_13" | "13_to_17" | "18_plus";

export function evaluateDateOfBirth(dob: string): DobEvaluation {
  const trimmed = dob.trim();
  if (!trimmed) return "empty";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return "invalid";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return "invalid";

  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return "invalid";
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (parsed > today) return "future";

  let age = today.getFullYear() - year;
  if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) {
    age -= 1;
  }
  if (age > 120) return "invalid";
  if (age < 13) return "under_13";
  if (age < 18) return "13_to_17";
  return "18_plus";
}

export function isValidOptionalEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function savePendingConsent(consent: PendingConsent): void {
  try {
    sessionStorage.setItem(PENDING_CONSENT_KEY, JSON.stringify(consent));
  } catch {
    /* sessionStorage may be unavailable; onboarding will prompt as a fallback */
  }
}

export function readPendingConsent(): PendingConsent | null {
  try {
    const raw = sessionStorage.getItem(PENDING_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingConsent> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.age_bracket !== "13_to_17" && parsed.age_bracket !== "18_plus") return null;
    if (parsed.age_bracket === "13_to_17" && parsed.parental_consent_attested !== true) return null;
    if (typeof parsed.terms_version !== "string" || !parsed.terms_version.trim()) return null;
    if (typeof parsed.privacy_version !== "string" || !parsed.privacy_version.trim()) return null;
    const savedMs = typeof parsed.saved_at === "string" ? Date.parse(parsed.saved_at) : Number.NaN;
    if (Number.isFinite(savedMs) && Date.now() - savedMs > 60 * 60 * 1000) {
      sessionStorage.removeItem(PENDING_CONSENT_KEY);
      return null;
    }
    const source: ConsentSource =
      parsed.source === "signup_email" ||
      parsed.source === "signup_google" ||
      parsed.source === "onboarding" ||
      parsed.source === "settings"
        ? parsed.source
        : "signup_google";
    return {
      age_bracket: parsed.age_bracket,
      parental_consent_attested: parsed.age_bracket === "13_to_17",
      guardian_email:
        parsed.age_bracket === "13_to_17" && typeof parsed.guardian_email === "string"
          ? parsed.guardian_email.trim().slice(0, 254)
          : "",
      terms_version: parsed.terms_version.trim().slice(0, 80),
      privacy_version: parsed.privacy_version.trim().slice(0, 80),
      source,
      saved_at: typeof parsed.saved_at === "string" ? parsed.saved_at : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function clearPendingConsent(): void {
  try {
    sessionStorage.removeItem(PENDING_CONSENT_KEY);
  } catch {
    /* ignore */
  }
}

export const LEGAL_META = {
  productName: "AHA",
  tagline: "Don't just learn it. Understand it.",
  website: "https://aha-school.vercel.app",
  lastUpdated: "December 18, 2026",
  lastUpdatedIso: "2026-12-18",
  effectiveDate: "[INSERT EFFECTIVE DATE]",
  operatorName: "[INSERT LEGAL ENTITY OR OPERATOR NAME]",
  supportEmail: "[INSERT SUPPORT EMAIL]",
  privacyEmail: "[INSERT PRIVACY EMAIL]",
  dpoContact: "[INSERT DATA PROTECTION OFFICER / PRIVACY CONTACT, IF APPLICABLE]",
  address: "[INSERT REGISTERED OR MAILING ADDRESS]",
  governingLaw: "[INSERT GOVERNING COUNTRY / JURISDICTION]",
  disputeVenue: "[INSERT COURTS OR DISPUTE RESOLUTION VENUE]",
  minimumAge: "[INSERT MINIMUM AGE, E.G., 13 OR 16]",
  responseWindow: "[INSERT RESPONSE TIMEFRAME, E.G., 30 DAYS]",
  liabilityCap: "[INSERT LIABILITY CAP, E.G., THE GREATER OF USD 50 OR AMOUNTS PAID IN THE PRIOR 12 MONTHS]",
} as const;

export interface LegalSectionItem {
  id: string;
  number: string;
  title: string;
}

const DEFAULT_META = {
  title: "AHA — Don't just learn it. Understand it.",
  description:
    "AHA is a learning intelligence system for high school students. It diagnoses the reasoning behind a wrong answer, rebuilds the concept, and verifies that understanding actually transferred.",
  ogTitle: "AHA — Don't just learn it. Understand it.",
  ogDescription:
    "Diagnose misconceptions, rebuild reasoning around your exact gap, and verify transfer independently.",
};

function upsertMeta(selector: string, attrName: "name" | "property", attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string | null) {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.setAttribute("href", href);
    return;
  }
  const link = document.createElement("link");
  link.setAttribute("rel", "canonical");
  link.setAttribute("href", href);
  document.head.appendChild(link);
}

export function useDocumentMeta({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: "/privacy" | "/terms";
}) {
  useEffect(() => {
    const canonical = `${LEGAL_META.website}${path}`;
    document.title = title;
    upsertMeta('meta[name="description"]', "name", "description", description);
    upsertMeta('meta[property="og:title"]', "property", "og:title", title);
    upsertMeta('meta[property="og:description"]', "property", "og:description", description);
    upsertMeta('meta[property="og:url"]', "property", "og:url", canonical);
    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", description);
    upsertCanonical(canonical);

    return () => {
      document.title = DEFAULT_META.title;
      upsertMeta('meta[name="description"]', "name", "description", DEFAULT_META.description);
      upsertMeta('meta[property="og:title"]', "property", "og:title", DEFAULT_META.ogTitle);
      upsertMeta('meta[property="og:description"]', "property", "og:description", DEFAULT_META.ogDescription);
      document.head.querySelector('meta[property="og:url"]')?.remove();
      upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", DEFAULT_META.ogTitle);
      upsertMeta(
        'meta[name="twitter:description"]',
        "name",
        "twitter:description",
        DEFAULT_META.ogDescription,
      );
      upsertCanonical(null);
    };
  }, [title, description, path]);
}
