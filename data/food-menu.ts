export type DishCategory =
  | "Starters & Fry Items"
  | "Pulavs"
  | "Curries & Gravies"
  | "Combos";

export type DietType = "veg" | "non-veg";

export interface PulayVariant {
  label: string;
  serves: string;
  price: number;
  servingQty?: string;
  rawMeatQty?: string;
}

export interface ComboVariant {
  label: string;
  serves: string;
  price: number;
  servingQty?: string;
  rawMeatQty?: string;
  /** Reference total used for internal combo-pricing validation. */
  originalPrice?: number;
}

export interface ComboItem {
  name: string;
  detail: string;
  referencePrice: number;
}

export const MAX_COMBO_DISCOUNT = 79;

export interface BonelessPricing {
  boneLabel?: string;
  bonelessLabel?: string;
  bonelessPrice: number;
  /** Per-kg reference price for boneless — shown alongside dish.pricePerKg (bone rate) */
  bonelessPricePerKg?: number;
  variantBonelessPrices?: Record<string, number>;
}

export interface Dish {
  id: string;
  name: string;
  category: DishCategory;
  /** Base / single-serve price (used for cart totals) */
  price: number;
  description: string;
  dietType: DietType;
  emoji: string;
  gradient: string;
  isPopular?: boolean;
  isMustTry?: boolean;
  isChefSpecial?: boolean;
  isPremium?: boolean;
  variants?: PulayVariant[] | ComboVariant[];
  sizeNote?: string;
  servingQty?: string;
  rawMeatQty?: string;
  pricePerKg?: number;
  /** When true, this dish can only be purchased in one-kilogram increments. */
  kgOnly?: boolean;
  originalPrice?: number;
  comboItems?: ComboItem[];
  comboServes?: string;
  bonelessPricing?: BonelessPricing;
}

export function getComboReferencePrice(dish: Dish): number | null {
  if (dish.comboItems?.length) {
    return dish.comboItems.reduce(
      (total, item) => total + item.referencePrice,
      0,
    );
  }
  return dish.originalPrice ?? null;
}

export function getDishSavings(dish: Dish, sellingPrice = dish.price): number {
  const referencePrice = getComboReferencePrice(dish);
  return referencePrice && referencePrice > sellingPrice
    ? referencePrice - sellingPrice
    : 0;
}

