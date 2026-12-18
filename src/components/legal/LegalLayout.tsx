import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUp, ChevronDown, Hash, Info, Scale } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import SiteFooter from "@/components/landing/SiteFooter";
import SiteNav from "@/components/landing/SiteNav";
import { LEGAL_META, POLICY_VERSIONS, type LegalSectionItem } from "@/lib/legal";
import { btnGhost, chip, surfaceCard } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface LegalLayoutProps {
  activeDoc: "privacy" | "terms";
  eyebrow: string;
  title: string;
  subtitle: string;
  sections: readonly LegalSectionItem[];
  summaryCards: ReadonlyArray<{ label: string; value: string; detail: string }>;
  children: ReactNode;
}

export default function LegalLayout({
  activeDoc,
  eyebrow,
  title,
  subtitle,
  sections,
  summaryCards,
  children,
}: LegalLayoutProps) {
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? "");
  const [tocOpen, setTocOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const otherDoc =
    activeDoc === "privacy"
      ? {
          to: "/terms" as const,
          label: "Terms of Service",
          description: "Read the rules for using AHA, user content ownership, AI disclaimers, and liability.",
        }
      : {
          to: "/privacy" as const,
          label: "Privacy Policy",
          description: "Read how AHA collects, stores, processes with AI, and protects your learning data.",
        };

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawHash = window.location.hash.replace(/^#/, "");
    if (!rawHash) return;
    const target = document.getElementById(rawHash);
    if (target) {
      setActiveId(rawHash);
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || sections.length === 0) return;

    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-96px 0px -68% 0px",
        threshold: [0, 0.25],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  function jumpTo(id: string) {
    setTocOpen(false);
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${id}`);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav solid />

      <main className="relative overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]"
        />

        <div className="relative border-b border-border px-4 pb-10 pt-24 sm:px-10 sm:pb-12 sm:pt-28 lg:px-16">
          <div className="mx-auto w-full max-w-6xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to home
              </Link>

              <nav
                aria-label="Legal documents"
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-card p-1"
              >
                <Link
                  to="/privacy"
                  className={cn(
                    "whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                    activeDoc === "privacy"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Privacy Policy
                </Link>
                <Link
                  to="/terms"
                  className={cn(
                    "whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                    activeDoc === "terms"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Terms of Service
                </Link>
              </nav>
            </div>

            <div className="mt-8 max-w-3xl">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
              <h1 className="mt-3 text-[30px] font-medium leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[42px]">
                {title}
              </h1>
              <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground sm:text-[15.5px]">
                {subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className={chip}>
                  Last updated:{" "}
                  <time dateTime={LEGAL_META.lastUpdatedIso} className="text-foreground">
                    {LEGAL_META.lastUpdated}
                  </time>
                </span>
                <span className={chip}>
                  Effective: <span className="text-foreground">{LEGAL_META.effectiveDate}</span>
                </span>
                <span className={chip}>
                  Version: <span className="font-mono text-foreground">{POLICY_VERSIONS[activeDoc]}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
                  <Scale className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Implementation draft
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-10 sm:py-14 lg:px-16">
          <div className="grid items-start gap-10 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-14">
            <aside className="hidden lg:sticky lg:top-24 lg:block" aria-label="Table of contents">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                On this page
              </p>
              <nav className="mt-4 max-h-[calc(100svh-14rem)] overflow-y-auto pr-1 no-scrollbar">
                <ol className="space-y-0.5 border-l border-border">
                  {sections.map((section) => {
                    const isActive = activeId === section.id;
                    return (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            jumpTo(section.id);
                          }}
                          className={cn(
                            "group relative -ml-px flex items-baseline gap-2.5 border-l-2 py-1.5 pl-3.5 pr-2 text-[12.5px] leading-snug transition-colors",
                            isActive
                              ? "border-primary font-medium text-foreground"
                              : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                          )}
                        >
                          <span
                            className={cn(
                              "font-mono text-[10px] tnum shrink-0",
                              isActive ? "text-primary" : "text-muted-foreground/70",
                            )}
                          >
                            {section.number}
                          </span>
                          <span>{section.title}</span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div className="mt-6 border-t border-border pt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Related
                </p>
                <Link
                  to={otherDoc.to}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-foreground transition-colors hover:text-primary"
                >
                  {otherDoc.label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </aside>

            <div className="min-w-0 max-w-[74ch]">
              <div className={cn(surfaceCard, "mb-8 overflow-hidden lg:hidden")}>
                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  aria-expanded={tocOpen}
                  aria-controls="mobile-legal-toc"
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                      Contents
                    </span>
                    <span className="text-[12.5px] text-muted-foreground">{sections.length} sections</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                      tocOpen && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
                {tocOpen && (
                  <nav
                    id="mobile-legal-toc"
                    aria-label="Table of contents"
                    className="border-t border-border p-3"
                  >
                    <ol className="grid gap-0.5 sm:grid-cols-2">
                      {sections.map((section) => {
                        const isActive = activeId === section.id;
                        return (
                          <li key={section.id}>
                            <a
                              href={`#${section.id}`}
                              onClick={(e) => {
                                e.preventDefault();
                                jumpTo(section.id);
                              }}
                              className={cn(
                                "flex items-baseline gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
                                isActive
                                  ? "bg-primary/10 font-medium text-foreground"
                                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                              )}
                            >
                              <span className="font-mono text-[10px] tnum text-primary shrink-0">
                                {section.number}
                              </span>
                              <span>{section.title}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ol>
                  </nav>
                )}
              </div>

              <div className="mb-8 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-[13px] leading-relaxed text-muted-foreground">
                    <p className="font-medium text-foreground">
                      Pre-launch implementation draft — legal review required
                    </p>
                    <p className="mt-1">
                      This document reflects AHA&apos;s current technical implementation as of{" "}
                      {LEGAL_META.lastUpdated}. It is not legal advice. Before launching AHA publicly, the
                      operator must replace every highlighted bracketed placeholder (such as{" "}
                      <Placeholder value={LEGAL_META.supportEmail} />) with accurate details and have this
                      document reviewed by a qualified legal professional.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mb-12 grid gap-3 sm:grid-cols-2">
                {summaryCards.map((card) => (
                  <div key={card.label} className={cn(surfaceCard, "p-4")}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                      {card.label}
                    </p>
                    <p className="mt-1.5 text-[14.5px] font-medium text-foreground">{card.value}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{card.detail}</p>
                  </div>
                ))}
              </div>

              <article className="space-y-11">{children}</article>

              <div
                className={cn(
                  surfaceCard,
                  "mt-14 flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center",
                )}
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Continue reading
                  </p>
                  <p className="mt-1.5 text-[17px] font-medium tracking-[-0.02em] text-foreground">
                    {otherDoc.label}
                  </p>
                  <p className="mt-1 max-w-md text-[13px] leading-relaxed text-muted-foreground">
                    {otherDoc.description}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    to={otherDoc.to}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#9F75FF]"
                  >
                    Read document
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link to="/" className={btnGhost}>
                    Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll to top"
        className={cn(
          "fixed bottom-5 right-4 z-40 grid h-10 w-10 place-items-center rounded-full border border-border bg-card/90 text-foreground shadow-lg backdrop-blur-md transition-all duration-200 hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:bottom-6 sm:right-6",
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        )}
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function LegalSection({
  id,
  number,
  title,
  highlight,
  children,
}: {
  id: string;
  number: string;
  title: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-border/70 pb-10 last:border-b-0 last:pb-0">
      <div className="group flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 inline-flex h-6 shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-[10.5px] font-medium tnum",
            highlight
              ? "border-primary/40 bg-primary/15 text-primary"
              : "border-border bg-secondary text-muted-foreground",
          )}
        >
          {number}
        </span>
        <h2 className="min-w-0 flex-1 text-[19px] font-medium leading-snug tracking-[-0.025em] text-foreground sm:text-[22px]">
          <a
            href={`#${id}`}
            className="inline-flex items-baseline gap-2 transition-colors hover:text-primary focus-visible:outline-none focus-visible:text-primary"
          >
            <span>{title}</span>
            <Hash
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
          </a>
        </h2>
      </div>
      <div className="mt-4 space-y-4 text-[14.5px] leading-[1.78] text-muted-foreground">{children}</div>
    </section>
  );
}

