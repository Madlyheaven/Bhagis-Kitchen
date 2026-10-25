-- Preserve an extra captured payment when another checkout filled capacity.
-- This is an owner-only flag; it does not reject or refund the paid order.
ALTER TABLE food_orders ADD COLUMN over_capacity INTEGER NOT NULL DEFAULT 0;
