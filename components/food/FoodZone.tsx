"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { type DishCategory, categoryToSlug } from "@/data/food-menu";
import { CartSheet } from "./CartSheet";
import { FoodHeroBanner } from "./FoodHeroBanner";
import { FoodCategoryCircles } from "./FoodCategoryCircles";
import { FoodBestsellersSection } from "./FoodBestsellersSection";
import { FoodTestimonials } from "./FoodTestimonials";
import { FoodFaqSection } from "./FoodFaqSection";
import { ReelsSkeleton } from "@/components/store/ReelsSkeleton";
import { FoodAboutSection } from "./FoodAboutSection";
import { SHOW_REELS } from "@/lib/feature-flags";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";

// Lazy-load the heavy Reels section — deferred until after initial food zone paint
const FoodSocialProofSection = dynamic(
  () =>
    import("./FoodSocialProofSection").then((m) => ({
      default: m.FoodSocialProofSection,
    })),
  { ssr: false, loading: () => <ReelsSkeleton dark={true} /> }
);

function SectionReveal({
  children,
  name,
}: {
  children: ReactNode;
  name: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      data-food-section={name}
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 56, scale: 0.985, filter: "blur(4px)" }
      }
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.1, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: "top center" }}
    >
      {children}
    </motion.div>
  );
}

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
      <SectionReveal name="rewards">
        <div className="site-container py-6">
          <OfferProgressBar store="food" />
        </div>
      </SectionReveal>
      <SectionReveal name="categories">
        <FoodCategoryCircles />
      </SectionReveal>
      <SectionReveal name="bestsellers">
        <FoodBestsellersSection />
      </SectionReveal>
      {SHOW_REELS && (
        <SectionReveal name="reels">
          <FoodSocialProofSection />
        </SectionReveal>
      )}
      <SectionReveal name="community">
        <FoodTestimonials />
      </SectionReveal>
      <SectionReveal name="faq">
        <FoodFaqSection />
      </SectionReveal>
      <SectionReveal name="founder">
        <FoodAboutSection />
      </SectionReveal>

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
