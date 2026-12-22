import {
  FileText,
  GitBranch,
  Lightbulb,
  Network,
  Repeat,
  ShieldCheck,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import { typeLabel, typeLandingSection, typeSecondary } from "@/lib/ui";

const FEATURES: ReadonlyArray<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Target,
    title: "Misconceptions, not marks",
    body: "AHA reads your answer for the reasoning behind it, then says exactly which step went wrong and why.",
  },
  {
    icon: Sparkles,
    title: "Explanations that adapt",
    body: "Five styles — simple, step-by-step, real-world, visual, analogy — rebuilt around what you already know.",
  },
  {
    icon: ShieldCheck,
    title: "Verified, not assumed",
    body: "Mastery needs a transfer question answered independently. Completion alone never awards it.",
  },
  {
    icon: Network,
    title: "A knowledge map that grows",
    body: "Every concept you touch becomes a node with its status, prerequisites and history attached.",
  },
  {
    icon: FileText,
    title: "Your own material",
    body: "Upload notes or a PDF and AHA builds diagnostics, explanations and revision from that content.",
  },
  {
    icon: Repeat,
    title: "Revision with memory",
    body: "The revision centre prioritises what you got wrong, what is fading and what it depends on.",
  },
  {
    icon: GitBranch,
    title: "Prerequisites surfaced",
    body: "If the gap is foundational, AHA shows the concept underneath it instead of pushing forward.",
  },
  {
    icon: Lightbulb,
    title: "Hints before answers",
    body: "Ask for help and you get a nudge, not the solution. The reasoning stays yours.",
  },
];

export default function Features() {
  return (
    <section
      id="features"
      className="border-t border-border bg-background px-4 py-14 sm:px-10 sm:py-16 lg:px-16"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className={typeLabel}>Capabilities</p>
            <h2 className={`mt-2 ${typeLandingSection}`}>Built for the part that actually matters.</h2>
          </div>
          <p className={`max-w-sm ${typeSecondary}`}>
            Everything here exists to answer one question honestly: did the understanding happen?
          </p>
        </div>

        <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_18px_48px_-34px_rgba(139,92,246,0.55)]"
            >
              <div className="grid h-8 w-8 place-items-center rounded-xl border border-border bg-secondary transition-colors group-hover:border-primary/30 group-hover:bg-primary/10">
                <f.icon className="h-4 w-4 text-primary" />
              </div>
              <h3 className="mt-3 text-[14.5px] font-medium tracking-[-0.01em]">{f.title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
