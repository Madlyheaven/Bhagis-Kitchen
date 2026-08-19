"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { type DishCategory, categoryToSlug } from "@/data/food-menu";
import { useFoodCart } from "@/lib/food/cart";
import { CartSheet } from "./CartSheet";
import { FloatingCartBar } from "./FloatingCartBar";
import { FoodHeroBanner } from "./FoodHeroBanner";
import { FoodCategoryCircles } from "./FoodCategoryCircles";
import { FoodBestsellersSection } from "./FoodBestsellersSection";
import { FoodSocialProofSection } from "./FoodSocialProofSection";
import { FoodTestimonials } from "./FoodTestimonials";
import { FoodFaqSection } from "./FoodFaqSection";

export function FoodZone() {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { totalCount, items } = useFoodCart();

  const handleCategoryClick = (cat: DishCategory) => {
    router.push(`/food/category/${categoryToSlug(cat)}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0D0000]">
      <FoodHeroBanner onCategoryClick={handleCategoryClick} />
      <FoodCategoryCircles />
      <FoodBestsellersSection />
      <FoodSocialProofSection />
      <FoodTestimonials />
      <FoodFaqSection />

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <FloatingCartBar />
    </div>
  );
}
