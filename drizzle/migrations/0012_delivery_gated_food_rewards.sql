-- Next-order food rewards are created after payment but remain locked until
-- the source order is delivered (fulfillment_status = 'done'). The 30-day
-- validity window starts only when the reward becomes active.

INSERT INTO `promotion_audit_log` (
  `store`, `coupon_id`, `order_id`, `customer_phone`, `action`,
  `from_status`, `to_status`, `reason`, `actor`, `metadata`, `created_at`
)
SELECT
  'food', coupon.id, coupon.source_order_id, coupon.customer_phone,
  'POLICY_PENDING', 'ACTIVE', 'PENDING',
  'Next-order rewards now activate after delivery',
  'migration', '{}', unixepoch()
FROM `promotion_coupons` AS coupon
JOIN `food_orders` AS food_order ON food_order.id = coupon.source_order_id
WHERE coupon.store = 'food'
  AND coupon.reward_type = 'NEXT_ORDER'
  AND coupon.status = 'ACTIVE'
  AND food_order.fulfillment_status != 'done';

UPDATE `promotion_coupons`
SET `status` = 'PENDING',
    `valid_from` = NULL,
    `expires_at` = NULL,
    `reservation_token` = NULL,
    `reserved_order_id` = NULL,
    `reserved_at` = NULL
WHERE `store` = 'food'
  AND `reward_type` = 'NEXT_ORDER'
  AND `status` = 'ACTIVE'
  AND EXISTS (
    SELECT 1
    FROM `food_orders`
    WHERE `food_orders`.`id` = `promotion_coupons`.`source_order_id`
      AND `food_orders`.`fulfillment_status` != 'done'
  );

-- Keep persisted coupon terms aligned with the shared Rs.399 redemption rule.
UPDATE `promotion_coupons`
SET `min_subtotal_paise` = 39900
WHERE `store` = 'food'
  AND `reward_type` = 'NEXT_ORDER'
  AND `status` IN ('PENDING', 'ACTIVE');
