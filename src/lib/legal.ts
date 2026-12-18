import { useEffect } from "react";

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
