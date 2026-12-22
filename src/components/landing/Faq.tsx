import { Link } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { typeLabel, typeLandingSection, typeSecondary } from "@/lib/ui";

const ITEMS = [
  {
    q: "Who is AHA built for?",
    a: "High school students first — grades 9 to 12 — across maths, sciences and any subject where understanding builds on itself. The explanation adapts to the grade level you set during onboarding.",
  },
  {
    q: "How is this different from asking an AI for the answer?",
    a: "A chatbot gives you an explanation and moves on. AHA starts by finding out what you already think, names the specific step where your reasoning breaks, rebuilds from that point, and then checks whether you can apply it without help.",
  },
  {
    q: "When does a concept count as mastered?",
    a: "Only when you answer a transfer question — the same idea in a context you have not seen — correctly and independently. Finishing a session, watching an explanation or collecting hints does not award mastery.",
  },
  {
    q: "Can I upload my own notes or a PDF?",
    a: "Yes. Upload study notes or a PDF in the learning workspace and AHA extracts the content, then builds diagnostic questions, explanations and revision from that material instead of generic examples.",
  },
  {
    q: "What happens to what AHA learns about me?",
    a: (
      <>
        Your sessions, misconceptions, explanations, and knowledge map are stored against your account in
        Supabase PostgreSQL with Row Level Security, so other students cannot access them. AI features send
        your study inputs server-side to our configured AI provider (currently Google Gemini) without your
        email, user ID, or first name in prompt templates. From Settings, you can use{" "}
        <strong className="font-medium text-foreground">Delete learning data</strong> to clear all learning
        records and uploaded files (including interrupted uploads) at any time, or{" "}
        <strong className="font-medium text-foreground">Delete account</strong> to permanently delete your
        entire account (including your login identity). Routine infrastructure logs and provider backups cycle
        out on each provider&apos;s own schedule — see our{" "}
        <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
          Privacy Policy
        </Link>{" "}
        for full details.
      </>
    ),
  },
  {
    q: "Does AHA replace my teacher?",
    a: "No. It is a study tool that shows you where your understanding is thin and gives you a way to fix it. Your teacher still owns the classroom.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="border-t border-border bg-background px-4 py-14 sm:px-10 sm:py-16 lg:px-16">
      <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className={typeLabel}>FAQ</p>
          <h2 className={`mt-2 ${typeLandingSection}`}>Questions, answered.</h2>
          <p className={`mt-2.5 max-w-sm ${typeSecondary}`}>
            Still unsure about something? Start a session and see the diagnosis for yourself.
          </p>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {ITEMS.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-[14px] font-medium hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-[13px] leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
