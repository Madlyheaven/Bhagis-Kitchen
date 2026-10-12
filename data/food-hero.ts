import type { DishCategory } from "@/data/food-menu";
import {
  FOOD_FREE_CHOCOLATE_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_LOYALTY_COUPON_VALUE,
  FOOD_LOYALTY_MILESTONE_SIZE,
  FOOD_LOYALTY_ORDER_THRESHOLD,
  FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL,
  FOOD_REWARD_DISCOUNT_PERCENT,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
} from "@/lib/food/rewards";

export interface HeroSlide {
  badge: string;
  title: string;
  description: string;
  cta: string;
  emoji: string;
  gradient: string;
  barBg: string;
  barBullet: string;
  kind: "offer" | "category";
  stat: string;
  statLabel: string;
  finePrint: string;
  category?: DishCategory;
  href?: string;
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
    badge: "🏆 Our biggest reward",
    title: `Rs.${FOOD_LOYALTY_COUPON_VALUE} Cashback. Because 7 Deserves A Reward.`,
    description: `Thala for a reason — ${FOOD_LOYALTY_MILESTONE_SIZE} is the GOAT after all. Complete ${FOOD_LOYALTY_MILESTONE_SIZE} delivered orders in one calendar month and unlock a Rs.${FOOD_LOYALTY_COUPON_VALUE} coupon.`,
    cta: "See The Reward Map",
    emoji: "💸",
    gradient: "from-[#4A1008] via-[#A72B14] to-[#E59A16]",
    barBg: "#3C1008",
    barBullet: "#FFD36A",
    kind: "offer",
    stat: `Rs.${FOOD_LOYALTY_COUPON_VALUE}`,
    statLabel: "Cashback coupon",
    finePrint: `${FOOD_LOYALTY_MILESTONE_SIZE} delivered orders · Rs.${FOOD_LOYALTY_ORDER_THRESHOLD}+ each · redeem on Rs.${FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL}+`,
    href: "/food/rewards",
  },
  {
    badge: "🍫 Dessert just invited itself",
    title: "3 Chocolates FREE. Your Pulav Got Cute Friends.",
    description: `Order Rs.${FOOD_FREE_CHOCOLATE_THRESHOLD}+ worth of food and 3 Brown Chocolates join the party — free.`,
    cta: "Order Now",
    emoji: "🍫",
    gradient: "from-[#3A1115] via-[#7A1722] to-[#D43B49]",
    barBg: "#321015",
    barBullet: "#F7A7AF",
    kind: "offer",
    stat: "3 FREE",
    statLabel: "Brown Chocolates",
    finePrint: `Added automatically at Rs.${FOOD_FREE_CHOCOLATE_THRESHOLD}`,
    href: "/food/all",
  },
  {
    badge: "🎟️ A gift for future you",
    title: `Up To Rs.${FOOD_REWARD_MAX_DISCOUNT} OFF On Your Very Next Craving. We Love You.`,
    description: `Spend Rs.${FOOD_REWARD_EARNING_THRESHOLD}+ and secure ${FOOD_REWARD_DISCOUNT_PERCENT}% off — up to Rs.${FOOD_REWARD_MAX_DISCOUNT}. The code unlocks only after this order is delivered.`,
    cta: "How It Unlocks",
    emoji: "🎟️",
    gradient: "from-[#28113F] via-[#661A5C] to-[#B22C69]",
    barBg: "#241034",
    barBullet: "#F29AC1",
    kind: "offer",
    stat: `${FOOD_REWARD_DISCOUNT_PERCENT}% OFF`,
    statLabel: "Your next order",
    finePrint: `Up to Rs.${FOOD_REWARD_MAX_DISCOUNT} · unlocks after delivery · next order min Rs.${FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL}`,
    href: "/food/rewards",
  },
  {
    badge: "🛵 Delivery fee? We ate it",
    title: "FREE Delivery. Your Hunger Gets Doorstep Service.",
    description: `Food orders of Rs.${FOOD_FREE_DELIVERY_THRESHOLD}+ get free delivery within ${FOOD_FREE_DELIVERY_RADIUS_KM} km. No code. No treasure hunt.`,
    cta: "Order Without The Fee",
    emoji: "🛵",
    gradient: "from-[#123B33] via-[#0B6A59] to-[#16A085]",
    barBg: "#10342E",
    barBullet: "#65E0C4",
    kind: "offer",
    stat: "FREE",
    statLabel: "Delivery",
    finePrint: `Rs.${FOOD_FREE_DELIVERY_THRESHOLD}+ · within ${FOOD_FREE_DELIVERY_RADIUS_KM} km`,
    href: "/food/all",
  },
  {
    badge: "🍚 Main-character energy",
    title: "Fresh Pulavs. From Mini Mood To Family Feast.",
    description:
      "From Mini to Family, our Pulavs arrive fragrant, generous, and fully prepared to steal the table.",
    cta: "Meet The Pulavs",
    emoji: "🍚",
    gradient: "from-[#4A2E00] via-[#8C6000] to-[#D4A017]",
    barBg: "#3A2200",
    barBullet: "#F4C95D",
    kind: "category",
    stat: "MINI → FAMILY",
    statLabel: "Pick your appetite",
    finePrint: "Freshly made for lunch and dinner",
    category: "Pulavs",
  },
  {
    badge: "🔥 Crispy decisions only",
    title: "Crispy Starters. Gone Before The Main Course.",
    description:
      "Ghee roast, chicken fry, prawns and more — hot, bold starters made to disappear suspiciously fast.",
    cta: "Find The Crunch",
    emoji: "🍗",
    gradient: "from-[#5C1F00] via-[#A83C00] to-[#E07020]",
    barBg: "#4A1800",
    barBullet: "#F6A35B",
    kind: "category",
    stat: "CRUNCH",
    statLabel: "Served hot",
    finePrint: "Starters and fry items",
    category: "Starters & Fry Items",
  },
  {
    badge: "🍛 Gravy with opinions",
    title: "Homestyle Curries. The Kind Your Roti Chases.",
    description:
      "Gongura, green chicken, mutton and homestyle favourites with enough flavour to start a family debate.",
    cta: "Scoop The Gravies",
    emoji: "🍛",
    gradient: "from-[#3A1200] via-[#7A2C10] to-[#C04822]",
    barBg: "#2C0E00",
    barBullet: "#E9865F",
    kind: "category",
    stat: "RICH",
    statLabel: "Homestyle gravies",
    finePrint: "Made fresh for your order",
    category: "Curries & Gravies",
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
