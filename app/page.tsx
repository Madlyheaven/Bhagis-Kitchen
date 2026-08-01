"use client";

import { useAppMode } from "@/lib/app-mode";
import { FoodZone } from "@/components/food/FoodZone";
import { HeroSlider } from "../components/store/HeroSlider";
import { PerksBar } from "../components/store/PerksBar";
import { CategoryCircles } from "../components/store/CategoryCircles";
import { BestsellersSection } from "../components/store/BestsellersSection";
import { SocialProofSection } from "../components/store/SocialProofSection";
import { Testimonials } from "../components/store/Testimonials";
import { FaqSection } from "../components/store/FaqSection";
import { PillarsSection } from "../components/store/PillarsSection";
import { AnimatePresence, motion } from "framer-motion";

export default function HomePage() {
  const { isRedZone } = useAppMode();

  return (
    <AnimatePresence mode="wait">
      {isRedZone ? (
        <motion.div
          key="red-zone"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
        >
          <FoodZone />
        </motion.div>
      ) : (
        <motion.div
          key="green-zone"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="space-y-0"
        >
          <HeroSlider />
          <PerksBar />
          <CategoryCircles />
          <BestsellersSection />
          <SocialProofSection />
          <Testimonials />
          <FaqSection />
          <PillarsSection />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
