import { HeroSlider } from "../../components/store/HeroSlider";
import { PerksBar } from "../../components/store/PerksBar";
import { CategoryCircles } from "../../components/store/CategoryCircles";
import { BestsellersSection } from "../../components/store/BestsellersSection";
import { WeightManagementSection } from "../../components/store/WeightManagementSection";
import { FaqSection } from "../../components/store/FaqSection";
import { PillarsSection } from "../../components/store/PillarsSection";

export default function StoreHomePage() {
  return (
    <div className="space-y-0">
      <HeroSlider />
      <PerksBar />
      <CategoryCircles />
      <BestsellersSection />
      <WeightManagementSection />
      <FaqSection />
      <PillarsSection />
    </div>
  );
}
