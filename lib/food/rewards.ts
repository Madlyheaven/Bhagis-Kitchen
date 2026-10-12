export const FOOD_FREE_CHOCOLATE_THRESHOLD = 350;
export const FOOD_FREE_DELIVERY_THRESHOLD = 999;

export const FOOD_REWARD_DISCOUNT_PERCENT = 50;
export const FOOD_REWARD_MAX_DISCOUNT = 100;
// A reward can be redeemed when the food subtotal is at least Rs.399.
export const FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL = 399;
// A reward can be earned when the food subtotal is at least Rs.499.
export const FOOD_REWARD_EARNING_THRESHOLD = 499;
export const FOOD_REWARD_VALIDITY_DAYS = 30;
export const FOOD_REWARD_VALIDITY_SECONDS =
  FOOD_REWARD_VALIDITY_DAYS * 24 * 60 * 60;
export const FOOD_FREE_DELIVERY_RADIUS_KM = 3;

// Keep this separate from the next-order reward threshold: a loyalty order
// qualifies at Rs.399, while the shareable next-order coupon starts at Rs.499.
export const FOOD_LOYALTY_ORDER_THRESHOLD = 399;
export const FOOD_LOYALTY_MILESTONE_SIZE = 7;
export const FOOD_LOYALTY_COUPON_VALUE = 500;
export const FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL = 500;
