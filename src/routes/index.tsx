import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import Faq from "@/components/landing/Faq";
import Features from "@/components/landing/Features";
import Impact from "@/components/landing/Impact";
import KnowledgeMapDemo from "@/components/landing/KnowledgeMapDemo";
import LearningCycle from "@/components/landing/LearningCycle";
import ProductPreview from "@/components/landing/ProductPreview";
import RisingTileHero from "@/components/landing/RisingTileHero";
import SiteFooter from "@/components/landing/SiteFooter";
import SiteNav from "@/components/landing/SiteNav";
import { btnGhost, btnPrimary, typeLabel, typeLandingSection, typeSecondary } from "@/lib/ui";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  useEffect(() => {
    document.title = "AHA — Don't just learn it. Understand it.";
  }, []);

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

        <section className="border-t border-border bg-background px-4 py-14 sm:px-10 sm:py-16 lg:px-16">
          <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[22px] border border-border bg-card px-6 py-10 text-center sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[36rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
            />
            <p className={`relative ${typeLabel}`}>Start with one concept</p>
            <h2 className={`relative mx-auto mt-2.5 max-w-xl ${typeLandingSection}`}>
              Bring the thing you don&apos;t understand.
            </h2>
            <p className={`relative mx-auto mt-2.5 max-w-md ${typeSecondary}`}>
              AHA will find out what you already think, fix the part that is wrong, and then prove whether it
              stuck.
            </p>
            <div className="relative mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link to="/register" className={`group ${btnPrimary} h-10 px-5`}>
                Start learning
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link to="/login" className={`${btnGhost} h-10 px-5`}>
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
