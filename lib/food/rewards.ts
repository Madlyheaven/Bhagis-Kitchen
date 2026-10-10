export const FOOD_FREE_CHOCOLATE_THRESHOLD = 350;
// Temporary compatibility alias for call sites migrated in this release.
export const FOOD_FREE_DELIVERY_THRESHOLD = 999;

export const FOOD_REWARD_DISCOUNT_PERCENT = 50;
export const FOOD_REWARD_MAX_DISCOUNT = 100;
// Temporary production-flow test values. Restore to Rs.299 / Rs.499 after QA.
export const FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL = 4;
export const FOOD_REWARD_EARNING_THRESHOLD = 2;
export const FOOD_REWARD_VALIDITY_DAYS = 30;
export const FOOD_REWARD_VALIDITY_SECONDS =
  FOOD_REWARD_VALIDITY_DAYS * 24 * 60 * 60;
export const FOOD_FREE_DELIVERY_RADIUS_KM = 3;

// Temporary production-flow test value. Restore to Rs.399 after QA.
// Keep this separate from the next-order reward threshold so the programmes
// can return to their independent live values after testing.
export const FOOD_LOYALTY_ORDER_THRESHOLD = 2;
export const FOOD_LOYALTY_MILESTONE_SIZE = 7;
export const FOOD_LOYALTY_COUPON_VALUE = 500;
export const FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL = 500;
