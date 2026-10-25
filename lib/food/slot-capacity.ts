import type { getDb } from "../db";
import { isOrderingOpen, SLOTS_PER_MEAL, type MealAvailability, type MealType, type SlotAvailability } from "./slots";

type SlotDatabase = Pick<Parameters<typeof getDb>[0], "prepare">;

interface KitchenSlotAvailability extends SlotAvailability {
  meals: Record<MealType, MealAvailability & { kitchenHeld: number }>;
}

// Failed payment attempts can be retried against the same Razorpay order.
// Count them too, and retain linked places through pending-order housekeeping.
const usedPlacesSql = `
  SELECT slot_meal FROM food_slot_reservations
  WHERE slot_date = ?1 AND (expires_at IS NULL OR expires_at > ?2)
  UNION ALL
  SELECT o.slot_meal FROM food_orders o
  WHERE o.slot_date = ?1 AND NOT EXISTS (
    SELECT 1 FROM food_slot_reservations r
    WHERE (r.order_id = o.id OR r.checkout_key = o.idempotency_key)
      AND (r.expires_at IS NULL OR r.expires_at > ?2)
  )
`;

const dueHoldsExpression = "(?2 >= first_at) + COALESCE(?2 >= second_at, 0) + COALESCE(?2 >= third_at, 0)";
const dueKitchenHoldsSql = `COALESCE((
  SELECT ${dueHoldsExpression}
  FROM food_meal_kitchen_holds WHERE slot_date = ?1 AND slot_meal = ?4
), 0)`;

/** Each meal gets its own persisted daily plan, shared across all visitors. */
export async function ensureKitchenHoldPlan(db: SlotDatabase, date: string, meal: MealType): Promise<void> {
  const existing = await db.prepare(
    "SELECT slot_date FROM food_meal_kitchen_holds WHERE slot_date = ?1 AND slot_meal = ?2",
  ).bind(date, meal).first<{ slot_date: string }>();
  if (existing) return;
  const random = crypto.getRandomValues(new Uint32Array(4));
  const count = 1 + random[0] % 3;
  const startTime = meal === "lunch" ? "06:00:00" : "15:00:00";
  const start = Math.floor(new Date(`${date}T${startTime}+05:30`).getTime() / 1000);
  // Lunch retains its original half-hour windows. Dinner spreads its chosen
  // 1–3 holds across the full two-hour 3–5 PM ordering window.
  const windowSeconds = meal === "lunch" ? 1800 : 7200 / count;
  const times = Array.from({ length: count }, (_, window) =>
    start + window * windowSeconds + random[window + 1] % windowSeconds,
  );
  await db.prepare(
    `INSERT INTO food_meal_kitchen_holds (slot_date, slot_meal, first_at, second_at, third_at)
     VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(slot_date, slot_meal) DO NOTHING`,
  ).bind(date, meal, times[0], times[1] ?? null, times[2] ?? null).run();
}

export async function getFoodSlotAvailability(
  db: SlotDatabase, date: string, now = new Date(),
): Promise<KitchenSlotAvailability> {
  await ensureKitchenHoldPlan(db, date, "lunch");
  await ensureKitchenHoldPlan(db, date, "dinner");
  const result = await db.prepare(
    `SELECT slot_meal AS meal, COUNT(*) AS used
     FROM (${usedPlacesSql}) GROUP BY slot_meal`,
  ).bind(date, Math.floor(now.getTime() / 1000))
    .all<{ meal: MealType; used: number }>();
  const plans = await db.prepare(
    `SELECT slot_meal AS meal, ${dueHoldsExpression} AS held
     FROM food_meal_kitchen_holds WHERE slot_date = ?1`,
  ).bind(date, Math.floor(now.getTime() / 1000)).all<{ meal: MealType; held: number }>();
  const availability = (meal: MealType) => {
    const used = result.results.find((row: { meal: MealType; used: number }) => row.meal === meal)?.used ?? 0;
    // Kitchen holds only consume free places; never displace an existing order.
    const held = plans.results.find((row: { meal: MealType; held: number }) => row.meal === meal)?.held ?? 0;
    const kitchenHeld = Math.min(held, Math.max(0, SLOTS_PER_MEAL - used));
    return {
      capacity: SLOTS_PER_MEAL, remaining: Math.max(0, SLOTS_PER_MEAL - used - kitchenHeld),
      kitchenHeld, open: isOrderingOpen(date, meal, now),
    };
  };
  return { date, meals: { lunch: availability("lunch"), dinner: availability("dinner") } };
}

/** A single conditional SQL write arbitrates buyers of the last place. */
export async function reserveFoodSlot(
  db: SlotDatabase, key: string, date: string, meal: MealType, now = new Date(),
): Promise<boolean> {
  if (!isOrderingOpen(date, meal, now)) return false;
  await ensureKitchenHoldPlan(db, date, meal);
  const epoch = Math.floor(now.getTime() / 1000);
  const result = await db.prepare(
    `INSERT INTO food_slot_reservations
       (checkout_key, slot_date, slot_meal, expires_at, created_at)
     SELECT ?3, ?1, ?4, ?5, ?2
     WHERE (SELECT COUNT(*) FROM (${usedPlacesSql}) WHERE slot_meal = ?4)
       + ${dueKitchenHoldsSql} < ?6
     ON CONFLICT(checkout_key) DO NOTHING`,
  ).bind(date, epoch, key, meal, epoch + 300, SLOTS_PER_MEAL).run();
  return (result.meta?.changes ?? 0) === 1;
}

export async function attachFoodSlot(db: SlotDatabase, key: string, orderId: number): Promise<void> {
  // Never silently recycle a payable gateway order's place: a late payment
  // or retry must not become an eighth kitchen order.
  const result = await db.prepare(
    `UPDATE food_slot_reservations SET order_id = ?1, expires_at = NULL
     WHERE checkout_key = ?2`,
  ).bind(orderId, key).run();
  if ((result.meta?.changes ?? 0) !== 1) throw new Error("Could not attach the meal reservation.");
}

export async function pinFoodSlot(db: SlotDatabase, key: string): Promise<void> {
  const result = await db.prepare(
    `UPDATE food_slot_reservations SET expires_at = NULL
     WHERE checkout_key = ?1 AND expires_at > ?2`,
  ).bind(key, Math.floor(Date.now() / 1000)).run();
  if ((result.meta?.changes ?? 0) !== 1) throw new Error("Meal reservation expired. Please try again.");
}

export async function releaseUncreatedFoodSlot(db: SlotDatabase, key: string): Promise<void> {
  await db.prepare(
    "DELETE FROM food_slot_reservations WHERE checkout_key = ?1 AND order_id IS NULL",
  ).bind(key).run();
}
