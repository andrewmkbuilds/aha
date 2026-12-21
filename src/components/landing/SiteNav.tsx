import { Link } from "@tanstack/react-router";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import BrandMark from "@/components/app/BrandMark";
import { useAuth } from "@/lib/AuthContext";
import { useTheme } from "@/lib/theme";

const LINKS = [
  { label: "How it works", hash: "how-it-works" },
  { label: "Features", hash: "features" },
  { label: "Knowledge map", hash: "knowledge-map" },
  { label: "FAQ", hash: "faq" },
] as const;

export default function SiteNav({ solid = false }: { solid?: boolean } = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Over the dark WebGL hero at scroll top, keep light foregrounds; once scrolled
  // (or on solid inner pages like /privacy and /terms), adapt smoothly to the active theme.
  const isSolid = solid || scrolled || open;
  const solidLight = isSolid && theme === "light";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        isSolid
          ? solidLight
            ? "border-b border-[#E2E4EC] bg-[#F8F9FC]/95 text-[#0A0A10] backdrop-blur-xl"
            : "border-b border-white/10 bg-[#09090F]/85 text-[#F4F4F8] backdrop-blur-xl"
          : "bg-transparent text-[#F4F4F8]"
      }`}
    >
      <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-10 lg:px-16">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="AHA home">
          <BrandMark size="md" />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">AHA</span>
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.hash}
              to="/"
              hash={l.hash}
              className={`whitespace-nowrap text-[13.5px] transition-colors ${
                solidLight ? "text-[#4E4E62] hover:text-[#0A0A10]" : "text-[#A9A5B8] hover:text-[#F4F4F8]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors ${
              solidLight
                ? "text-muted-foreground hover:bg-secondary hover:text-foreground"
                : "text-[#A9A5B8] hover:bg-white/10 hover:text-[#F4F4F8]"
            }`}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/demo"
            className={`hidden h-9 items-center whitespace-nowrap rounded-full border px-3 text-[13px] font-medium transition-colors md:inline-flex ${
              solidLight
                ? "border-primary/35 bg-primary/8 text-primary hover:bg-primary/15"
                : "border-[#A78BFA]/35 bg-[#8B5CF6]/15 text-[#E9D5FF] hover:bg-[#8B5CF6]/25"
            }`}
          >
            Judge Demo
          </Link>
          <Link
            to="/login"
            className={`hidden h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-medium transition-colors sm:inline-flex ${
              solidLight ? "text-[#0A0A10] hover:bg-black/5" : "text-[#D8D6E4] hover:bg-white/10"
            }`}
          >
            Sign in
          </Link>
          <Link
            to={isAuthenticated ? "/dashboard" : "/register"}
            className={`inline-flex h-9 items-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors sm:px-4 sm:text-[13.5px] ${
              solidLight
                ? "bg-primary text-white hover:bg-[#9F75FF]"
                : "bg-[#F4F4F8] text-[#09090F] hover:bg-white"
            }`}
          >
            {isAuthenticated ? "Dashboard" : "Start learning"}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full lg:hidden ${
              solidLight
                ? "text-muted-foreground hover:bg-secondary hover:text-foreground"
                : "text-[#A9A5B8] hover:bg-white/10 hover:text-[#F4F4F8]"
            }`}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          className={`border-t px-6 py-4 lg:hidden ${
            solidLight ? "border-[#E2E4EC] bg-[#F8F9FC]" : "border-white/10 bg-[#09090F]"
          }`}
        >
          <div className="flex flex-col">
            {LINKS.map((l) => (
              <Link
                key={l.hash}
                to="/"
                hash={l.hash}
                onClick={() => setOpen(false)}
                className={`py-2.5 text-sm ${
                  solidLight
                    ? "text-muted-foreground hover:text-foreground"
                    : "text-[#C9C6D6] hover:text-[#F4F4F8]"
                }`}
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/demo"
              onClick={() => setOpen(false)}
              className={`py-2.5 text-sm font-medium ${
                solidLight ? "text-primary" : "text-[#C4B5FD]"
              }`}
            >
              Try Judge Demo
            </Link>
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className={`py-2.5 text-sm ${
                solidLight
                  ? "text-muted-foreground hover:text-foreground"
                  : "text-[#C9C6D6] hover:text-[#F4F4F8]"
              }`}
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
