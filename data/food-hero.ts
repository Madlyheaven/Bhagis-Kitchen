import type { DishCategory } from "@/data/food-menu";

export interface HeroSlide {
  badge: string;
  title: string;
  description: string;
  cta: string;
  emoji: string;
  gradient: string;
  barBg: string;     // hex — announcement bar background synced with slide
  barBullet: string; // hex — bullet separator color in the bar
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
    // Brand red — signature Bhagi's Kitchen slide
    badge: "🔥 Today's Special",
    title: "Free Dry Fruit Laddu on Orders Above Rs.499",
    description:
      "Order your favourite Pulavs, Curries & Starters — hot and fresh, straight to your door.",
    cta: "Order Now",
    emoji: "🛵",
    gradient: "from-[#7C0A14] via-[#B51220] to-[#E23744]",
    barBg: "#5A0810",
    barBullet: "#E23744",
    category: null,
  },
  {
    // Tandoor / charcoal-orange — starters feel
    badge: "🍗 Must Try",
    title: "Starters & Fry Items",
    description:
      "Ghee Roast Chicken Fry, Kaju Prawns Fry, Mutton Fry & more crispy delights. Starting ₹99.",
    cta: "Explore Starters",
    emoji: "🍗",
    gradient: "from-[#5C1F00] via-[#A83C00] to-[#E07020]",
    barBg: "#4A1800",
    barBullet: "#E07020",
    category: "Starters & Fry Items",
  },
  {
    // Saffron / golden — pulavs feel
    badge: "🍚 Fan Favourite",
    title: "Freshly Made Pulavs",
    description:
      "Special Chicken Pulav, Kaju Prawns Pulav, Mutton Pulav — served Mini, Regular & Family.",
    cta: "Explore Pulavs",
    emoji: "🍚",
    gradient: "from-[#4A2E00] via-[#8C6000] to-[#D4A017]",
    barBg: "#3A2200",
    barBullet: "#D4A017",
    category: "Pulavs",
  },
  {
    // Deep masala brown-red — rich curries feel
    badge: "🍛 Chef's Selection",
    title: "Rich Curries & Gravies",
    description:
      "Green Chicken, Guntur Chicken, Gongura Chicken & Mutton Curry — single serving, big flavours.",
    cta: "Explore Curries",
    emoji: "🍛",
    gradient: "from-[#3A1200] via-[#7A2C10] to-[#C04822]",
    barBg: "#2C0E00",
    barBullet: "#C04822",
    category: "Curries & Gravies",
  },
  {
    // Dark premium charcoal — combo/value slide
    badge: "🎁 Best Value",
    title: "Combo Cravings",
    description:
      "Bagara Rice + Chicken Curry from ₹329. Bagara Rice + Mutton Curry from ₹429. Save more, eat more!",
    cta: "See Combos",
    emoji: "🎁",
    gradient: "from-[#1A1A2E] via-[#3D1030] to-[#8B1A40]",
    barBg: "#140A1A",
    barBullet: "#C62858",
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