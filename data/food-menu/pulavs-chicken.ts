import type { Dish } from "./types";

export const chickenPulavDishes: Dish[] = [
{
    id: "special-chicken-pulav",
    name: "Special Chicken Pulav – Boneless",
    category: "Pulavs",
    price: 299,
    description:
      "Tender boneless chicken and fragrant basmati rice cook with whole spices and caramelised onions for pure, comforting indulgence.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#8B4500]",
    isPopular: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 299,
        servingQty: "650ml of Pulav Rice + Boneless Chicken Gravy",
        rawMeatQty: "250-300 gms of Boneless-Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 419,
        servingQty: "1100 ml of Pulav Rice + Boneless Chicken Gravy",
        rawMeatQty: "350-400 gms of Boneless-Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 859,
        servingQty: "2500 ml of Pulav Rice + Boneless Chicken Gravy ",
        rawMeatQty: "800-850 gms of Boneless-Chicken",
      },
    ],
  },
  {
    id: "chicken-fry-piece-pulav",
    name: "Chicken Fry Piece Pulav",
    category: "Pulavs",
    price: 299,
    description:
      "Fragrant basmati rice crowned with spicy, crisp-edged chicken fry, an Andhra favourite built for big, satisfying bites.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#FF6B35] to-[#C41E2E]",
    isChefSpecial: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 299,
        servingQty: "650ml of Pulav Rice + Chicken Fry",
        rawMeatQty: "250-300 gms of Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 399,
        servingQty: "1100 ml of Pulav Rice + Chicken Fry",
        rawMeatQty: "350-400 gms of Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 799,
        servingQty: "2500 ml of Pulav Rice + Chicken Fry ",
        rawMeatQty: "800-850 gms of Chicken",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 329,
      variantBonelessPrices: { Mini: 329, Regular: 449, Family: 929 },
    },
  },
  {
    id: "kaju-chicken-pulav",
    name: "Kaju Chicken Pulav",
    category: "Pulavs",
    price: 329,
    description:
      "Juicy chicken, golden cashews, saffron, and aromatic basmati rice come together in a rich pulav with a lovely buttery crunch.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#D4A017] to-[#E07B00]",
    isPremium: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 329,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "250-300 gms of Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 449,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "350-400 gms of Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 999,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "800-850 gms of Chicken",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 369,
      variantBonelessPrices: { Mini: 369, Regular: 479, Family: 1099 },
    },
  },
  {
    id: "chicken-joint-pulav",
    name: "Chicken Joint Pulav",
    category: "Pulavs",
    price: 299,
    description:
      "A full, juicy chicken joint nestled into fragrant, spice-soaked basmati rice, rustic, hearty, and wonderfully satisfying.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#E07B00] to-[#8B4500]",
    sizeNote: "1 Piece / 2 Piece",
    variants: [
      {
        label: "1 Piece",
        serves: "Serves - 1 Piece",
        price: 299,
        servingQty: "1100ml of Pulav Rice",
        rawMeatQty: "1 Chicken Joint",
      },
      {
        label: "2 Piece",
        serves: "Serves - 2 Pieces",
        price: 589,
        servingQty: "2 x 1100 ml of Pulav Rice",
        rawMeatQty: "2 Chicken Joints",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { "1 Piece": 0, "2 Piece": 0 },
    },
  },
];

