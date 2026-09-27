"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { useAppMode } from "@/lib/app-mode";
import { FoodZone } from "@/components/food/FoodZone";
import { SectionReveal } from "@/components/shared/SectionReveal";
import { HeroSlider } from "../components/store/HeroSlider";
import { PerksBar } from "../components/store/PerksBar";
import { CategoryCircles } from "../components/store/CategoryCircles";
import { BestsellersSection } from "../components/store/BestsellersSection";
import { Testimonials } from "../components/store/Testimonials";
import { AboutMeSection } from "../components/store/AboutMeSection";
import { FaqSection } from "../components/store/FaqSection";
import { PillarsSection } from "../components/store/PillarsSection";
import { ReelsSkeleton } from "../components/store/ReelsSkeleton";
import { SHOW_REELS } from "@/lib/feature-flags";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";

// Lazy-load the heavy Reels section — deferred until after initial paint
const SocialProofSection = dynamic(
  () =>
    import("../components/store/SocialProofSection").then((m) => ({
      default: m.SocialProofSection,
    })),
  { ssr: false, loading: () => <ReelsSkeleton dark={false} /> },
);

export default function HomePage() {
  const { isRedZone } = useAppMode();

  // "Mount once, keep alive" — only mount each zone the first time the user
  // visits it. After that it stays mounted (hidden via CSS) so iframes and
  // state are never destroyed on store switches.
  const [hasVisitedShelf, setHasVisitedShelf] = useState(!isRedZone);
  const [hasVisitedFood, setHasVisitedFood] = useState(isRedZone);

  useEffect(() => {
    if (isRedZone) setHasVisitedFood(true);
    else setHasVisitedShelf(true);
  }, [isRedZone]);

  return (
    <>
      {/* ── Shelf Store ── rendered only after first visit; hidden when in food mode */}
      {hasVisitedShelf && (
        <div className={isRedZone ? "hidden" : "block"}>
          <div className="space-y-0">
            <SectionReveal name="shelf-hero">
              <HeroSlider />
            </SectionReveal>
            <SectionReveal name="shelf-perks">
              <PerksBar />
            </SectionReveal>
            <SectionReveal name="shelf-categories">
              <CategoryCircles />
            </SectionReveal>
            <SectionReveal name="shelf-bestsellers">
              <BestsellersSection />
            </SectionReveal>
            <SectionReveal name="shelf-rewards">
              <div className="site-container py-4">
                <OfferProgressBar />
              </div>
            </SectionReveal>
            {SHOW_REELS && (
              <SectionReveal name="shelf-reels">
                <SocialProofSection />
              </SectionReveal>
            )}
            <SectionReveal name="shelf-community">
              <Testimonials />
            </SectionReveal>
            <SectionReveal name="shelf-founder">
              <AboutMeSection />
            </SectionReveal>
            <SectionReveal name="shelf-faq">
              <FaqSection />
            </SectionReveal>
            <SectionReveal name="shelf-pillars">
              <PillarsSection />
            </SectionReveal>
          </div>
        </div>
      )}

      {/* ── Ready to Eat ── rendered only after first visit; hidden when in shelf mode */}
      {hasVisitedFood && (
        <div className={isRedZone ? "block" : "hidden"}>
          <FoodZone />
        </div>
      )}
    </>
  );
}
