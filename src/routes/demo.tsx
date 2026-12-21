import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  CalendarClock,
  ClipboardCheck,
  Compass,
  Cpu,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Info,
  LayoutDashboard,
  Mic,
  Network,
  PenTool,
  ShieldCheck,
  Sparkles,
  Swords,
} from "lucide-react";
import { useEffect } from "react";
import BrandMark from "@/components/app/BrandMark";
import { useAuth } from "@/lib/AuthContext";
import { btnGhost, btnPrimary } from "@/lib/ui";

export const Route = createFileRoute("/demo")({
  component: JudgeDemoPage,
});

const HIGHLIGHTS = [
  {
    to: "/visual-lab",
    title: "AHA Visual Lab (6 Labs · 8 Flagship Demos)",
    desc: "Interactive Photosynthesis, Human Heart, Newton's Laws, Circuits, Quadratics, Bonding, 3D Solar System, Sorting & Drag-Drop-Build.",
    icon: Atom,
  },
  {
    to: "/explore",
    title: "Concept Explorer & 6-Stage Visual Path",
    desc: "Discover → Explore → Experiment → Understand → Apply → Master with interactive visual models first.",
    icon: Compass,
  },
  {
    to: "/whiteboard",
    title: "AI Visual Whiteboard & Sketch Review",
    desc: "Clickable step-by-step proofs & diagrams paired with a freehand drawing canvas and visual AI feedback.",
    icon: PenTool,
  },
  {
    to: "/dashboard",
    title: "Student Dashboard + Insight Engine",
    desc: "Cross-platform intelligence cards tracing patterns across exams, misconceptions, and explanations.",
    icon: LayoutDashboard,
  },
  {
    to: "/knowledge-map",
    title: "AHA Neural Map + AI Gap Discovery",
    desc: "Zoomable 4-subject universe with 7 concept states, cross-subject links, and 3 hidden gaps.",
    icon: Network,
  },
  {
    to: "/cognitive-twin",
    title: "AHA Cognitive Twin",
    desc: "Separates deterministic observed metrics from AI working hypotheses (strictly non-clinical).",
    icon: Cpu,
  },
  {
    to: "/tutor",
    title: "Live AI Tutor + Voice Learning",
    desc: "8 pedagogical explanation modes, voice capture, and live understanding-state detection.",
    icon: Mic,
  },
  {
    to: "/lab",
    title: "Multimodal Learning Lab",
    desc: "Chloroplast diagram error detection, handwritten mechanics audit, flashcards, and source Q&A.",
    icon: FlaskConical,
  },
  {
    to: "/exam",
    title: "Exam Simulator & Intelligence Report",
    desc: "Timed practice exam + AP Physics Mechanics report with partial marks and rubric audit.",
    icon: ClipboardCheck,
  },
  {
    to: "/arena",
    title: "Knowledge Arena",
    desc: "Multi-stage Boss Battle, Daily Weakness Challenge, verified streaks, and outcome achievements.",
    icon: Swords,
  },
  {
    to: "/planner",
    title: "Dynamic AI Study Planner",
    desc: "7-day rolling schedule that adapts to mock exam results, missed tasks, and forgetting risk.",
    icon: CalendarClock,
  },
  {
    to: "/what-if",
    title: "What-If Learning Simulator",
    desc: "Model hypothetical study scenarios with explicit assumptions and uncertainty ranges.",
    icon: GitBranch,
  },
  {
    to: "/teacher",
    title: "AI Teacher Hub (Anonymized)",
    desc: "Class mastery distribution and misconception hotspots for Period 3 Honors Physics (24 students).",
    icon: GraduationCap,
  },
] as const;

function JudgeDemoPage() {
  const { enterDemo } = useAuth();

  useEffect(() => {
    document.title = "ForgeHacks Judge Demo · AHA 2.0";
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size="md" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">AHA</span>
            <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-primary">
              2.0
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/" className={btnGhost}>
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
            <Link to="/login" className={btnPrimary}>
              Sign in for Live AI
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-3xl border border-primary/30 bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
              <Sparkles className="h-3 w-3" /> ForgeHacks December 2026 · Judge Demo Sandbox
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3" /> Zero real user data accessed
            </span>
          </div>

          <h1 className="mt-4 text-[28px] font-medium leading-tight tracking-[-0.03em] sm:text-[36px]">
            Explore AHA 2.0 instantly — no signup or API keys required.
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
            Step into the realistic workspace of <strong className="text-foreground">Maya Lin (Grade 11)</strong>{" "}
            across Mathematics, Physics, Biology, and Chemistry — pre-populated with 12 concepts, active &amp;
            resolved misconceptions, an AP Physics Exam Intelligence Report, multimodal diagram &amp; handwritten
            note audits, a Cognitive Twin, and an anonymized Teacher Classroom.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => enterDemo("/visual-lab")} className={`${btnPrimary} h-11 px-6`}>
              Open AHA Visual Lab (8 Interactive Demos) <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => enterDemo("/dashboard")} className={`${btnGhost} h-11 px-5`}>
              Launch Student Dashboard
            </button>
            <button type="button" onClick={() => enterDemo("/knowledge-map")} className={`${btnGhost} h-11 px-5`}>
              Jump to Neural Map
            </button>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-border bg-secondary/40 px-4 py-3 text-[12px] text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              <strong className="text-foreground">Transparent Demo vs. Live AI:</strong> Everything inside Judge
              Demo Mode runs in an isolated client-side sandbox using clearly labeled pre-generated sample
              responses so judges can test every flow without hitting rate limits or touching real student
              accounts. Sign in at <Link to="/login" className="text-primary underline">Login</Link> to run live
              server-side Gemini/OpenAI workflows persisted in Supabase PostgreSQL with Row Level Security.
            </p>
          </div>
        </section>

        <section>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Direct jump into any AHA 2.0 capability
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => enterDemo(item.to)}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50"
              >
                <div>
                  <item.icon className="h-4 w-4 text-primary" />
                  <h2 className="mt-2.5 text-[14px] font-medium group-hover:text-primary">{item.title}</h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
                  Open in demo <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
