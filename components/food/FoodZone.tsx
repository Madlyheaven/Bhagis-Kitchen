"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { type DishCategory, categoryToSlug } from "@/data/food-menu";
import { SectionReveal } from "@/components/shared/SectionReveal";
import { CartSheet } from "./CartSheet";
import { FoodHeroBanner } from "./FoodHeroBanner";
import { FoodRewardsGuideCard } from "./FoodRewardsGuideCard";
import { FoodCategoryCircles } from "./FoodCategoryCircles";
import { FoodBestsellersSection } from "./FoodBestsellersSection";
import { FoodTestimonials } from "./FoodTestimonials";
import { FoodFaqSection } from "./FoodFaqSection";
import { ReelsSkeleton } from "@/components/store/ReelsSkeleton";
import { FoodAboutSection } from "./FoodAboutSection";
import { SHOW_REELS } from "@/lib/feature-flags";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { PillarsSection } from "@/components/store/PillarsSection";

// Lazy-load the heavy Reels section — deferred until after initial food zone paint
const FoodSocialProofSection = dynamic(
  () =>
    import("./FoodSocialProofSection").then((m) => ({
      default: m.FoodSocialProofSection,
    })),
  { ssr: false, loading: () => <ReelsSkeleton dark={true} /> },
);

export function FoodZone() {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);

  const handleCategoryClick = (cat: DishCategory) => {
    router.push(`/food/category/${categoryToSlug(cat)}`);
  };

  // Listen for the Navbar Cart button dispatching "foodzone-open-cart"
  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8F8]">
      <SectionReveal name="hero">
        <FoodHeroBanner onCategoryClick={handleCategoryClick} />
      </SectionReveal>
      <SectionReveal name="rewards-guide">
        <FoodRewardsGuideCard />
      </SectionReveal>
      <SectionReveal name="categories">
        <FoodCategoryCircles />
      </SectionReveal>
      <SectionReveal name="bestsellers">
        <FoodBestsellersSection />
      </SectionReveal>
      <SectionReveal name="rewards">
        <div className="site-container py-3">
          <OfferProgressBar store="food" collapsible />
        </div>
      </SectionReveal>
      {SHOW_REELS && (
        <SectionReveal name="reels">
          <FoodSocialProofSection />
        </SectionReveal>
      )}
      <SectionReveal name="community">
        <FoodTestimonials />
      </SectionReveal>
      <SectionReveal name="founder">
        <FoodAboutSection />
      </SectionReveal>
      <SectionReveal name="food-pillars">
        <PillarsSection store="food" mobileOnly />
      </SectionReveal>
      <SectionReveal name="faq">
        <FoodFaqSection />
      </SectionReveal>

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
