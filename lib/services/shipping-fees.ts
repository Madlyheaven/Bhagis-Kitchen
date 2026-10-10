// Client-safe Shelf Collection promotion metadata and shipping helpers.
// The order API repeats every calculation and is the authoritative boundary.

export const FREE_SHIPPING_THRESHOLD = 1299;
export const FLAT50_THRESHOLD = 499;
export const FLAT100_THRESHOLD = 999;
export const FIRSTBUY_THRESHOLD = 399;

export interface ShippingResult {
  fee: number;
  isFree: boolean;
  isLoading: boolean;
  error: string | null;
}

export const ALL_COUPONS = [
  {
    code: "FLAT50",
    title: "FLAT 50/- off",
    description: "Save Rs.50 on orders Rs.499 and above",
    minOrder: FLAT50_THRESHOLD,
    highlight: false,
  },
  {
    code: "FLAT100",
    title: "FLAT 100/- off",
    description: "Save Rs.100 on orders Rs.999 and above",
    minOrder: FLAT100_THRESHOLD,
    highlight: true,
  },
  {
    code: "FIRSTBUY",
    title: "First-order shipping",
    description: `Free shipping on a first Shelf order of Rs.${FIRSTBUY_THRESHOLD} or more`,
    minOrder: FIRSTBUY_THRESHOLD,
    highlight: false,
  },
] as const;

export type ShippingCouponCode = (typeof ALL_COUPONS)[number]["code"];
export const SHIPPING_COUPON_CODES: readonly string[] = ALL_COUPONS.map(
  (coupon) => coupon.code,
);

export function applyShippingCoupon(
  code: string,
  subtotal: number,
): {
  success: boolean;
  fee: number | null;
  orderDiscount: number;
  message: string;
} {
  const normalized = code.trim().toUpperCase();
  const coupon = ALL_COUPONS.find((candidate) => candidate.code === normalized);
  if (!coupon) {
    return {
      success: false,
      fee: null,
      orderDiscount: 0,
      message: "Invalid coupon code.",
    };
  }
  if (subtotal < coupon.minOrder) {
    return {
      success: false,
      fee: null,
      orderDiscount: 0,
      message: `${normalized} needs a minimum order of Rs.${coupon.minOrder}. You need Rs.${coupon.minOrder - Math.ceil(subtotal)} more.`,
    };
  }
  if (normalized === "FLAT50") {
    return {
      success: true,
      fee: null,
      orderDiscount: 50,
      message: "Rs.50 discount applied.",
    };
  }
  if (normalized === "FLAT100") {
    return {
      success: true,
      fee: null,
      orderDiscount: 100,
      message: "Rs.100 discount applied.",
    };
  }
  return {
    success: true,
    fee: 0,
    orderDiscount: 0,
    message:
      normalized === "FIRSTBUY"
        ? "First-order eligibility will be verified securely before payment."
        : "Free shipping applied!",
  };
}

export function isEligibleForFreeShipping(subtotal: number): boolean {
  return subtotal >= FREE_SHIPPING_THRESHOLD;
}

export function hasFreeShelfShipping(
  subtotal: number,
  activeCoupon: string | null,
): boolean {
  return (
    isEligibleForFreeShipping(subtotal) ||
    (activeCoupon?.trim().toUpperCase() === "FIRSTBUY" &&
      subtotal >= FIRSTBUY_THRESHOLD)
  );
}

export function applyShippingRule(rawCharge: number): number {
  const withMarkup = rawCharge + 10;
  const rounded = Math.ceil(withMarkup / 5) * 5;
  return Math.max(49, rounded);
}

export function calculateShipping(
  subtotal: number,
  coupon: string | null,
): ShippingResult {
  const normalized = coupon?.toUpperCase();
  const isFree =
    subtotal >= FREE_SHIPPING_THRESHOLD ||
    (normalized === "FIRSTBUY" && subtotal >= FIRSTBUY_THRESHOLD);
  if (isFree) return { fee: 0, isFree: true, isLoading: false, error: null };
  return { fee: 0, isFree: false, isLoading: true, error: null };
}

export function getShippingTier(_subtotal: number) {
  void _subtotal;
  return {
    baseFee: 0,
    applicableCoupon: null,
    couponBenefit: null,
    discountedFee: 0,
  };
}
