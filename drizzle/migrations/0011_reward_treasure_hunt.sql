-- Reward coupons are immediately active, shareable, and require a food
-- subtotal above Rs.399. Existing unused rewards adopt the same terms.
UPDATE `promotion_coupons`
SET `min_subtotal_paise` = 40000
WHERE `store` = 'food'
  AND `reward_type` = 'NEXT_ORDER'
  AND `status` IN ('PENDING', 'ACTIVE');

INSERT INTO `promotion_audit_log` (
  `store`, `coupon_id`, `order_id`, `customer_phone`, `action`,
  `from_status`, `to_status`, `reason`, `actor`, `metadata`, `created_at`
)
SELECT
  'food', coupon.id, coupon.source_order_id, coupon.customer_phone,
  'POLICY_ACTIVATED', 'PENDING', 'ACTIVE',
  'Reward policy changed to activate after successful payment',
  'migration', '{}', unixepoch()
FROM `promotion_coupons` AS coupon
JOIN `food_orders` AS food_order ON food_order.id = coupon.source_order_id
WHERE coupon.store = 'food'
  AND coupon.reward_type = 'NEXT_ORDER'
  AND coupon.status = 'PENDING'
  AND food_order.payment_status = 'paid'
  AND food_order.fulfillment_status != 'cancelled';

UPDATE `promotion_coupons`
SET `status` = 'ACTIVE',
    `valid_from` = unixepoch(),
    `expires_at` = unixepoch() + 2592000
WHERE `store` = 'food'
  AND `reward_type` = 'NEXT_ORDER'
  AND `status` = 'PENDING'
  AND EXISTS (
    SELECT 1
    FROM `food_orders`
    WHERE `food_orders`.`id` = `promotion_coupons`.`source_order_id`
      AND `food_orders`.`payment_status` = 'paid'
      AND `food_orders`.`fulfillment_status` != 'cancelled'
  );

INSERT INTO `promotion_audit_log` (
  `store`, `coupon_id`, `order_id`, `customer_phone`, `action`,
  `from_status`, `to_status`, `reason`, `actor`, `metadata`, `created_at`
)
SELECT
  'food', coupon.id, coupon.source_order_id, coupon.customer_phone,
  'POLICY_REVOKED', 'PENDING', 'REVOKED',
  'Source order was cancelled', 'migration', '{}', unixepoch()
FROM `promotion_coupons` AS coupon
JOIN `food_orders` AS food_order ON food_order.id = coupon.source_order_id
WHERE coupon.store = 'food'
  AND coupon.reward_type = 'NEXT_ORDER'
  AND coupon.status = 'PENDING'
  AND food_order.fulfillment_status = 'cancelled';

UPDATE `promotion_coupons`
SET `status` = 'REVOKED',
    `reservation_token` = NULL,
    `reserved_order_id` = NULL,
    `reserved_at` = NULL
WHERE `store` = 'food'
  AND `reward_type` = 'NEXT_ORDER'
  AND `status` = 'PENDING'
  AND EXISTS (
    SELECT 1
    FROM `food_orders`
    WHERE `food_orders`.`id` = `promotion_coupons`.`source_order_id`
      AND `food_orders`.`fulfillment_status` = 'cancelled'
  );
