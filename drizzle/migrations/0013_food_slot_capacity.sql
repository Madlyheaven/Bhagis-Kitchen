-- A lunch/dinner order, including a payable checkout, needs one place.
-- Existing orders are counted until linked to a reservation.
CREATE TABLE food_slot_reservations (
  checkout_key TEXT PRIMARY KEY NOT NULL,
  slot_date TEXT NOT NULL,
  slot_meal TEXT NOT NULL CHECK (slot_meal IN ('lunch', 'dinner')),
  order_id INTEGER UNIQUE,
  expires_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX food_slot_reservations_date_meal_idx
  ON food_slot_reservations (slot_date, slot_meal);
-- No cascading foreign key: housekeeping must not free a place while the
-- associated Razorpay order may still receive a payment.

-- Daily kitchen capacity holds, shared by lunch and dinner. Times are generated
-- once on first access and evaluated on the server; no synthetic orders exist.
CREATE TABLE food_kitchen_holds (
  slot_date TEXT PRIMARY KEY NOT NULL,
  first_at INTEGER NOT NULL,
  second_at INTEGER,
  third_at INTEGER
);
