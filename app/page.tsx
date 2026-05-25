import { HeroSlider } from "../components/store/HeroSlider";
import { PerksBar } from "../components/store/PerksBar";
import { CategoryCircles } from "../components/store/CategoryCircles";
import { BestsellersSection } from "../components/store/BestsellersSection";
import { SocialProofSection } from "../components/store/SocialProofSection";
import { Testimonials } from "../components/store/Testimonials";
import { FaqSection } from "../components/store/FaqSection";
import { PillarsSection } from "../components/store/PillarsSection";

export default function HomePage() {
  return (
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
  );
}
