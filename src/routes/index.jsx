import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import SiteNav from "@/components/landing/SiteNav";
import RisingTileHero from "@/components/landing/RisingTileHero";
import ProductPreview from "@/components/landing/ProductPreview";
import LearningCycle from "@/components/landing/LearningCycle";
import Features from "@/components/landing/Features";
import KnowledgeMapDemo from "@/components/landing/KnowledgeMapDemo";
import Impact from "@/components/landing/Impact";
import Faq from "@/components/landing/Faq";
import SiteFooter from "@/components/landing/SiteFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AHA — Don't just learn it. Understand it." },
      {
        name: "description",
        content:
          "AHA is an AI learning intelligence system for high school students. It diagnoses misconceptions, rebuilds understanding and verifies that real learning happened.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <main>
        <RisingTileHero />
        <ProductPreview />
        <LearningCycle />
        <Features />
        <KnowledgeMapDemo />
        <Impact />
        <Faq />

        <section className="border-t border-border bg-background px-6 py-20 sm:px-10 lg:px-16">
          <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] border border-border bg-card px-6 py-14 text-center sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[36rem] -translate-x-1/2 rounded-full bg-[#8B5CF6]/20 blur-3xl"
            />
            <p className="relative font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
              Start with one concept
            </p>
            <h2 className="relative mx-auto mt-4 max-w-xl text-3xl font-medium tracking-[-0.035em] sm:text-[40px] sm:leading-[1.05]">
              Bring the thing you don't understand.
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
              AHA will find out what you already think, fix the part that is wrong, and then prove whether it stuck.
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/register"
                className="group inline-flex h-11 items-center gap-2 rounded-full bg-[#8B5CF6] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#9F75FF]"
              >
                Start learning
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/login"
                className="inline-flex h-11 items-center rounded-full border border-border px-6 text-[14px] font-medium text-foreground transition-colors hover:bg-secondary"
              >
                I already have an account
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}