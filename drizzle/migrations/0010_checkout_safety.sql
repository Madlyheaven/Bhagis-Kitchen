-- Financial snapshots and concurrency guards for both storefront checkouts.
-- Existing rupee columns remain for backwards compatibility; all new writes
-- also persist integer paise so invoices can be reproduced without float math.

ALTER TABLE `orders` ADD `idempotency_key` text;
ALTER TABLE `orders` ADD `normalized_phone` text;
ALTER TABLE `orders` ADD `subtotal_paise` integer;
ALTER TABLE `orders` ADD `shipping_fee_paise` integer;
ALTER TABLE `orders` ADD `coupon_discount_paise` integer;
ALTER TABLE `orders` ADD `total_paise` integer;
ALTER TABLE `orders` ADD `promotion_snapshot_json` text DEFAULT '{}' NOT NULL;
CREATE UNIQUE INDEX `orders_idempotency_key_unique` ON `orders` (`idempotency_key`) WHERE `idempotency_key` IS NOT NULL;
CREATE INDEX `orders_normalized_phone_idx` ON `orders` (`normalized_phone`, `fulfillment_status`);

ALTER TABLE `food_orders` ADD `idempotency_key` text;
ALTER TABLE `food_orders` ADD `normalized_phone` text;
ALTER TABLE `food_orders` ADD `subtotal_paise` integer;
ALTER TABLE `food_orders` ADD `delivery_fee_paise` integer;
ALTER TABLE `food_orders` ADD `discount_paise` integer;
ALTER TABLE `food_orders` ADD `total_paise` integer;
ALTER TABLE `food_orders` ADD `promotion_snapshot_json` text DEFAULT '{}' NOT NULL;
CREATE UNIQUE INDEX `food_orders_idempotency_key_unique` ON `food_orders` (`idempotency_key`) WHERE `idempotency_key` IS NOT NULL;
CREATE INDEX `food_orders_normalized_phone_idx` ON `food_orders` (`normalized_phone`, `fulfillment_status`);

CREATE TABLE `checkout_idempotency` (
  `idempotency_key` text PRIMARY KEY NOT NULL,
  `store` text NOT NULL,
  `request_hash` text NOT NULL,
  `status` text DEFAULT 'PROCESSING' NOT NULL,
  `order_id` integer,
  `response_json` text,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL,
  `updated_at` integer DEFAULT (unixepoch()) NOT NULL,
  CONSTRAINT `checkout_idempotency_store` CHECK (`store` IN ('food', 'shelf')),
  CONSTRAINT `checkout_idempotency_status` CHECK (`status` IN ('PROCESSING', 'CREATED'))
);
CREATE INDEX `checkout_idempotency_created_idx` ON `checkout_idempotency` (`created_at`);

CREATE TABLE `shelf_firstbuy_claims` (
  `normalized_phone` text PRIMARY KEY NOT NULL,
  `reservation_token` text UNIQUE NOT NULL,
  `idempotency_key` text UNIQUE NOT NULL,
  `order_id` integer UNIQUE,
  `status` text DEFAULT 'RESERVED' NOT NULL,
  `reserved_at` integer DEFAULT (unixepoch()) NOT NULL,
  `expires_at` integer NOT NULL,
  `consumed_at` integer,
  `released_at` integer,
  `release_reason` text,
  CONSTRAINT `shelf_firstbuy_status` CHECK (`status` IN ('RESERVED', 'CONSUMED', 'RELEASED'))
);
CREATE INDEX `shelf_firstbuy_status_idx` ON `shelf_firstbuy_claims` (`status`, `expires_at`);

CREATE TABLE `promotion_review_flags` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `store` text NOT NULL,
  `order_id` integer NOT NULL,
  `coupon_id` integer,
  `reason` text NOT NULL,
  `status` text DEFAULT 'OPEN' NOT NULL,
  `metadata` text DEFAULT '{}' NOT NULL,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL,
  `resolved_at` integer,
  FOREIGN KEY (`coupon_id`) REFERENCES `promotion_coupons`(`id`) ON DELETE SET NULL,
  CONSTRAINT `promotion_review_status` CHECK (`status` IN ('OPEN', 'RESOLVED'))
);
CREATE UNIQUE INDEX `promotion_review_unique` ON `promotion_review_flags` (`store`, `order_id`, `coupon_id`, `reason`);
