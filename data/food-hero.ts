import type { DishCategory } from "@/data/food-menu";

export interface HeroSlide {
  badge: string;
  title: string;
  description: string;
  cta: string;
  emoji: string;
  gradient: string;
  category: DishCategory | null;
}

export interface CategoryPill {
  label: string;
  emoji: string;
  color: string;
  bg: string;
  cat: DishCategory;
}

export const heroSlides: HeroSlide[] = [
  {
    badge: "🔥 Today's Special",
    title: "Free Dry Fruit Laddu on Orders Above ₹500",
    description:
      "Order your favourite Pulavs, Curries & Starters — hot and fresh, straight to your door.",
    cta: "Order Now",
    emoji: "🛵",
    gradient: "from-[#C41E2E] via-[#E23744] to-[#FF6B35]",
    category: null,
  },
  {
    badge: "🍗 Must Try",
    title: "Starters & Fry Items",
    description:
      "Ghee Roast Chicken Fry, Kaju Prawns Fry, Mutton Fry & more crispy delights. Starting ₹99.",
    cta: "Explore Starters",
    emoji: "🍗",
    gradient: "from-[#FF6B35] via-[#E07B00] to-[#C41E2E]",
    category: "Starters & Fry Items",
  },
  {
    badge: "🍚 Fan Favourite",
    title: "Freshly Made Pulavs",
    description:
      "Special Chicken Pulav, Kaju Prawns Pulav, Mutton Pulav — served Mini, Regular & Family.",
    cta: "Explore Pulavs",
    emoji: "🍚",
    gradient: "from-[#8B1A1A] via-[#C41E2E] to-[#E07B00]",
    category: "Pulavs",
  },
  {
    badge: "🍛 Chef's Selection",
    title: "Rich Curries & Gravies",
    description:
      "Green Chicken, Guntur Chicken, Gongura Chicken & Mutton Curry — single serving, big flavours.",
    cta: "Explore Curries",
    emoji: "🍛",
    gradient: "from-[#7A0000] via-[#A30000] to-[#E23744]",
    category: "Curries & Gravies",
  },
  {
    badge: "🎁 Best Value",
    title: "Combo Meals",
    description:
      "Bagara Rice + Chicken Curry from ₹329. Bagara Rice + Mutton Curry from ₹429. Save more, eat more!",
    cta: "See Combos",
    emoji: "🎁",
    gradient: "from-[#5C0A0A] via-[#8B1A1A] to-[#C41E2E]",
    category: "Combos",
  },
];

export const categoryPills: CategoryPill[] = [
  {
    label: "Starters & Fry Items",
    emoji: "🍗",
    color: "#FF6B35",
    bg: "#FFF0EB",
    cat: "Starters & Fry Items",
  },
  { label: "Pulavs", emoji: "🍚", color: "#E07B00", bg: "#FFF5E0", cat: "Pulavs" },
  {
    label: "Curries & Gravies",
    emoji: "🍛",
    color: "#E23744",
    bg: "#FFF0F1",
    cat: "Curries & Gravies",
  },
  { label: "Combos", emoji: "🎁", color: "#8B1A1A", bg: "#FFF0F0", cat: "Combos" },
];
