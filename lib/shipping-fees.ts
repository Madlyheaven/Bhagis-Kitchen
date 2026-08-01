// ─── Bhagi's Kitchen — Shipping Fee Tiers & Coupon Logic ─────────────────────
//
// Tier 1: subtotal < 500        → shipping ₹99  | coupon 50%OFFONSHIPPING → ₹49
// Tier 2: subtotal 500–1000     → shipping ₹149 | coupon 40%OFFONSHIPPING → ₹89
// Tier 3: subtotal 1001–1498    → shipping ₹199 | coupon 33%OFFONSHIPPING → ₹129
// Tier 4: subtotal ≥ 1499       → FREE           | coupon FREESHIPPING (confirms free)

export const FREE_SHIPPING_THRESHOLD = 1499;

export interface ShippingResult {
  /** The shipping fee to charge (after coupon if applied). */
  fee: number;
  /** The base fee before any coupon discount. */
  baseFee: number;
  /** Whether shipping is free. */
  isFree: boolean;
  /** The coupon code that applies to this tier (if any). */
  applicableCoupon: string | null;
  /** Short description of what the coupon does. */
  couponBenefit: string | null;
}

/** Returns the base shipping fee and applicable coupon for a given subtotal. */
export function getShippingTier(subtotal: number): {
  baseFee: number;
  applicableCoupon: string | null;
  couponBenefit: string | null;
  discountedFee: number;
} {
  if (subtotal <= 0) {
    return { baseFee: 0, applicableCoupon: null, couponBenefit: null, discountedFee: 0 };
  }
  if (subtotal < 500) {
    return {
      baseFee: 99,
      applicableCoupon: "50%OFFONSHIPPING",
      couponBenefit: "50% off shipping",
      discountedFee: 49,
    };
  }
  if (subtotal <= 1000) {
    return {
      baseFee: 149,
      applicableCoupon: "40%OFFONSHIPPING",
      couponBenefit: "40% off shipping",
      discountedFee: 89,
    };
  }
  if (subtotal <= 1498) {
    return {
      baseFee: 199,
      applicableCoupon: "33%OFFONSHIPPING",
      couponBenefit: "33% off shipping",
      discountedFee: 129,
    };
  }
  // ≥ 1499 → free
  return {
    baseFee: 0,
    applicableCoupon: "FREESHIPPING",
    couponBenefit: "Free shipping on orders ₹1499+",
    discountedFee: 0,
  };
}

/** All coupon codes that only affect shipping (not cart total). */
export const SHIPPING_COUPON_CODES = [
  "50%OFFONSHIPPING",
  "40%OFFONSHIPPING",
  "33%OFFONSHIPPING",
  "FREESHIPPING",
] as const;

export type ShippingCouponCode = (typeof SHIPPING_COUPON_CODES)[number];

/**
 * Validates a coupon code against the current subtotal and returns the final
 * shipping fee, or an error message if invalid.
 */
export function applyShippingCoupon(
  code: string,
  subtotal: number,
): { success: boolean; fee: number; message: string } {
  const tier = getShippingTier(subtotal);
  const normalized = code.trim().toUpperCase();

  if (normalized === "FREESHIPPING") {
    if (subtotal >= FREE_SHIPPING_THRESHOLD) {
      return {
        success: true,
        fee: 0,
        message: "Coupon applied! Enjoy free shipping on your order.",
      };
    }
    return {
      success: false,
      fee: tier.baseFee,
      message: `FREESHIPPING requires a minimum order of ₹${FREE_SHIPPING_THRESHOLD}.`,
    };
  }

  if (normalized === tier.applicableCoupon) {
    return {
      success: true,
      fee: tier.discountedFee,
      message: `Coupon applied! Shipping reduced to ₹${tier.discountedFee}.`,
    };
  }

  // Check if the code is a valid shipping coupon but for the wrong tier
  if (SHIPPING_COUPON_CODES.includes(normalized as ShippingCouponCode)) {
    return {
      success: false,
      fee: tier.baseFee,
      message: "This coupon is not valid for your current cart total.",
    };
  }

  return {
    success: false,
    fee: tier.baseFee,
    message: "Invalid coupon code.",
  };
}

/** Returns the calculated shipping result given a subtotal and optional applied coupon. */
export function calculateShipping(
  subtotal: number,
  appliedCoupon: string | null,
): ShippingResult {
  const tier = getShippingTier(subtotal);

  if (tier.baseFee === 0) {
    return {
      fee: 0,
      baseFee: 0,
      isFree: true,
      applicableCoupon: tier.applicableCoupon,
      couponBenefit: tier.couponBenefit,
    };
  }

  const couponApplied =
    appliedCoupon &&
    SHIPPING_COUPON_CODES.includes(appliedCoupon.toUpperCase() as ShippingCouponCode) &&
    appliedCoupon.toUpperCase() === tier.applicableCoupon;

  const fee = couponApplied ? tier.discountedFee : tier.baseFee;

  return {
    fee,
    baseFee: tier.baseFee,
    isFree: fee === 0,
    applicableCoupon: tier.applicableCoupon,
    couponBenefit: tier.couponBenefit,
  };
}

/** Data for the "Available Coupons" modal — all coupon codes and their descriptions. */
export const ALL_COUPONS = [
  {
    code: "FREESHIPPING",
    title: "Free Shipping",
    description: "Get free shipping on orders ₹1499 and above.",
    minOrder: 1499,
    highlight: true,
  },
  {
    code: "50%OFFONSHIPPING",
    title: "50% Off Shipping",
    description: "Reduce shipping to ₹49 (save ₹50) on orders below ₹500.",
    minOrder: 1,
    highlight: false,
  },
  {
    code: "40%OFFONSHIPPING",
    title: "40% Off Shipping",
    description: "Reduce shipping to ₹89 (save ₹60) on orders ₹500–₹1000.",
    minOrder: 500,
    highlight: false,
  },
  {
    code: "33%OFFONSHIPPING",
    title: "33% Off Shipping",
    description: "Reduce shipping to ₹129 (save ₹70) on orders ₹1001–₹1498.",
    minOrder: 1001,
    highlight: false,
  },
];
