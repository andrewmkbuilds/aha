import { Link } from "@tanstack/react-router";
import BrandMark from "@/components/app/BrandMark";

interface FooterLink {
  label: string;
  to: "/" | "/register" | "/login" | "/dashboard" | "/privacy" | "/terms";
  hash?: string;
}

const COLUMNS: ReadonlyArray<{ title: string; links: readonly FooterLink[] }> = [
  {
    title: "Product",
    links: [
      { label: "How it works", to: "/", hash: "how-it-works" },
      { label: "Features", to: "/", hash: "features" },
      { label: "Knowledge map", to: "/", hash: "knowledge-map" },
      { label: "FAQ", to: "/", hash: "faq" },
    ],
  },
  {
    title: "Start",
    links: [
      { label: "Create an account", to: "/register" },
      { label: "Sign in", to: "/login" },
      { label: "Dashboard", to: "/dashboard" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#09090F] px-4 py-14 sm:px-10 lg:px-16">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <div className="flex flex-col justify-between gap-10 sm:flex-row">
          <div className="max-w-xs">
            <Link to="/" className="inline-flex items-center gap-2.5" aria-label="AHA home">
              <BrandMark size="md" />
              <span className="text-[17px] font-semibold text-[#F4F4F8]">AHA</span>
            </Link>
            <p className="mt-4 text-[13.5px] leading-relaxed text-[#8B8798]">
              Don&apos;t just learn it. Understand it. Built for high school students who want proof that the
              learning actually landed.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:flex sm:flex-wrap sm:gap-x-14 sm:gap-y-8">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#6F6B80]">
                  {col.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        to={l.to}
                        hash={l.hash}
                        className="text-[13.5px] text-[#A9A5B8] transition-colors hover:text-[#F4F4F8]"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-6 text-[12px] text-[#6F6B80] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AHA · Learning intelligence for high school</p>
          <p>AHA supports your learning. It does not replace your teacher.</p>
        </div>
      </div>
    </footer>
  );
}
