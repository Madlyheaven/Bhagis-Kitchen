-- Migration: Add food_orders table for Pulavs & Curries Razorpay payments
-- Run: wrangler d1 execute bhagis-kitchen-db --remote --file=drizzle/migrations/0002_food_orders.sql

CREATE TABLE IF NOT EXISTS food_orders (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name       TEXT NOT NULL,
  customer_phone      TEXT NOT NULL,
  slot_date           TEXT NOT NULL,
  slot_meal           TEXT NOT NULL,
  delivery_mode       TEXT NOT NULL,
  delivery_lat        REAL,
  delivery_lon        REAL,
  delivery_fee        REAL NOT NULL DEFAULT 0,
  items_json          TEXT NOT NULL,
  subtotal            REAL NOT NULL,
  total               REAL NOT NULL,
  payment_option      TEXT NOT NULL DEFAULT 'full',
  razorpay_order_id   TEXT,
  razorpay_payment_id TEXT,
  razorpay_signature  TEXT,
  payment_status      TEXT NOT NULL DEFAULT 'pending',
  created_at          INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS food_orders_payment_status_idx ON food_orders(payment_status);
CREATE INDEX IF NOT EXISTS food_orders_slot_idx           ON food_orders(slot_date, slot_meal);
CREATE INDEX IF NOT EXISTS food_orders_razorpay_idx       ON food_orders(razorpay_order_id);
CREATE INDEX IF NOT EXISTS food_orders_created_at_idx     ON food_orders(created_at);
