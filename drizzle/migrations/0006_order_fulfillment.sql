-- Migration: Add fulfillment_status for order management dashboard
-- Run:
--   wrangler d1 execute bhagis-kitchen-db --remote --file=drizzle/migrations/0006_order_fulfillment.sql

-- ── Shelf orders (orders table) ──────────────────────────────────────────────
-- fulfillment_status: upcoming | dispatched | done | cancelled
ALTER TABLE orders ADD COLUMN fulfillment_status TEXT NOT NULL DEFAULT 'upcoming';
CREATE INDEX IF NOT EXISTS orders_fulfillment_idx ON orders(fulfillment_status);

-- ── Food orders (food_orders table) ──────────────────────────────────────────
-- fulfillment_status: upcoming | done | cancelled
ALTER TABLE food_orders ADD COLUMN fulfillment_status TEXT NOT NULL DEFAULT 'upcoming';
CREATE INDEX IF NOT EXISTS food_orders_fulfillment_idx ON food_orders(fulfillment_status);

-- ── Lifetime order counts (for post-purge stats) ─────────────────────────────
-- Stores cumulative counts/revenue of orders purged after 3 months.
-- This lets us display "Total orders since launch" even after old records are deleted.
CREATE TABLE IF NOT EXISTS order_lifetime_counts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  store        TEXT NOT NULL,        -- 'shelf' | 'food'
  period       TEXT NOT NULL,        -- 'YYYY-MM'  (the purged month)
  count        INTEGER NOT NULL DEFAULT 0,
  total_revenue REAL NOT NULL DEFAULT 0,
  purged_at    INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE UNIQUE INDEX IF NOT EXISTS order_lifetime_counts_store_period_unique
  ON order_lifetime_counts(store, period);