export function LegalSubheading({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 text-[15px] font-medium tracking-[-0.015em] text-foreground">{children}</h3>;
}

export function LegalList({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="space-y-2.5 pl-1">
      {items.map((item, idx) => (
        <li key={idx} className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
          <span className="min-w-0 flex-1">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function LegalCallout({
  title,
  tone = "neutral",
  children,
}: {
  title: string;
  tone?: "neutral" | "accent" | "warning";
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4 text-[13.5px] leading-relaxed",
        tone === "accent" && "border-primary/30 bg-primary/[0.06]",
        tone === "warning" && "border-amber-500/30 bg-amber-500/[0.06]",
        tone === "neutral" && "border-border bg-secondary/45",
      )}
    >
      <p className="font-medium text-foreground">{title}</p>
      <div className="mt-1.5 space-y-2 text-muted-foreground">{children}</div>
    </div>
  );
}

export function LegalTable({
  headers,
  rows,
}: {
  headers: readonly string[];
  rows: ReadonlyArray<readonly ReactNode[]>;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[520px] border-collapse text-left text-[13px] leading-relaxed">
        <thead>
          <tr className="border-b border-border bg-secondary/60">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-4 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/80">
          {rows.map((row, rowIdx) => (
            <tr key={rowIdx} className="align-top">
              {row.map((cell, cellIdx) => (
                <td
                  key={cellIdx}
                  className={cn(
                    "px-4 py-3 text-muted-foreground",
                    cellIdx === 0 && "font-medium text-foreground",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Placeholder({ value }: { value: string }) {
  return (
    <span className="inline break-words rounded border border-dashed border-amber-500/45 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11.5px] text-amber-800 dark:text-amber-300">
      {value}
    </span>
  );
}

export function ContactCard({ note }: { note?: ReactNode }) {
  return (
    <div className={cn(surfaceCard, "p-5")}>
      <dl className="grid gap-4 text-[13.5px] sm:grid-cols-2">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Operator / Legal entity
          </dt>
          <dd className="mt-1.5">
            <Placeholder value={LEGAL_META.operatorName} />
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Product &amp; website
          </dt>
          <dd className="mt-1.5 text-foreground">
            {LEGAL_META.productName} ·{" "}
            <a
              href={LEGAL_META.website}
              className="break-all text-primary underline-offset-4 hover:underline"
            >
              {LEGAL_META.website}
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Privacy inquiries
          </dt>
          <dd className="mt-1.5">
            <Placeholder value={LEGAL_META.privacyEmail} />
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            General support
          </dt>
          <dd className="mt-1.5">
            <Placeholder value={LEGAL_META.supportEmail} />
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Data protection contact
          </dt>
          <dd className="mt-1.5">
            <Placeholder value={LEGAL_META.dpoContact} />
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Registered / mailing address
          </dt>
          <dd className="mt-1.5">
            <Placeholder value={LEGAL_META.address} />
          </dd>
        </div>
      </dl>
      {note && <p className="mt-4 border-t border-border pt-3 text-[12.5px] text-muted-foreground">{note}</p>}
    </div>
  );
}
