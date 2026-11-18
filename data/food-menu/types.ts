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

export const MAX_COMBO_DISCOUNT = 69;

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

