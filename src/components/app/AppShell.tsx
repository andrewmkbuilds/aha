import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  ChartLine,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Network,
  Repeat,
  Settings,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import BrandMark from "@/components/app/BrandMark";
import { initials } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { useTheme } from "@/lib/theme";

interface NavItem {
  to:
    | "/dashboard"
    | "/learn"
    | "/explain"
    | "/knowledge-map"
    | "/understanding"
    | "/analytics"
    | "/revision"
    | "/settings";
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/learn", label: "Learn", icon: BookOpen },
  { to: "/explain", label: "Explain it back", icon: MessageSquare },
  { to: "/knowledge-map", label: "Knowledge map", icon: Network },
  { to: "/understanding", label: "Understanding engine", icon: Brain },
  { to: "/analytics", label: "Analytics", icon: ChartLine },
  { to: "/revision", label: "Revision centre", icon: Repeat },
  { to: "/settings", label: "Settings", icon: Settings },
];

function NavItems({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Workspace navigation">
      {NAV.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors ${
              active
                ? "bg-primary/10 font-medium text-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {active && (
              <motion.span
                layoutId="aha-active-nav"
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="absolute left-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-primary"
              />
            )}
            <item.icon className={`h-4 w-4 ${active ? "text-primary" : ""}`} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function ProfileBlock() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const name = user?.first_name || user?.full_name || "Student";

  return (
    <div className="space-y-1 border-t border-border pt-3">
      <Link
        to="/settings"
        className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-secondary"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-[11px] font-semibold text-white">
          {initials(name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium text-foreground">{name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {user?.grade_level || "High school"}
          </span>
        </span>
      </Link>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={toggle}
          className="flex flex-1 items-center gap-2 rounded-lg px-2 py-2 text-[12.5px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Log out"
          className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-2 pt-1.5 text-[11px] text-muted-foreground">
        <Link to="/privacy" className="transition-colors hover:text-foreground">
          Privacy Policy
        </Link>
        <span aria-hidden="true" className="text-border">
          ·
        </span>
        <Link to="/terms" className="transition-colors hover:text-foreground">
          Terms of Service
        </Link>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, isLoadingAuth } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isLoadingAuth) return;
    if (user && !user.onboarded) {
      void navigate({ to: "/onboarding" });
    }
  }, [user, isLoadingAuth, navigate]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col justify-between overflow-y-auto border-r border-border bg-card px-3 py-5 text-card-foreground lg:flex">
        <div>
          <Link to="/dashboard" className="mb-6 flex items-center gap-2.5 px-2 text-foreground">
            <BrandMark size="md" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">AHA</span>
          </Link>
          <NavItems pathname={pathname} />
        </div>
        <ProfileBlock />
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:hidden">
        <Link to="/dashboard" className="flex items-center gap-2 text-foreground">
          <BrandMark size="sm" />
          <span className="text-[15px] font-semibold">AHA</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation"
          aria-expanded={open}
          className="grid h-9 w-9 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-x-0 top-14 z-40 max-h-[calc(100svh-3.5rem)] overflow-y-auto border-b border-border bg-card px-3 pb-4 pt-2 shadow-xl lg:hidden"
          >
            <NavItems pathname={pathname} onNavigate={() => setOpen(false)} />
            <div className="mt-3">
              <ProfileBlock />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="lg:pl-[248px]">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">{children}</div>
      </main>
    </div>
  );
}
