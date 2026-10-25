-- Independent daily kitchen-hold plans for lunch and dinner.
CREATE TABLE food_meal_kitchen_holds (
  slot_date TEXT NOT NULL,
  slot_meal TEXT NOT NULL CHECK (slot_meal IN ('lunch', 'dinner')),
  first_at INTEGER NOT NULL,
  second_at INTEGER,
  third_at INTEGER,
  PRIMARY KEY (slot_date, slot_meal)
);

-- Existing 6–7:30 AM plans still belong to lunch. Dinner receives its own
-- 3–5 PM plan on first access, independently of the lunch count and timings.
INSERT INTO food_meal_kitchen_holds (slot_date, slot_meal, first_at, second_at, third_at)
SELECT slot_date, 'lunch', first_at, second_at, third_at FROM food_kitchen_holds;

-- Retain the legacy table for rollback; no customer orders are changed.
