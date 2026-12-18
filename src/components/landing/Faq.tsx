import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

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
    a: "Your sessions, misconceptions and knowledge map are stored against your account only, enforced with PostgreSQL Row Level Security. Other students cannot see your records, and you can delete all of your data from Settings at any time.",
  },
  {
    q: "Does AHA replace my teacher?",
    a: "No. It is a study tool that shows you where your understanding is thin and gives you a way to fix it. Your teacher still owns the classroom.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="border-t border-border bg-background px-4 py-20 sm:px-10 sm:py-24 lg:px-16">
      <div className="mx-auto grid w-full max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">FAQ</p>
          <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">Questions, answered.</h2>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
            Still unsure about something? Start a session and see the diagnosis for yourself.
          </p>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {ITEMS.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-[14.5px] font-medium hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-[13.5px] leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
