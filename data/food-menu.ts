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
  /** Original total price if bought separately — used to show savings */
  originalPrice?: number;
}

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
  originalPrice?: number;
  bonelessPricing?: BonelessPricing;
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
    category: "Curries & Gravies",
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

  // ─── Curries & Gravies ──────────────────────────────────────────────────────
  //Chicken Curries--------------------------------------//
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
    name: "Starter Trio Combo 🔥",
    category: "Combos",
    price: 1109,
    originalPrice: 1227,
    description:
      "3 bestselling starters in one box: Kaju Chicken Fry (Regular) + Ghee Roast Prawns Fry (Regular) + Mutton Fry (Regular). Buying separately? That's ₹1227.We have one question - WHY??",
    dietType: "non-veg",
    emoji: "🍽️",
    gradient: "from-[#FF6B35] to-[#C41E2E]",
    isMustTry: true,
  },
  {
    id: "chicken-pulav-feast",
    name: "Chicken Pulav Feast",
    category: "Combos",
    price: 918,
    originalPrice: 1017,
    description:
      "Special Chicken Pulav (Regular) + Chicken Fry Piece Pulav (mini) + Ghee Roast Chicken Fry. The ultimate chicken lover's combo. Save ₹99 vs buying separately!",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#E23744]",
    isChefSpecial: true,
  },
  {
    id: "mutton-pulav-feast",
    name: "Mutton Pulav Feast",
    category: "Combos",
    price: 1519,
    originalPrice: 1637,
    description:
      "Special Mutton Pulav (Regular) + Mutton Fry Piece Pulav (mini) + Ghee Roast Mutton Fry. The ultimate mutton lover's combo. Your Mutton cravings are just gone!",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#E23744]",
    isChefSpecial: true,
  },
  {
    id: "seafood-combo",
    name: "Seafood Lovers Combo",
    category: "Combos",
    price: 879,
    originalPrice: 978,
    description:
      "Special Prawns Pulav (Regular) + Ghee Roast Prawns Fry — the ultimate feast for seafood lovers. Separately priced at ₹978. You save a whopping ₹99!",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#D4A017] to-[#005A7A]",
    isPremium: true,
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
