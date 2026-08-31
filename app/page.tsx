"use client";

import dynamic from "next/dynamic";
import { useAppMode } from "@/lib/app-mode";
import { FoodZone } from "@/components/food/FoodZone";
import { HeroSlider } from "../components/store/HeroSlider";
import { PerksBar } from "../components/store/PerksBar";
import { CategoryCircles } from "../components/store/CategoryCircles";
import { BestsellersSection } from "../components/store/BestsellersSection";
import { Testimonials } from "../components/store/Testimonials";
import { FaqSection } from "../components/store/FaqSection";
import { PillarsSection } from "../components/store/PillarsSection";
import { ReelsSkeleton } from "../components/store/ReelsSkeleton";

// Lazy-load the heavy Reels section — deferred until after initial paint
const SocialProofSection = dynamic(
  () =>
    import("../components/store/SocialProofSection").then((m) => ({
      default: m.SocialProofSection,
    })),
  { ssr: false, loading: () => <ReelsSkeleton dark={false} /> }
);

export default function HomePage() {
  const { isRedZone } = useAppMode();

  return (
    <>
      {/* ── Shelf Store ── always mounted; hidden in food mode */}
      <div className={isRedZone ? "hidden" : "block"}>
        <div className="space-y-0">
          <HeroSlider />
          <PerksBar />
          <CategoryCircles />
          <BestsellersSection />
          <SocialProofSection />
          <Testimonials />
          <FaqSection />
          <PillarsSection />
        </div>
      </div>

      {/* ── Ready to Eat ── always mounted; hidden in shelf mode */}
      <div className={isRedZone ? "block" : "hidden"}>
        <FoodZone />
      </div>
    </>
  );
}
