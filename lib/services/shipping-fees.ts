// ─── lib/services/shipping-fees.ts ───────────────────────────────────────────
// Shipping fee helpers for the checkout page (client-safe, no API keys).
//
// How shipping works:
//   1. Coupon FREESHIPPING applied + subtotal ≥ FREE_SHIPPING_THRESHOLD → FREE
//   2. Otherwise → Live Delhivery rate via /api/shipping/rate
//      Rule: rate + ₹15 → round up to ₹5 → minimum ₹49
//
// ─── Offer milestones ────────────────────────────────────────────────────────
//   ₹999+  → 10% OFF (max ₹100)
//   ₹1299+ → Free Shipping (coupon FREESHIPPING eligible)
//   ₹1449+ → Pick a Freebie
// ─────────────────────────────────────────────────────────────────────────────

/** Subtotal at which the 10% OFF coupon becomes eligible (max discount ₹100) */
export const DISCOUNT_THRESHOLD = 999;

/** Subtotal at which FREESHIPPING coupon becomes eligible */
export const FREE_SHIPPING_THRESHOLD = 1299;

/** Subtotal at which "Pick a Freebie" becomes available */
export const FREEBIE_THRESHOLD = 1449;

export interface ShippingResult {
  fee: number;
  isFree: boolean;
  isLoading: boolean;
  error: string | null;
}

/** Available coupons */
export const ALL_COUPONS = [
  {
    code: "FREESHIPPING",
    title: "Free Shipping",
    description: "Free shipping on orders ₹1,299 and above",
    minOrder: FREE_SHIPPING_THRESHOLD,
    highlight: true,
  },
];

export type ShippingCouponCode = "FREESHIPPING";
export const SHIPPING_COUPON_CODES: readonly string[] = ["FREESHIPPING"];

/**
 * Validate & apply a coupon code against the current subtotal.
 * Only FREESHIPPING is valid now.
 * Free shipping is NOT automatically applied — user must apply coupon explicitly.
 */
export function applyShippingCoupon(
  code: string,
  subtotal: number
): { success: boolean; fee: number | null; message: string } {
  const normalized = code.trim().toUpperCase();

  if (normalized === "FREESHIPPING") {
    if (subtotal >= FREE_SHIPPING_THRESHOLD) {
      return { success: true, fee: 0, message: "🎉 Free shipping applied!" };
    }
    return {
      success: false,
      fee: null,
      message: `FREESHIPPING needs a minimum order of ₹${FREE_SHIPPING_THRESHOLD}. You need ₹${FREE_SHIPPING_THRESHOLD - Math.ceil(subtotal)} more.`,
    };
  }

  return { success: false, fee: null, message: "Invalid coupon code." };
}

/**
 * Check if a subtotal qualifies for free shipping via coupon.
 * NOTE: This only indicates eligibility — it does NOT auto-apply.
 * Free shipping is only active when the user explicitly applies FREESHIPPING coupon.
 */
export function isEligibleForFreeShipping(subtotal: number): boolean {
  return subtotal >= FREE_SHIPPING_THRESHOLD;
}

/**
 * Apply the Delhivery shipping business rule to a raw API charge.
 *   fee = max(49, roundUpToFive(rawCharge + 15))
 */
export function applyShippingRule(rawCharge: number): number {
  const withMarkup = rawCharge + 15;
  const rounded = Math.ceil(withMarkup / 5) * 5;
  return Math.max(49, rounded);
}

// Legacy exports kept to avoid breaking any other imports
export function calculateShipping(subtotal: number, coupon: string | null): ShippingResult {
  // Free shipping only when coupon is explicitly applied AND eligible
  if (coupon === "FREESHIPPING" && subtotal >= FREE_SHIPPING_THRESHOLD) {
    return { fee: 0, isFree: true, isLoading: false, error: null };
  }
  // Dynamic — the real fee comes from /api/shipping/rate
  return { fee: 0, isFree: false, isLoading: true, error: null };
}

export function getShippingTier(_subtotal: number) {
  return { baseFee: 0, applicableCoupon: null, couponBenefit: null, discountedFee: 0 };
}
