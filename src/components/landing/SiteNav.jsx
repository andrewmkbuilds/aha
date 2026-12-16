import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/AuthContext";

const LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Features", href: "#features" },
  { label: "Knowledge map", href: "#knowledge-map" },
  { label: "FAQ", href: "#faq" },
];

export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? "border-b border-white/10 bg-[#09090F]/80 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-10 lg:px-16">
        <Link to="/" className="flex items-center gap-2.5" aria-label="AHA home">
          <span className="relative grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] shadow-[0_8px_24px_-8px_rgba(139,92,246,0.9)]">
            <span className="h-2 w-2 rounded-full bg-white" />
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#F4F4F8]">AHA</span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-[13.5px] text-[#A9A5B8] transition-colors hover:text-[#F4F4F8]"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="grid h-9 w-9 place-items-center rounded-full text-[#A9A5B8] transition-colors hover:bg-white/8 hover:text-[#F4F4F8]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/login"
            className="hidden h-9 items-center rounded-full px-3.5 text-[13.5px] font-medium text-[#D8D6E4] transition-colors hover:bg-white/8 sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            to={isAuthenticated ? "/dashboard" : "/register"}
            className="inline-flex h-9 items-center rounded-full bg-[#F4F4F8] px-4 text-[13.5px] font-semibold text-[#09090F] transition-colors hover:bg-white"
          >
            {isAuthenticated ? "Dashboard" : "Start learning"}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            className="grid h-9 w-9 place-items-center rounded-full text-[#A9A5B8] hover:bg-white/8 hover:text-[#F4F4F8] md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-white/10 px-6 py-4 md:hidden">
          <div className="flex flex-col">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-2.5 text-sm text-[#C9C6D6] hover:text-[#F4F4F8]"
              >
                {l.label}
              </a>
            ))}
            <Link to="/login" className="py-2.5 text-sm text-[#C9C6D6] hover:text-[#F4F4F8]">
              Sign in
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}