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
    title: "Free Dry Fruit Laddu on Orders Above Rs.499",
    description:
      "Order your favourite Pulavs, Curries & Starters — hot and fresh, straight to your door.",
    cta: "Order Now",
    emoji: "🛵",
    gradient: "from-[#9D1723] via-[#E23744] to-[#FF9800]",
    category: null,
  },
  {
    badge: "🍗 Must Try",
    title: "Starters & Fry Items",
    description:
      "Ghee Roast Chicken Fry, Kaju Prawns Fry, Mutton Fry & more crispy delights. Starting ₹99.",
    cta: "Explore Starters",
    emoji: "🍗",
    gradient: "from-[#B71C2A] via-[#E23744] to-[#FFB300]",
    category: "Starters & Fry Items",
  },
  {
    badge: "🍚 Fan Favourite",
    title: "Freshly Made Pulavs",
    description:
      "Special Chicken Pulav, Kaju Prawns Pulav, Mutton Pulav — served Mini, Regular & Family.",
    cta: "Explore Pulavs",
    emoji: "🍚",
    gradient: "from-[#C62835] via-[#FF6F3C] to-[#FFB300]",
    category: "Pulavs",
  },
  {
    badge: "🍛 Chef's Selection",
    title: "Rich Curries & Gravies",
    description:
      "Green Chicken, Guntur Chicken, Gongura Chicken & Mutton Curry — single serving, big flavours.",
    cta: "Explore Curries",
    emoji: "🍛",
    gradient: "from-[#7F1420] via-[#D32F2F] to-[#FF9800]",
    category: "Curries & Gravies",
  },
  {
    badge: "🎁 Best Value",
    title: "Combo Cravings",
    description:
      "Bagara Rice + Chicken Curry from ₹329. Bagara Rice + Mutton Curry from ₹429. Save more, eat more!",
    cta: "See Combos",
    emoji: "🎁",
    gradient: "from-[#1C1C1C] via-[#9D1723] to-[#E23744]",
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
  {
    label: "Pulavs",
    emoji: "🍚",
    color: "#E07B00",
    bg: "#FFF5E0",
    cat: "Pulavs",
  },
  {
    label: "Curries & Gravies",
    emoji: "🍛",
    color: "#E23744",
    bg: "#FFF0F1",
    cat: "Curries & Gravies",
  },
  {
    label: "Combos",
    emoji: "🎁",
    color: "#8B1A1A",
    bg: "#FFF0F0",
    cat: "Combos",
  },
];
