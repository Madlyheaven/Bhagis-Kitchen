// ─── lib/services/shipping-fees.ts ───────────────────────────────────────────
// Shipping fee helpers for the checkout page (client-safe, no API keys).
//
// How shipping works:
//   1. Subtotal ≥ ₹1499              → FREE (no Delhivery call needed)
//   2. Otherwise                      → Live Delhivery rate via /api/shipping/rate
//      Rule: rate + ₹15 → round up to ₹5 → minimum ₹49
//
// The old static tier system (₹99/₹149/₹199 tiers) has been REMOVED.
// ─────────────────────────────────────────────────────────────────────────────

export const FREE_SHIPPING_THRESHOLD = 1499;

export interface ShippingResult {
  fee: number;
  isFree: boolean;
  isLoading: boolean;
  error: string | null;
}

/** Only coupon remaining: FREESHIPPING for orders ≥ ₹1499 */
export const ALL_COUPONS = [
  {
    code: "FREESHIPPING",
    title: "Free Shipping",
    description: "Free shipping on orders ₹1,499 and above",
    minOrder: FREE_SHIPPING_THRESHOLD,
    highlight: true,
  },
];

export type ShippingCouponCode = "FREESHIPPING";
export const SHIPPING_COUPON_CODES: readonly string[] = ["FREESHIPPING"];

/**
 * Validate & apply a coupon code against the current subtotal.
 * Only FREESHIPPING is valid now.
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
 * Check if a subtotal qualifies for free shipping.
 * Used to skip the Delhivery API call.
 */
export function isEligibleForFreeShipping(subtotal: number): boolean {
  return subtotal >= FREE_SHIPPING_THRESHOLD;
}

/**
 * Apply the Delhivery shipping business rule to a raw API charge.
 * Exported for use in the checkout page if needed for display.
 *   fee = max(49, roundUpToFive(rawCharge + 15))
 */
export function applyShippingRule(rawCharge: number): number {
  const withMarkup = rawCharge + 15;
  const rounded = Math.ceil(withMarkup / 5) * 5;
  return Math.max(49, rounded);
}

// Legacy exports kept to avoid breaking any other imports
export function calculateShipping(subtotal: number, _coupon: string | null): ShippingResult {
  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    return { fee: 0, isFree: true, isLoading: false, error: null };
  }
  // Dynamic — the real fee comes from /api/shipping/rate
  // Return a loading state so the checkout knows to fetch
  return { fee: 0, isFree: false, isLoading: true, error: null };
}

export function getShippingTier(_subtotal: number) {
  return { baseFee: 0, applicableCoupon: null, couponBenefit: null, discountedFee: 0 };
}
