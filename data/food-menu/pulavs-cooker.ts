import type { Dish } from "./types";

export const cookerPulavItems: Dish[] = [
{
    id: "cooker-chicken-pulav",
    name: "Cooker Chicken Pulav",
    category: "Pulavs",
    price: 269,
    description:
      "Chicken and basmati rice pressure-cooked with whole spices, sealing in homestyle warmth, rich aroma, and proper comfort.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#6B3800]",
    isMustTry: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 269,
        servingQty: "650 ml",
        rawMeatQty: "300-350 gms Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 399,
        servingQty: "1100 ml",
        rawMeatQty: "450-500 gms Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 849,
        servingQty: "2500 ml",
        rawMeatQty: "850-900 gms Chicken",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 299, Regular: 439, Family: 979 },
    },
  },
  {
    id: "cooker-mutton-pulav",
    name: "Cooker Mutton Pulav",
    category: "Pulavs",
    price: 349,
    description:
      "Tender mutton and basmati rice pressure-cooked together until every grain is steeped in deep, slow-built flavour.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    isPremium: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 349,
        servingQty: "650 ml",
        rawMeatQty: "200-250 gms Mutton",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 589,
        servingQty: "1100 ml",
        rawMeatQty: "300-350 gms Mutton",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1099,
        servingQty: "2500 ml",
        rawMeatQty: "750-800 gms Mutton",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 419,
      variantBonelessPrices: { Mini: 419, Regular: 659, Family: 1249 },
    },
  },
  {
    id: "cooker-prawn-pulav",
    name: "Cooker Prawn Pulav",
    category: "Pulavs",
    price: 319,
    description:
      "Plump prawns and basmati rice pressure-cooked with coastal Andhra spices for a fragrant, soulful pulav that tastes like home.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E05A00] to-[#5A2000]",
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 319,
        servingQty: "650 ml",
        rawMeatQty: "200-250 gms De-shelled & De-veined Prawns",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 519,
        servingQty: "1100 ml",
        rawMeatQty: "350-400 gms De-shelled & De-veined Prawns",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 989,
        servingQty: "2500 ml",
        rawMeatQty: "750-800 gms De-shelled & De-veined Prawns",
      },
    ],
  },
];

