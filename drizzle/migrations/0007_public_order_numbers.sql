CREATE TABLE `order_number_registry` (
	`order_number` integer PRIMARY KEY NOT NULL,
	`store` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT `order_number_six_digits` CHECK (`order_number` BETWEEN 100000 AND 999999)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `public_order_id` integer;
--> statement-breakpoint
ALTER TABLE `food_orders` ADD `public_order_id` integer;
--> statement-breakpoint
-- D1 remote imports reject CREATE TEMP TABLE with SQLITE_AUTH, so use a
-- short-lived regular helper table inside the migration transaction.
CREATE TABLE `_order_number_backfill` (
	`store` text NOT NULL,
	`internal_id` integer NOT NULL,
	`order_number` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `_order_number_backfill` (`store`, `internal_id`, `order_number`)
SELECT `store`, `internal_id`, 100000 + (
	((ROW_NUMBER() OVER (ORDER BY `created_at`, `store`, `internal_id`) - 1) * 499979 + 318271)
	% 900000
)
FROM (
	SELECT 'shelf' AS `store`, `id` AS `internal_id`, `created_at` FROM `orders`
	UNION ALL
	SELECT 'food' AS `store`, `id` AS `internal_id`, `created_at` FROM `food_orders`
);
--> statement-breakpoint
UPDATE `orders`
SET `public_order_id` = (
	SELECT `order_number` FROM `_order_number_backfill`
	WHERE `store` = 'shelf' AND `internal_id` = `orders`.`id`
);
--> statement-breakpoint
UPDATE `food_orders`
SET `public_order_id` = (
	SELECT `order_number` FROM `_order_number_backfill`
	WHERE `store` = 'food' AND `internal_id` = `food_orders`.`id`
);
--> statement-breakpoint
INSERT INTO `order_number_registry` (`order_number`, `store`)
SELECT `order_number`, `store` FROM `_order_number_backfill`;
--> statement-breakpoint
DROP TABLE `_order_number_backfill`;
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_public_order_id_unique` ON `orders` (`public_order_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `food_orders_public_order_id_unique` ON `food_orders` (`public_order_id`);
