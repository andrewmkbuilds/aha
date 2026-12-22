import { typeLabel, typeLandingSection, typeSecondary } from "@/lib/ui";

const FACTS = [
  {
    k: "Six",
    v: "phases in every learning session",
    d: "Diagnose, identify, rebuild, challenge, verify, track.",
  },
  {
    k: "Five",
    v: "explanation styles, rebuilt per student",
    d: "Simple, step-by-step, real-world, visual, analogy.",
  },
  { k: "Zero", v: "generic “try again” feedback", d: "Every diagnosis points at the step that broke." },
  { k: "One", v: "standard for mastery", d: "A transfer question answered independently." },
];

export default function Impact() {
  return (
    <section className="border-t border-border bg-secondary/40 px-4 py-14 sm:px-10 sm:py-16 lg:px-16">
      <div className="mx-auto w-full max-w-6xl">
        <div className="max-w-xl">
          <p className={typeLabel}>Why it is different</p>
          <h2 className={`mt-2 ${typeLandingSection}`}>A tutor that can show its work.</h2>
          <p className={`mt-2.5 ${typeSecondary}`}>
            Most tools count what you completed. AHA keeps evidence of what changed in your head, and tells
            you where that evidence is thin.
          </p>
        </div>

        <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.k} className="rounded-2xl border border-border bg-card p-5">
              <p className="text-[24px] font-medium tracking-[-0.03em] text-gradient-violet">{f.k}</p>
              <p className="mt-2.5 text-[13.5px] font-medium leading-snug">{f.v}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>

        <blockquote className="mt-7 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <p className="max-w-3xl text-[14.5px] leading-relaxed tracking-[-0.01em] sm:text-[16px]">
            “A student arrives confused. AHA finds the one wrong turn, rebuilds from there, and then asks them
            to solve something new, alone. That answer is the proof.”
          </p>
          <footer className={`mt-3 ${typeLabel}`}>The AHA principle</footer>
        </blockquote>
      </div>
    </section>
  );
}
