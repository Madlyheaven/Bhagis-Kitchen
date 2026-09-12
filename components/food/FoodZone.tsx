"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { type DishCategory, categoryToSlug } from "@/data/food-menu";
import { useFoodCart } from "@/lib/food/cart";
import { CartSheet } from "./CartSheet";
import { FoodHeroBanner } from "./FoodHeroBanner";
import { FoodCategoryCircles } from "./FoodCategoryCircles";
import { FoodBestsellersSection } from "./FoodBestsellersSection";
import { FoodTestimonials } from "./FoodTestimonials";
import { FoodFaqSection } from "./FoodFaqSection";
import { ReelsSkeleton } from "@/components/store/ReelsSkeleton";
import { AboutMeSection } from "@/components/store/AboutMeSection";
import { SHOW_REELS } from "@/lib/feature-flags";

// Lazy-load the heavy Reels section — deferred until after initial food zone paint
const FoodSocialProofSection = dynamic(
  () =>
    import("./FoodSocialProofSection").then((m) => ({
      default: m.FoodSocialProofSection,
    })),
  { ssr: false, loading: () => <ReelsSkeleton dark={true} /> }
);

export function FoodZone() {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { totalCount, items } = useFoodCart();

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
    <div className="flex flex-col min-h-screen bg-[#0D0000]">
      <FoodHeroBanner onCategoryClick={handleCategoryClick} />
      <FoodCategoryCircles />
      <FoodBestsellersSection />
      {SHOW_REELS && <FoodSocialProofSection />}
      <FoodTestimonials />
      <FoodFaqSection />
      <AboutMeSection />

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
