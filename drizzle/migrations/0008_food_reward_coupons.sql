ALTER TABLE `food_orders` ADD `discount` real DEFAULT 0 NOT NULL;
ALTER TABLE `food_orders` ADD `coupon_code` text;
ALTER TABLE `food_orders` ADD `earned_coupon_code` text;

CREATE TABLE `food_reward_coupons` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`customer_phone` text NOT NULL,
	`source_order_id` integer NOT NULL,
	`reservation_token` text,
	`reserved_order_id` integer,
	`reserved_at` integer,
	`redeemed_order_id` integer,
	`redeemed_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT `food_reward_coupon_format` CHECK (
		length(`code`) = 10 AND `code` NOT GLOB '*[^A-Z0-9]*'
	),
	FOREIGN KEY (`source_order_id`) REFERENCES `food_orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reserved_order_id`) REFERENCES `food_orders`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`redeemed_order_id`) REFERENCES `food_orders`(`id`) ON UPDATE no action ON DELETE set null
);

CREATE UNIQUE INDEX `food_reward_coupons_code_unique` ON `food_reward_coupons` (`code`);
CREATE UNIQUE INDEX `food_reward_coupons_phone_unique` ON `food_reward_coupons` (`customer_phone`);
CREATE UNIQUE INDEX `food_reward_coupons_source_order_unique` ON `food_reward_coupons` (`source_order_id`);
CREATE UNIQUE INDEX `food_reward_coupons_redeemed_order_unique` ON `food_reward_coupons` (`redeemed_order_id`);
CREATE INDEX `food_reward_coupons_phone_idx` ON `food_reward_coupons` (`customer_phone`);
CREATE INDEX `food_reward_coupons_reservation_idx` ON `food_reward_coupons` (`reserved_order_id`);
CREATE INDEX `food_reward_coupons_redeemed_idx` ON `food_reward_coupons` (`redeemed_order_id`);
