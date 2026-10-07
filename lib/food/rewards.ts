export const FOOD_FREE_CHOCOLATE_THRESHOLD = 350;
// Temporary compatibility alias for call sites migrated in this release.
export const FOOD_FREE_LADDU_THRESHOLD = FOOD_FREE_CHOCOLATE_THRESHOLD;
export const FOOD_FREE_DELIVERY_THRESHOLD = 999;

export const FOOD_REWARD_DISCOUNT_PERCENT = 50;
export const FOOD_REWARD_MAX_DISCOUNT = 100;
export const FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL = 299;
export const FOOD_REWARD_EARNING_THRESHOLD = 499;
export const FOOD_REWARD_VALIDITY_DAYS = 30;
export const FOOD_REWARD_VALIDITY_SECONDS =
  FOOD_REWARD_VALIDITY_DAYS * 24 * 60 * 60;
export const FOOD_FREE_DELIVERY_RADIUS_KM = 3;

// A loyalty order must be Rs.400 or more. Keep this separate from the
// next-order reward threshold so the two programmes cannot drift together.
export const FOOD_LOYALTY_ORDER_THRESHOLD = 400;
export const FOOD_LOYALTY_MILESTONE_SIZE = 7;
export const FOOD_LOYALTY_COUPON_VALUE = 500;
export const FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL = 500;
