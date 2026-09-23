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
  /** Optional per-variant serving qty — overrides dish.servingQty when set */
  servingQty?: string;
  /** Optional per-variant raw meat/ingredient qty — overrides dish.rawMeatQty when set */
  rawMeatQty?: string;
}

export interface ComboVariant {
  label: string;
  serves: string;
  price: number;
  /** Optional per-variant serving qty — overrides dish.servingQty when set */
  servingQty?: string;
  /** Optional per-variant raw meat/ingredient qty — overrides dish.rawMeatQty when set */
  rawMeatQty?: string;
}

export interface BonelessPricing {
  /** Label for the bone option. Defaults to "With Bone" */
  boneLabel?: string;
  /** Label for the boneless option. Defaults to "Boneless" */
  bonelessLabel?: string;
  /**
   * Boneless price for single-serve / no-variant items.
   * Set to 0 if not yet decided — UI will show "Price TBD".
   */
  bonelessPrice: number;
  /**
   * Per-variant boneless prices keyed by variant label.
   * e.g. { Mini: 319, Regular: 499, Family: 999 }
   * Set a variant's value to 0 if price is not yet decided.
   */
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
  /** Optional size variants – when present, the ADD button opens a size picker */
  variants?: PulayVariant[] | ComboVariant[];
  /** Special note e.g. "1 Piece / 2 Piece" */
  sizeNote?: string;
  /** Total serving quantity the customer receives e.g. "500 ml", "400 gms" */
  servingQty?: string;
  /** Raw meat / main ingredient quantity used e.g. "350 gms chicken" */
  rawMeatQty?: string;
  /** Price per KG for reference e.g. 649 */
  pricePerKg?: number;
  /**
   * When present, the food detail page shows a Bone / Boneless toggle.
   * Only applicable to chicken and mutton items.
   */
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
    bonelessPricing: { bonelessPrice: 379 },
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
    bonelessPricing: { bonelessPrice: 359 },
  },
  {
    id: "kaju-chicken-fry",
    name: "Kaju Chicken Fry",
    category: "Starters & Fry Items",
    price: 329,
    servingQty: "300-350 gms",
    rawMeatQty: "350 gms",
    pricePerKg: 1049,
    description:
      "Premium chicken fried with whole cashews (kaju), butter, and signature spices. Rich, crunchy, and indulgent.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#D4A017] to-[#7A5800]",
    isPremium: true,
    bonelessPricing: { bonelessPrice: 399 },
  },
  {
    id: "prawns-fry",
    name: "Prawns Fry",
    category: "Starters & Fry Items",
    price: 369,
    servingQty: "200-250 gms",
    rawMeatQty: "250 gms",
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
    servingQty: "200-250 gms",
    rawMeatQty: "250 gms",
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
    rawMeatQty: "250 gms",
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
    servingQty: "250-300 gms",
    rawMeatQty: "250 gms",
    pricePerKg: 1899,
    description:
      "Succulent mutton pieces tossed in Andhra-style dry spices with curry leaves and fresh coriander.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#8B1A1A] to-[#5C0A0A]",
    bonelessPricing: { bonelessPrice: 579 },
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
  {
    id: "special-chicken-pulav",
    name: "Special Chicken Pulav – Boneless",
    category: "Pulavs",
    price: 269,
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Fragrant basmati rice cooked with tender boneless chicken, whole spices, and caramelised onions.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#E07B00] to-[#8B4500]",
    isPopular: true,
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 269, servingQty: "350-400 gms" },
      { label: "Regular", serves: "Serves - 2", price: 399, servingQty: "650-700 gms" },
      { label: "Family", serves: "Serves - 4-5", price: 799, servingQty: "1.2-1.4 kg" },
    ],
  },
  {
    id: "chicken-fry-piece-pulav",
    name: "Chicken Fry Piece Pulav",
    category: "Pulavs",
    price: 289,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Classic Andhra-style pulav with crispy fried chicken pieces nestled in aromatic basmati rice.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#FF6B35] to-[#C41E2E]",
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 289 },
      { label: "Regular", serves: "Serves - 2", price: 399 },
      { label: "Family", serves: "Serves - 4-5", price: 799 },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 0, Regular: 0, Family: 0 },
    },
  },
  {
    id: "kaju-prawns-pulav",
    name: "Kaju Prawns Pulav",
    category: "Pulavs",
    price: 359,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Premium pulav with plump prawns and crunchy cashews slow-cooked in a rich spice blend with basmati rice.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#D4A017] to-[#8B1A1A]",
    isPremium: true,
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 359 },
      { label: "Regular", serves: "Serves - 2", price: 599 },
      { label: "Family", serves: "Serves - 4-5", price: 1299 },
    ],
  },
  {
    id: "prawns-pulav",
    name: "Prawns Pulav",
    category: "Pulavs",
    price: 319,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Plump prawns tossed with basmati rice in a coastal-style spice base with curry leaves.",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E05A00] to-[#7A2D00]",
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 319 },
      { label: "Regular", serves: "Serves - 2", price: 529 },
      { label: "Family", serves: "Serves - 4-5", price: 1049 },
    ],
  },
  {
    id: "special-prawn-pulav",
    name: "Special Prawn Pulav",
    category: "Pulavs",
    price: 329,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Our signature prawn pulav made with a secret spice blend. The one everyone can't stop talking about!",
    dietType: "non-veg",
    emoji: "🦐",
    gradient: "from-[#E23744] to-[#7A0000]",
    isMustTry: true,
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 329 },
      { label: "Regular", serves: "Serves - 2", price: 579 },
      { label: "Family", serves: "Serves - 4-5", price: 1119 },
    ],
  },
  {
    id: "kaju-chicken-pulav",
    name: "Kaju Chicken Pulav",
    category: "Pulavs",
    price: 299,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Premium chicken pulav with whole cashews, saffron, and aromatic basmati rice. Rich and indulgent.",
    dietType: "non-veg",
    emoji: "🍚",
    gradient: "from-[#D4A017] to-[#E07B00]",
    isPremium: true,
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 299 },
      { label: "Regular", serves: "Serves - 2", price: 549 },
      { label: "Family", serves: "Serves - 4-5", price: 1049 },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 0, Regular: 0, Family: 0 },
    },
  },
  {
    id: "mutton-pulav",
    name: "Mutton Pulav",
    category: "Pulavs",
    price: 369,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Tender mutton pieces cooked low and slow with basmati rice, whole spices, and crispy fried onions.",
    dietType: "non-veg",
    emoji: "🍖",
    gradient: "from-[#8B1A1A] to-[#4A0E0E]",
    isPopular: true,
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 369 },
      { label: "Regular", serves: "Serves - 2", price: 629 },
      { label: "Family", serves: "Serves - 4-5", price: 1199 },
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
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Crispy fried mutton pieces served atop fragrant basmati rice. Bold flavours in every bite.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 399 },
      { label: "Regular", serves: "Serves - 2", price: 699 },
      { label: "Family", serves: "Serves - 4-5", price: 1299 },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { Mini: 0, Regular: 0, Family: 0 },
    },
  },
  {
    id: "bagara-rice",
    name: "Bagara Rice",
    category: "Pulavs",
    price: 119,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Fragrant Hyderabadi-style bagara rice tempered with whole spices, fried onions, and fresh herbs.",
    dietType: "veg",
    emoji: "🌾",
    gradient: "from-[#C8A200] to-[#6B5600]",
    variants: [
      { label: "Mini", serves: "Serves - 1", price: 1 },
      { label: "Regular", serves: "Serves - 2", price: 199 },
      { label: "Family", serves: "Serves - 4-5", price: 389 },
    ],
  },
  {
    id: "chicken-joint-pulav",
    name: "Chicken Joint Pulav",
    category: "Pulavs",
    price: 299,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Classic pulav with full chicken joints slow-cooked in aromatic basmati rice and Andhra spices.",
    dietType: "non-veg",
    emoji: "🍗",
    gradient: "from-[#E07B00] to-[#8B4500]",
    sizeNote: "1 Piece / 2 Piece",
    variants: [
      { label: "1 Piece", serves: "Serves - 1 Piece", price: 299 },
      { label: "2 Piece", serves: "Serves - 2 Pieces", price: 589 },
    ],
    bonelessPricing: {
      bonelessPrice: 0,
      variantBonelessPrices: { "1 Piece": 0, "2 Piece": 0 },
    },
  },

  // ─── Curries & Gravies ──────────────────────────────────────────────────────
  {
    id: "chicken-curry",
    name: "Chicken Curry",
    category: "Curries & Gravies",
    price: 259,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Home-style Andhra chicken curry with a rich, spicy gravy made from freshly ground masala and sun-ripened tomatoes.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#E23744] to-[#8B0000]",
    isPopular: true,
    bonelessPricing: { bonelessPrice: 0 },
  },
  {
    id: "green-chicken",
    name: "Green Chicken",
    category: "Curries & Gravies",
    price: 279,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Succulent chicken cooked in a vibrant green herb gravy with mint, coriander, and green chillies.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#2D7A3A] to-[#1B4D25]",
    isChefSpecial: true,
    bonelessPricing: { bonelessPrice: 0 },
  },
  {
    id: "gongura-chicken-curry",
    name: "Gongura Chicken Curry",
    category: "Curries & Gravies",
    price: 289,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Tangy gongura (sorrel) leaves cooked with tender chicken in a robust Andhra-style masala.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#5D8A3C] to-[#2D5020]",
    bonelessPricing: { bonelessPrice: 0 },
  },
  {
    id: "guntur-chicken-curry",
    name: "Guntur Chicken Curry",
    category: "Curries & Gravies",
    price: 269,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Fiery Guntur-style chicken curry with the famous Guntur red chilli. For heat lovers only!",
    dietType: "non-veg",
    emoji: "🌶️",
    gradient: "from-[#E23744] to-[#C41E2E]",
    isMustTry: true,
    bonelessPricing: { bonelessPrice: 0 },
  },
  {
    id: "egg-curry",
    name: "Egg Curry",
    category: "Curries & Gravies",
    price: 169,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Boiled eggs (3 pcs) simmered in a robust Andhra-style onion-tomato masala. Hearty and packed with warmth.",
    dietType: "non-veg",
    emoji: "🥚",
    gradient: "from-[#C04000] to-[#5A1500]",
  },
  {
    id: "curd-rice",
    name: "Curd Rice",
    category: "Curries & Gravies",
    price: 129,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Creamy curd mixed with soft rice, tempered with mustard seeds, curry leaves, and fresh pomegranate.",
    dietType: "veg",
    emoji: "🍚",
    gradient: "from-[#D4E8DA] to-[#7A9580]",
  },
  {
    id: "mutton-curry",
    name: "Mutton Curry",
    category: "Curries & Gravies",
    price: 429,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Fall-off-the-bone mutton slow-cooked in a deep, spiced Andhra-style gravy. Perfect with rice or pulav.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#7A0000] to-[#3D0000]",
    isChefSpecial: true,
    bonelessPricing: { bonelessPrice: 0 },
  },

  // ─── Combos ────────────────────────────────────────────────────────────────
  {
    id: "bagara-rice-chicken-curry-combo",
    name: "Bagara Rice + Chicken Curry",
    category: "Combos",
    price: 349,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "The perfect combo — fragrant Bagara Rice paired with our rich Chicken Curry. Serves 2.",
    dietType: "non-veg",
    emoji: "🍛",
    gradient: "from-[#E07B00] to-[#8B4500]",
    isPopular: true,
    variants: [
      { label: "Regular", serves: "Serves - 2", price: 349 },
      { label: "Family", serves: "Serves - 4-5", price: 689 },
    ],
  },
  {
    id: "bagara-rice-mutton-curry-combo",
    name: "Bagara Rice + Mutton Curry",
    category: "Combos",
    price: 599,
    servingQty: "",
    rawMeatQty: "",
    pricePerKg: 0,
    description:
      "Indulge in the ultimate combo — fragrant Bagara Rice with our slow-cooked Mutton Curry. Serves 2.",
    dietType: "non-veg",
    emoji: "🥩",
    gradient: "from-[#8B1A1A] to-[#4A0E0E]",
    variants: [
      { label: "Regular", serves: "Serves - 2", price: 549 },
      { label: "Family", serves: "Serves - 4-5", price: 1099 },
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
  if (cat === "Starters & Fry Items" || cat === "Starters &amp; Fry Items") return "starters-fry-items";
  if (cat === "Pulavs") return "pulavs";
  if (cat === "Curries & Gravies" || cat === "Curries &amp; Gravies") return "curries-gravies";
  if (cat === "Combo Meals" || cat === "Combos") return "combos";

  // Fallback
  return cat.toLowerCase().replace(/\s*&\s*/g, '-').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}
