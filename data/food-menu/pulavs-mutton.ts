import type { Dish } from "./types";

export const muttonPulavDishes: Dish[] = [
{
    id: "special-mutton-pulav",
    name: "Special Mutton Pulav",
    category: "Pulavs",
    price: 399,
    description:
      "Tender mutton cooked with fragrant basmati rice and warming spices, letting every grain soak up its rich, meaty goodness.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 399,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "250-300 gms of Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 699,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "350-400 gms of Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1299,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "750-800 gms of Chicken",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 0, Regular: 0, Family: 0 },
    },
  },
  {
    id: "mutton-fry-piece-pulav",
    name: "Mutton Fry Piece Pulav",
    category: "Pulavs",
    price: 399,
    description:
      "Bold, crisp-edged mutton fry piled over fragrant basmati rice, deeply spiced, gloriously hearty, and worth every hungry bite.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 399,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "250-300 gms of Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 699,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "350-400 gms of Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1299,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "750-800 gms of Chicken",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 0, Regular: 0, Family: 0 },
    },
  },
  {
    id: "Kaju-mutton-fry-piece-pulav",
    name: "Kaju Mutton Fry Piece Pulav",
    category: "Pulavs",
    price: 429,
    description:
      "Fragrant basmati rice loaded with spiced mutton fry and golden cashews, rich, crunchy, and made for a proper feast.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 399,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "250-300 gms of Chicken",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 699,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "350-400 gms of Chicken",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1299,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "750-800 gms of Chicken",
      },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 0, Regular: 0, Family: 0 },
    },
  },
];

