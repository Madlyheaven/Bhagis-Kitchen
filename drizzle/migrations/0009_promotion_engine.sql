CREATE TABLE `promotion_coupons` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`store` text NOT NULL,
	`reward_type` text NOT NULL,
	`customer_phone` text,
	`source_order_id` integer,
	`milestone_key` text,
	`discount_type` text NOT NULL,
	`discount_value_paise` integer NOT NULL,
	`max_discount_paise` integer,
	`min_subtotal_paise` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`reservation_token` text,
	`reserved_order_id` integer,
	`reserved_at` integer,
	`redeemed_order_id` integer,
	`redeemed_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`valid_from` integer,
	`expires_at` integer,
	`metadata` text DEFAULT '{}' NOT NULL,
	CONSTRAINT `promotion_coupon_status` CHECK (`status` IN ('PENDING', 'ACTIVE', 'REDEEMED', 'REVOKED', 'EXPIRED')),
	CONSTRAINT `promotion_coupon_store` CHECK (`store` IN ('food', 'shelf'))
);

CREATE UNIQUE INDEX `promotion_coupons_code_unique` ON `promotion_coupons` (`code`);
CREATE UNIQUE INDEX `promotion_coupons_source_unique` ON `promotion_coupons` (`store`, `source_order_id`, `reward_type`) WHERE `source_order_id` IS NOT NULL AND `reward_type` = 'NEXT_ORDER';
CREATE UNIQUE INDEX `promotion_coupons_milestone_unique` ON `promotion_coupons` (`milestone_key`) WHERE `milestone_key` IS NOT NULL;
CREATE UNIQUE INDEX `promotion_coupons_redeemed_order_unique` ON `promotion_coupons` (`store`, `redeemed_order_id`) WHERE `redeemed_order_id` IS NOT NULL;
CREATE INDEX `promotion_coupons_phone_idx` ON `promotion_coupons` (`customer_phone`, `status`);
CREATE INDEX `promotion_coupons_reservation_idx` ON `promotion_coupons` (`reservation_token`);
CREATE INDEX `promotion_coupons_source_idx` ON `promotion_coupons` (`source_order_id`);

CREATE TABLE `promotion_audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`store` text NOT NULL,
	`coupon_id` integer,
	`order_id` integer,
	`customer_phone` text,
	`action` text NOT NULL,
	`from_status` text,
	`to_status` text,
	`reason` text,
	`actor` text DEFAULT 'system' NOT NULL,
	`metadata` text DEFAULT '{}' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`coupon_id`) REFERENCES `promotion_coupons`(`id`) ON UPDATE no action ON DELETE set null
);

CREATE INDEX `promotion_audit_coupon_idx` ON `promotion_audit_log` (`coupon_id`);
CREATE INDEX `promotion_audit_order_idx` ON `promotion_audit_log` (`store`, `order_id`);

-- Preserve already-issued coupons under their original terms. New coupons use
-- the finalized delivery-activation rules implemented by the promotion engine.
INSERT OR IGNORE INTO `promotion_coupons` (
	`code`, `store`, `reward_type`, `customer_phone`, `source_order_id`,
	`discount_type`, `discount_value_paise`, `max_discount_paise`,
	`min_subtotal_paise`, `status`, `reservation_token`, `reserved_order_id`,
	`reserved_at`, `redeemed_order_id`, `redeemed_at`, `created_at`,
	`valid_from`, `expires_at`, `metadata`
)
SELECT
	`code`, 'food', 'LEGACY_NEXT_ORDER', `customer_phone`, `source_order_id`,
	'PERCENT', 50, 5000, 0,
	CASE WHEN `redeemed_order_id` IS NOT NULL THEN 'REDEEMED' ELSE 'ACTIVE' END,
	`reservation_token`, `reserved_order_id`, `reserved_at`, `redeemed_order_id`,
	`redeemed_at`, `created_at`, `created_at`, `created_at` + 2592000,
	'{"migrated":true}'
FROM `food_reward_coupons`;

ALTER TABLE `food_orders` ADD `delivery_distance_km` real;
