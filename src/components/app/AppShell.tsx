import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Atom,
  BookOpen,
  Brain,
  CalendarClock,
  ChartLine,
  ClipboardCheck,
  Compass,
  Cpu,
  FlaskConical,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Network,
  PenTool,
  Repeat,
  Settings,
  Sparkles,
  Sun,
  Swords,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import BrandMark from "@/components/app/BrandMark";
import { initials } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { useTheme } from "@/lib/theme";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Visual Learning",
    items: [
      { to: "/visual-lab", label: "Visual Lab", icon: Atom },
      { to: "/explore", label: "Concept Explorer", icon: Compass },
      { to: "/whiteboard", label: "AI Whiteboard", icon: PenTool },
    ],
  },
  {
    title: "Core",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/learn", label: "Learn", icon: BookOpen },
      { to: "/tutor", label: "Live Tutor", icon: Mic },
      { to: "/explain", label: "Explain It Back", icon: MessageSquare },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { to: "/knowledge-map", label: "Neural Map", icon: Network },
      { to: "/cognitive-twin", label: "Cognitive Twin", icon: Cpu },
      { to: "/understanding", label: "Understanding Engine", icon: Brain },
      { to: "/analytics", label: "Analytics", icon: ChartLine },
    ],
  },
  {
    title: "Practice & Planning",
    items: [
      { to: "/lab", label: "Learning Lab", icon: FlaskConical },
      { to: "/exam", label: "Exam Simulator", icon: ClipboardCheck },
      { to: "/arena", label: "Knowledge Arena", icon: Swords },
      { to: "/planner", label: "Study Planner", icon: CalendarClock },
      { to: "/what-if", label: "What-If Simulator", icon: GitBranch },
      { to: "/revision", label: "Revision Centre", icon: Repeat },
    ],
  },
  {
    title: "Ecosystem",
    items: [
      { to: "/teacher", label: "Teacher Hub", icon: GraduationCap },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const DEMO_SHORTCUTS = [
  { to: "/visual-lab", label: "Visual Lab" },
  { to: "/explore", label: "Concept Explorer" },
  { to: "/whiteboard", label: "AI Whiteboard" },
  { to: "/knowledge-map", label: "Neural Map" },
  { to: "/cognitive-twin", label: "Cognitive Twin" },
  { to: "/tutor", label: "Live Tutor" },
  { to: "/lab", label: "Multimodal Lab" },
  { to: "/exam", label: "Exam Sim" },
  { to: "/arena", label: "Arena" },
  { to: "/what-if", label: "What-If" },
  { to: "/teacher", label: "Teacher Hub" },
];

function NavItems({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="space-y-4" aria-label="Workspace navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-3 font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground/80">
            {group.title}
          </p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to as "/dashboard"}
                  onClick={onNavigate}
                  className={`group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                    active
                      ? "bg-primary/10 font-medium text-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="aha-active-nav"
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="absolute left-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-primary"
                    />
                  )}
                  <item.icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-primary" : ""}`} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function ProfileBlock() {
  const { user, isDemo, exitDemo, logout } = useAuth();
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
          <span className="flex items-center gap-1.5 truncate text-[13px] font-medium text-foreground">
            {name}
            {isDemo && (
              <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[8.5px] uppercase text-primary">
                Demo
              </span>
            )}
          </span>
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
          onClick={() => (isDemo ? exitDemo("/") : void logout())}
          aria-label={isDemo ? "Exit demo mode" : "Log out"}
          title={isDemo ? "Exit demo mode" : "Log out"}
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
  const { user, isDemo, exitDemo, isLoadingAuth } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isLoadingAuth) return;
    if (user && !user.isDemo && !user.onboarded) {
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
          <Link to="/dashboard" className="mb-5 flex items-center gap-2.5 px-2 text-foreground">
            <BrandMark size="md" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">AHA</span>
            <span className="rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-primary">
              2.0
            </span>
          </Link>
          <NavItems pathname={pathname} />
        </div>
        <div className="mt-4">
          <ProfileBlock />
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:hidden">
        <Link to="/dashboard" className="flex items-center gap-2 text-foreground">
          <BrandMark size="sm" />
          <span className="text-[15px] font-semibold">AHA</span>
          <span className="rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-primary">
            2.0
          </span>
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
        {isDemo && (
          <div className="border-b border-primary/25 bg-primary/[0.06] px-4 py-2.5 sm:px-6 lg:px-10">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-white">
                  <Sparkles className="h-2.5 w-2.5" /> Judge Demo Mode
                </span>
                <span className="text-foreground">
                  Sample student: <strong>Maya Lin (Grade 11)</strong>
                </span>
                <span className="text-muted-foreground">
                  · Pre-generated demo sandbox (no real student data accessed)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => exitDemo("/login")}
                  className="rounded-full border border-primary/40 bg-background px-3 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary hover:text-white"
                >
                  Sign in for Live AI
                </button>
                <button
                  type="button"
                  onClick={() => exitDemo("/")}
                  className="rounded-full border border-border bg-background px-3 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  Exit demo
                </button>
              </div>
            </div>
            <div className="mx-auto mt-2 flex max-w-6xl gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {DEMO_SHORTCUTS.map((s) => (
                <Link
                  key={s.to}
                  to={s.to as "/dashboard"}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] transition-colors ${
                    pathname === s.to
                      ? "border-primary bg-primary/15 font-medium text-primary"
                      : "border-border bg-background/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">{children}</div>
      </main>
    </div>
  );
}