export const foodMenu: Dish[] = [
  // ─── Starters & Fry Items ────────────────────────────────────────────────
  {
    id: "ghee-roast-chicken-fry",
    name: "Ghee Roast Chicken Fry",
    category: "Starters & Fry Items",
    price: 299,
    servingQty: "300-350 gms",
    rawMeatQty: "300-350 gms",
    pricePerKg: 949,
    description:
      "Tender chicken pieces slow-roasted in rich ghee with aromatic spices and curry leaves. A chef's signature creation.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#FF6B35] to-[#E23744]",
    isChefSpecial: true,
    bonelessPricing: { bonelessPrice: 369, bonelessPricePerKg: 1199 },
  },
  {
    id: "karivepaku-chicken-fry",
    name: "Karivepaku Chicken Fry",
    category: "Starters & Fry Items",
    price: 299,
    servingQty: "300-350 gms",
    rawMeatQty: "350 gms",
    pricePerKg: 899,
    description:
      "Crispy fried chicken tossed with fresh curry leaves, green chillies, and Andhra spices. A must-try classic.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#2D7A3A] to-[#1B4D25]",
    isMustTry: true,
    bonelessPricing: { bonelessPrice: 359, bonelessPricePerKg: 1049 },
  },
  {
    id: "kaju-chicken-fry",
    name: "Kaju Chicken Fry",
    category: "Starters & Fry Items",
    price: 329,
    servingQty: "300-350 gms",
    rawMeatQty: "350 gms",
    pricePerKg: 1069,
    description:
      "Premium chicken fried with whole cashews (kaju), butter, and signature spices. Rich, crunchy, and indulgent.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#D4A017] to-[#7A5800]",
    isPremium: true,
    bonelessPricing: { bonelessPrice: 399, bonelessPricePerKg: 1299 },
  },
  {
    id: "chicken-joint-fry",
    name: "Chicken Joint Fry",
    category: "Starters & Fry Items",
    price: 199,
    servingQty: "300 gms",
    rawMeatQty: "300 gms",
    description:
      "Premium chicken fried with whole cashews (kaju), butter, and signature spices. Rich, crunchy, and indulgent.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#D4A017] to-[#7A5800]",
    isPopular: true,
  },
  {
    id: "prawns-fry",
    name: "Prawns Fry",
    category: "Starters & Fry Items",
    price: 369,
    servingQty: "200-250 gms",
    rawMeatQty: "250 gms Of De-shelled & De-veined Prawns",
    pricePerKg: 1299,
    description:
      "Juicy prawns marinated in Andhra-style red chilli paste and pan-fried to golden perfection. Simply irresistible.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E05A00] to-[#7A2D00]",
  },
  {
    id: "ghee-roast-prawns-fry",
    name: "Ghee Roast Prawns Fry",
    category: "Starters & Fry Items",
    price: 399,
    servingQty: "200-220 gms",
    rawMeatQty: "250 gms Of De-shelled & De-veined Prawns",
    pricePerKg: 1399,
    description:
      "Plump prawns slow-roasted in ghee with aromatic whole spices and fresh herbs. A chef's special coastal delicacy.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E23744] to-[#8B0000]",
    isChefSpecial: true,
  },
  {
    id: "kaju-prawns-fry",
    name: "Kaju Prawns Fry",
    category: "Starters & Fry Items",
    price: 439,
    servingQty: "200-250 gms",
    rawMeatQty: "250 gms Of De-shelled & De-veined Prawns",
    pricePerKg: 1499,
    description:
      "Premium prawns fried with crunchy cashews in a rich buttery spice blend. The ultimate coastal indulgence.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#D4A017] to-[#8B1A1A]",
    isPremium: true,
  },
  {
    id: "mutton-fry",
    name: "Mutton Fry",
    category: "Starters & Fry Items",
    price: 499,
    servingQty: "300-350 gms",
    rawMeatQty: "250 gms",
    pricePerKg: 1949,
    description:
      "Succulent mutton pieces tossed in Andhra-style dry spices with curry leaves and fresh coriander.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#8B1A1A] to-[#5C0A0A]",
    bonelessPricing: { bonelessPrice: 579, bonelessPricePerKg: 2299 },
  },
  {
    id: "ghee-roast-mutton-fry",
    name: "Ghee Roast Mutton Fry",
    category: "Starters & Fry Items",
    price: 539,
    servingQty: "300-350 gms",
    rawMeatQty: "250 gms",
    pricePerKg: 2299,
    description:
      "Succulent mutton pieces tossed in Andhra-style dry spices with curry leaves and fresh coriander.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#8B1A1A] to-[#5C0A0A]",
    bonelessPricing: { bonelessPrice: 579, bonelessPricePerKg: 2299 },
  },
  {
    id: "kaju-mutton-fry",
    name: "Kaju Mutton Fry",
    category: "Starters & Fry Items",
    price: 529,
    servingQty: "300-350 gms",
    rawMeatQty: "250 gms",
    pricePerKg: 2349,
    description:
      "Succulent mutton pieces tossed in Andhra-style dry spices with curry leaves and fresh coriander.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#8B1A1A] to-[#5C0A0A]",
    bonelessPricing: { bonelessPrice: 579, bonelessPricePerKg: 2299 },
  },
  {
    id: "fluffy-omelette",
    name: "Fluffy Omelette",
    category: "Starters & Fry Items",
    price: 99,
    servingQty: "100-150 gms",
    rawMeatQty: "4 Eggs",
    pricePerKg: 0,
    description:
      "Light and airy egg omelette with onions, green chillies, and fresh coriander. A simple and satisfying starter.",
    dietType: "non-veg",
    emoji: "🍳",
    gradient: "from-[#D4A017] to-[#7A5800]",
  },
  {
    id: "egg-bhurji",
    name: "Egg Bhurji",
    category: "Starters & Fry Items",
    price: 129,
    servingQty: "150-200 gms",
    rawMeatQty: "4 Eggs",
    pricePerKg: 0,
    description:
      "Street-style scrambled eggs with onions, green chillies, tomatoes, and fresh coriander. Quick and comforting.",
    dietType: "non-veg",
    emoji: "🥚",
    gradient: "from-[#C8A200] to-[#6B5600]",
  },

  // ─── Pulavs ──────────────────────────────────────────────────────────────
  // Chicken Pulavs----------------------//
  {
    id: "special-chicken-pulav",
    name: "Special Chicken Pulav – Boneless",
    category: "Pulavs",
    price: 299,
    description:
      "Fragrant basmati rice cooked with tender boneless chicken, whole spices, and caramelised onions.",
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
      "Classic Andhra-style pulav with crispy fried chicken pieces nestled in aromatic basmati rice.",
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
      "Premium chicken pulav with whole cashews, saffron, and aromatic basmati rice. Rich and indulgent.",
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
      "Classic pulav with full chicken joints slow-cooked in aromatic basmati rice and Andhra spices.",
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
  //Mutton Pulavs-------------------//
  {
    id: "special-mutton-pulav",
    name: "Special Mutton Pulav",
    category: "Pulavs",
    price: 399,
    description:
      "Crispy fried mutton pieces served atop fragrant basmati rice. Bold flavours in every bite.",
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
      "Crispy fried mutton pieces served atop fragrant basmati rice. Bold flavours in every bite.",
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
      "Crispy fried mutton pieces served atop fragrant basmati rice. Bold flavours in every bite.",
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
  //Prawns Pulavs----------------------------//
  {
    id: "kaju-prawns-pulav",
    name: "Kaju Prawns Pulav",
    category: "Pulavs",
    price: 359,
    description:
      "Premium pulav with plump prawns and crunchy cashews slow-cooked in a rich spice blend with basmati rice.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#D4A017] to-[#8B1A1A]",
    isPremium: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 359,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "150 gms of De-shelled & De-veined Prawns",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 599,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "250 gms of De-shelled & De-veined Prawns ",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1299,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "500 gms of De-shelled & De-veined Prawns",
      },
    ],
  },
  {
    id: "fry-piece-prawns-pulav",
    name: "Prawns Fry Piece Pulav",
    category: "Pulavs",
    price: 319,
    description:
      "Plump prawns tossed with basmati rice in a coastal-style spice base with curry leaves.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E05A00] to-[#7A2D00]",
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 319,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "150 gms Of De-shelled & De-veined Prawns",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 529,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "250 gms Of De-shelled & De-veined Prawns",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1049,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "500 gms of De-shelled & De-veined Prawns",
      },
    ],
  },
  {
    id: "special-prawn-pulav",
    name: "Special Prawn Pulav",
    category: "Pulavs",
    price: 329,
    description:
      "Our signature prawn pulav made with a secret spice blend. The one everyone can't stop talking about!",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E23744] to-[#7A0000]",
    isMustTry: true,
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 329,
        servingQty: "650ml of Pulav Rice",
        rawMeatQty: "150 gms Of De-shelled & De-veined Prawns",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 579,
        servingQty: "1100 ml of Pulav Rice",
        rawMeatQty: "250 gms Of De-shelled & De-veined Prawns",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 1119,
        servingQty: "2500 ml of Pulav Rice",
        rawMeatQty: "500 gms Of De-shelled & De-veined Prawns",
      },
    ],
  },
  {
    id: "bagara-rice",
    name: "Bagara/Pulav Rice",
    category: "Pulavs",
    price: 119,
    description:
      "Fragrant Hyderabadi-style bagara rice tempered with whole spices, fried onions, and fresh herbs.",
    dietType: "veg",
    emoji: "🌾",
    gradient: "from-[#C8A200] to-[#6B5600]",
    variants: [
      {
        label: "Mini",
        serves: "Serves - 1",
        price: 1,
        servingQty: "650ml of Pulav Rice",
      },
      {
        label: "Regular",
        serves: "Serves - 2",
        price: 199,
        servingQty: "1100 ml of Pulav Rice",
      },
      {
        label: "Family",
        serves: "Serves - 3-4",
        price: 389,
        servingQty: "2500 ml of Pulav Rice",
      },
    ],
  },
  {
    id: "curd-rice",
    name: "Curd Rice",
    category: "Pulavs",
    price: 129,
    servingQty: "450-500 ml",
    rawMeatQty: "0 gms",
    pricePerKg: 249,
    description:
      "Creamy curd mixed with soft rice, tempered with mustard seeds, curry leaves, and fresh pomegranate.",
    dietType: "veg",
    emoji: "🍚",
    gradient: "from-[#D4E8DA] to-[#7A9580]",
  },
  {
    id: "pongali",
    name: "Pongali",
    category: "Pulavs",
    price: 0,
    pricePerKg: 0,
    kgOnly: true,
    description:
      "A rich, festive Pongali made with pure buffalo milk, rice, ghee, bellam (jaggery), kishmish, cashews, and badam flakes.",
    dietType: "veg",
    emoji: "🥣",
    gradient: "from-[#F8D77A] to-[#C58A16]",
  },
  {
    id: "semya-payasam",
    name: "Semya Payasam",
    category: "Pulavs",
    price: 0,
    pricePerKg: 0,
    kgOnly: true,
    description:
      "Creamy Semya Payasam prepared with pure buffalo milk, vermicelli, ghee, bellam (jaggery), kishmish, cashews, and badam flakes.",
    dietType: "veg",
    emoji: "🥛",
    gradient: "from-[#FFF1BF] to-[#D8A83D]",
  },
  {
    id: "pulihora",
    name: "Pulihora",
    category: "Pulavs",
    price: 0,
    pricePerKg: 0,
    kgOnly: true,
    description:
      "Traditional tangy Pulihora finished with crunchy cashews and groundnuts.",
    dietType: "veg",
    emoji: "🍋",
    gradient: "from-[#F6D84A] to-[#A88D16]",
  },

  // ─── Curries & Gravies ──────────────────────────────────────────────────────
  //Chicken Curries--------------------------------------//
  {
    id: "sambar",
    name: "Sambar",
    category: "Curries & Gravies",
    price: 0,
    pricePerKg: 0,
    kgOnly: true,
    description:
      "Homestyle vegetarian sambar, slow-cooked as a comforting accompaniment to rice and Pulihora.",
    dietType: "veg",
    emoji: "🍲",
    gradient: "from-[#EFA342] to-[#A64219]",
  },
  {
    id: "chicken-curry",
    name: "Chicken Curry",
    category: "Curries & Gravies",
    price: 259,
    servingQty: "400-450 ml",
    rawMeatQty: "300-350 gms",
    pricePerKg: 659,
    description:
      "Home-style Andhra chicken curry with a rich, spicy gravy made from freshly ground masala and sun-ripened tomatoes.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#E23744] to-[#8B0000]",
    isPopular: true,
    bonelessPricing: { bonelessPrice: 299, bonelessPricePerKg: 789 },
  },
  {
    id: "kaju-chicken-curry",
    name: "Kaju Chicken Curry",
    category: "Curries & Gravies",
    price: 349,
    servingQty: "400-450 ml",
    rawMeatQty: "300-350 gms",
    pricePerKg: 899,
    description:
      "Home-style Andhra chicken curry with a rich, spicy gravy made from freshly ground masala and sun-ripened tomatoes.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#E23744] to-[#8B0000]",
    isPopular: true,
    isChefSpecial: true,
    bonelessPricing: { bonelessPrice: 399, bonelessPricePerKg: 999 },
  },
  {
    id: "gongura-chicken-curry",
    name: "Gongura Chicken Curry",
    category: "Curries & Gravies",
    price: 299,
    servingQty: "400-450 ml",
    rawMeatQty: "300-350 gms",
    pricePerKg: 819,
    description:
      "Tangy gongura (sorrel) leaves cooked with tender chicken in a robust Andhra-style masala.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#5D8A3C] to-[#2D5020]",
    bonelessPricing: { bonelessPrice: 349, bonelessPricePerKg: 899 },
  },
  {
    id: "green-chicken",
    name: "Green Chicken",
    category: "Curries & Gravies",
    price: 279,
    servingQty: "400-450 ml",
    rawMeatQty: "300-350 gms",
    pricePerKg: 719,
    description:
      "Succulent chicken cooked in a vibrant green herb gravy with mint, coriander, and green chillies.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#2D7A3A] to-[#1B4D25]",
    bonelessPricing: { bonelessPrice: 319, bonelessPricePerKg: 829 },
  },
  //Mutton Curries---------------------------//
  {
    id: "mutton-curry",
    name: "Mutton Curry",
    category: "Curries & Gravies",
    price: 449,
    servingQty: "350-400 ml",
    rawMeatQty: "350 gms",
    pricePerKg: 1799,
    description:
      "Fall-off-the-bone mutton slow-cooked in a deep, spiced Andhra-style gravy. Perfect with rice or pulav.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    isChefSpecial: true,
    bonelessPricing: { bonelessPrice: 529, bonelessPricePerKg: 2199 },
  },
  {
    id: "gongura-mutton-curry",
    name: "Gongura Mutton Curry",
    category: "Curries & Gravies",
    price: 479,
    servingQty: "350-400 ml",
    rawMeatQty: "350 gms",
    pricePerKg: 1879,
    description:
      "Fall-off-the-bone mutton slow-cooked in a deep, spiced Andhra-style gravy. Perfect with rice or pulav.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    isChefSpecial: true,
    bonelessPricing: { bonelessPrice: 549, bonelessPricePerKg: 2299 },
  },
  {
    id: "nizami-mutton-curry",
    name: "Nizami Mutton Curry",
    category: "Curries & Gravies",
    price: 499,
    servingQty: "350-400 ml",
    rawMeatQty: "350 gms",
    pricePerKg: 1999,
    description:
      "Fall-off-the-bone mutton slow-cooked in a deep, spiced Andhra-style gravy. Perfect with rice or pulav.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    isChefSpecial: true,
    isPopular: true,
    isPremium: true,
    bonelessPricing: { bonelessPrice: 549, bonelessPricePerKg: 2299 },
  },
  // Egg Curries--------------------------//
  {
    id: "egg-curry",
    name: "Egg Curry",
    category: "Curries & Gravies",
    price: 149,
    servingQty: "450-500 ml",
    rawMeatQty: "4 eggs",
    description:
      "Boiled eggs (4 pcs) simmered in a robust Andhra-style onion-tomato masala. Hearty and packed with warmth.",
    dietType: "non-veg",
    emoji: "🥚",
    gradient: "from-[#C04000] to-[#5A1500]",
  },
  {
    id: "onion-egg-curry",
    name: "Onion Egg Curry",
    category: "Curries & Gravies",
    price: 179,
    servingQty: "450-500 ml",
    rawMeatQty: "4 eggs",
    description:
      "Boiled eggs (4 pcs) simmered in a robust Andhra-style onion-tomato masala. Hearty and packed with warmth.",
    dietType: "non-veg",
    emoji: "🥚",
    gradient: "from-[#C04000] to-[#5A1500]",
  },

  // ─── Cooker Pulavs ───────────────────────────────────────────────────────────
  {
    id: "cooker-chicken-pulav",
    name: "Cooker Chicken Pulav",
    category: "Pulavs",
    price: 269,
    description:
      "Rustic home-style pressure-cooked chicken pulav. Rich, hearty, and packed with the aroma of whole spices — just like Amma makes it.",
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
      "Fall-off-the-bone mutton slow-cooked in a pressure cooker with aromatic basmati rice. Bold, deep flavours that warm the soul.",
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
      "Plump prawns pressure-cooked with basmati rice in a coastal Andhra spice base. Simple, soulful, and absolutely delicious.",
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

  // ─── Combos ────────────────────────────────────────────────────────────────
  {
    id: "starter-trio-combo",
    name: "The Fry-Day Night Trio",
    category: "Combos",
    price: 1148,
    originalPrice: 1227,
    description:
      "Three headline starters, one very quiet table. You are ordering more, so we keep the combo price kinder—our way of looking after a table that came hungry.",
    dietType: "non-veg",
    emoji: "🍽️",
    gradient: "from-[#FF6B35] to-[#C41E2E]",
    isMustTry: true,
    comboServes: "3–4 hungry people",
    comboItems: [
      {
        name: "Kaju Chicken Fry",
        detail: "Regular portion",
        referencePrice: 329,
      },
      {
        name: "Ghee Roast Prawns Fry",
        detail: "Regular portion",
        referencePrice: 399,
      },
      { name: "Mutton Fry", detail: "Regular portion", referencePrice: 499 },
    ],
  },
  {
    id: "chicken-pulav-feast",
    name: "The Chicken Plot Twist",
    category: "Combos",
    price: 938,
    originalPrice: 1017,
    description:
      "You planned one chicken dish. The plot brought three. When you order more together, we keep the combo price gentler without cutting the portions.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#E23744]",
    isChefSpecial: true,
    comboServes: "2–3 chicken loyalists",
    comboItems: [
      { name: "Special Chicken Pulav", detail: "Regular", referencePrice: 419 },
      { name: "Chicken Fry Piece Pulav", detail: "Mini", referencePrice: 299 },
      {
        name: "Ghee Roast Chicken Fry",
        detail: "Regular portion",
        referencePrice: 299,
      },
    ],
  },
  {
    id: "mutton-pulav-feast",
    name: "Mutton Says Relax",
    category: "Combos",
    price: 1558,
    originalPrice: 1637,
    description:
      "Serious mutton, zero serious decision-making. When the table orders more, we bring the combo price down with the same care we put into dinner.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#E23744]",
    isChefSpecial: true,
    comboServes: "3–4 dedicated foodies",
    comboItems: [
      { name: "Special Mutton Pulav", detail: "Regular", referencePrice: 699 },
      { name: "Mutton Fry Piece Pulav", detail: "Mini", referencePrice: 399 },
      {
        name: "Ghee Roast Mutton Fry",
        detail: "Regular portion",
        referencePrice: 539,
      },
    ],
  },
  {
    id: "seafood-combo",
    name: "Prawns Before Problems",
    category: "Combos",
    price: 899,
    originalPrice: 978,
    description:
      "When life gets complicated, prawns should not. Two favourites come together at a kinder combo price because a bigger order deserves thoughtful pricing.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#D4A017] to-[#005A7A]",
    isPremium: true,
    comboServes: "2 seafood believers",
    comboItems: [
      { name: "Special Prawn Pulav", detail: "Regular", referencePrice: 579 },
      {
        name: "Ghee Roast Prawns Fry",
        detail: "Regular portion",
        referencePrice: 399,
      },
    ],
  },
  {
    id: "rice-rice-baby-combo",
    name: "Rice Rice Baby",
    category: "Combos",
    price: 499,
    originalPrice: 557,
    description:
      "When hunger says feed me, this proper comfort meal answers. More food on the table means a gentler combo price—our little way of taking care of dinner.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#F2B134] to-[#A63A21]",
    isPopular: true,
    comboServes: "2 comfort-food fans",
    comboItems: [
      { name: "Bagara/Pulav Rice", detail: "Regular", referencePrice: 199 },
      { name: "Chicken Curry", detail: "Regular portion", referencePrice: 259 },
      { name: "Fluffy Omelette", detail: "1 portion", referencePrice: 99 },
    ],
  },
  {
    id: "cluck-rice-roll-combo",
    name: "Cluck, Rice & Roll",
    category: "Combos",
    price: 529,
    originalPrice: 597,
    description:
      "Chicken, rice and egg walk into a box. Nobody leaves hungry. You are ordering more in one go, so we keep the combo price lower and every portion satisfying.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#FF8A35] to-[#B71C1C]",
    isMustTry: true,
    comboServes: "1 very hungry person or 2 polite sharers",
    comboItems: [
      { name: "Cooker Chicken Pulav", detail: "Mini", referencePrice: 269 },
      {
        name: "Chicken Joint Fry",
        detail: "Regular portion",
        referencePrice: 199,
      },
      { name: "Egg Bhurji", detail: "1 portion", referencePrice: 129 },
    ],
  },
  {
    id: "mutton-maniac-combo",
    name: "Mutton Maniac",
    category: "Combos",
    price: 959,
    originalPrice: 1038,
    description:
      "For days when something light was clearly a lie. A bigger order gets a kinder combo price because caring for the craving also means caring about what you pay.",
    dietType: "non-veg",
    emoji: "🐐",
    gradient: "from-[#8B4513] to-[#4A1018]",
    isChefSpecial: true,
    comboServes: "2 committed mutton lovers",
    comboItems: [
      { name: "Cooker Mutton Pulav", detail: "Regular", referencePrice: 589 },
      { name: "Mutton Curry", detail: "Regular portion", referencePrice: 449 },
    ],
  },
  {
    id: "prawn-this-way-combo",
    name: "Prawn This Way",
    category: "Combos",
    price: 879,
    originalPrice: 948,
    description:
      "Two prawn favourites, zero menu overthinking. Order more together and we keep the combo price lighter—with the same generous food and fewer calculations.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E1A928] to-[#006064]",
    isPremium: true,
    comboServes: "2 seafood adventurers",
    comboItems: [
      { name: "Special Prawn Pulav", detail: "Regular", referencePrice: 579 },
      { name: "Prawns Fry", detail: "Regular portion", referencePrice: 369 },
    ],
  },
  {
    id: "eggxit-plan-combo",
    name: "The Eggxit Plan",
    category: "Combos",
    price: 419,
    originalPrice: 477,
    description:
      "Your emergency exit from boring meals: rice, onion egg curry and a fluffy omelette. More comfort in one order comes with a gentler combo price because we care.",
    dietType: "non-veg",
    emoji: "🥚",
    gradient: "from-[#F5C542] to-[#D96C06]",
    isPopular: true,
    comboServes: "2 egg-cited eaters",
    comboItems: [
      { name: "Bagara/Pulav Rice", detail: "Regular", referencePrice: 199 },
      {
        name: "Onion Egg Curry",
        detail: "Regular portion",
        referencePrice: 179,
      },
      { name: "Fluffy Omelette", detail: "1 portion", referencePrice: 99 },
    ],
  },
];

export const foodCategories: DishCategory[] = [
  "Starters & Fry Items",
  "Pulavs",
  "Curries & Gravies",
  "Combos",
];

export const categoryEmoji: Record<DishCategory, string> = {
  "Starters & Fry Items": "🍗",
  Pulavs: "🍚",
  "Curries & Gravies": "🍛",
  Combos: "🎁",
};

export function categoryToSlug(cat: string): string {
  if (cat === "Starters & Fry Items" || cat === "Starters &amp; Fry Items")
    return "starters-fry-items";
  if (cat === "Pulavs") return "pulavs";
  if (cat === "Curries & Gravies" || cat === "Curries &amp; Gravies")
    return "curries-gravies";
  if (cat === "Combo Cravings" || cat === "Combos") return "combos";

  // Fallback
  return cat
    .toLowerCase()
    .replace(/\s*&\s*/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}
