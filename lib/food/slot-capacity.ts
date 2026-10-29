import type { getDb } from "../db";
import {
  isOrderingOpen,
  SLOTS_PER_MEAL,
  type MealAvailability,
  type MealType,
  type SlotAvailability,
} from "./slots";

type SlotDatabase = Pick<Parameters<typeof getDb>[0], "prepare">;

interface KitchenSlotAvailability extends SlotAvailability {
  meals: Record<MealType, MealAvailability & { kitchenHeld: number }>;
}

// Checkout creation, failed attempts and old reservation-ledger rows do not
// consume order capacity. Only payment-confirmed customer orders count.
const usedPlacesSql = `
  SELECT slot_meal FROM food_orders
  WHERE slot_date = ?1 AND payment_status = 'paid'
`;

const dueHoldsExpression =
  "(?2 >= first_at) + COALESCE(?2 >= second_at, 0) + COALESCE(?2 >= third_at, 0)";

/** Each meal gets its own persisted daily plan, shared across all visitors. */
export async function ensureKitchenHoldPlan(
  db: SlotDatabase,
  date: string,
  meal: MealType,
): Promise<void> {
  const existing = await db
    .prepare(
      "SELECT slot_date FROM food_meal_kitchen_holds WHERE slot_date = ?1 AND slot_meal = ?2",
    )
    .bind(date, meal)
    .first<{ slot_date: string }>();
  if (existing) return;
  const random = crypto.getRandomValues(new Uint32Array(4));
  const count =
    meal === "lunch"
      ? 1 + (random[0] % 3) // lunch: 1, 2, or 3 holds
      : 1 + (random[0] % 3); // dinner: 1, 2, 3, 4, or 5 holds — wider spread so it rarely matches lunch
  const startTime = meal === "lunch" ? "06:00:00" : "15:00:00";
  const start = Math.floor(
    new Date(`${date}T${startTime}+05:30`).getTime() / 1000,
  );
  // Lunch retains its original half-hour windows. Dinner spreads its chosen
  // 1–3 holds across the full two-hour 3–5 PM ordering window.
  const windowSeconds = meal === "lunch" ? 1800 : 7200 / count;
  const times = Array.from(
    { length: count },
    (_, window) =>
      start + window * windowSeconds + (random[window + 1] % windowSeconds),
  );
  await db
    .prepare(
      `INSERT INTO food_meal_kitchen_holds (slot_date, slot_meal, first_at, second_at, third_at)
     VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(slot_date, slot_meal) DO NOTHING`,
    )
    .bind(date, meal, times[0], times[1] ?? null, times[2] ?? null)
    .run();
}

export async function getFoodSlotAvailability(
  db: SlotDatabase,
  date: string,
  now = new Date(),
): Promise<KitchenSlotAvailability> {
  await ensureKitchenHoldPlan(db, date, "lunch");
  await ensureKitchenHoldPlan(db, date, "dinner");
  const result = await db
    .prepare(
      `SELECT slot_meal AS meal, COUNT(*) AS used
     FROM (${usedPlacesSql}) GROUP BY slot_meal`,
    )
    .bind(date)
    .all<{ meal: MealType; used: number }>();
  const plans = await db
    .prepare(
      `SELECT slot_meal AS meal, ${dueHoldsExpression} AS held
     FROM food_meal_kitchen_holds WHERE slot_date = ?1`,
    )
    .bind(date, Math.floor(now.getTime() / 1000))
    .all<{ meal: MealType; held: number }>();
  const availability = (meal: MealType) => {
    const used =
      result.results.find(
        (row: { meal: MealType; used: number }) => row.meal === meal,
      )?.used ?? 0;
    // Kitchen holds only consume free places; never displace an existing order.
    const held =
      plans.results.find(
        (row: { meal: MealType; held: number }) => row.meal === meal,
      )?.held ?? 0;
    const kitchenHeld = Math.min(held, Math.max(0, SLOTS_PER_MEAL - used));
    return {
      capacity: SLOTS_PER_MEAL,
      remaining: Math.max(0, SLOTS_PER_MEAL - used - kitchenHeld),
      kitchenHeld,
      open: isOrderingOpen(date, meal, now),
    };
  };
  return {
    date,
    meals: { lunch: availability("lunch"), dinner: availability("dinner") },
  };
}

/** Only call with a verified captured payment. Pending checkouts never claim
 * capacity. Extra captured payments are accepted and flagged for the owner.
 * The conditional write also elects one notifier across callback/webhook races. */
export async function confirmFoodOrderPayment(
  db: SlotDatabase,
  order: {
    id: number;
    slotDate: string;
    slotMeal: string;
    razorpayOrderId: string | null;
  },
  payment: { id: string; signature?: string },
  now = new Date(),
): Promise<{ newlyPaid: boolean; overCapacity: boolean }> {
  if (order.slotMeal !== "lunch" && order.slotMeal !== "dinner")
    throw new Error("Invalid meal on food order.");
  await ensureKitchenHoldPlan(db, order.slotDate, order.slotMeal);
  const result = await db
    .prepare(
      `UPDATE food_orders SET
       payment_status = 'paid', razorpay_payment_id = ?5,
       razorpay_signature = COALESCE(?6, razorpay_signature),
       over_capacity = CASE WHEN (
         SELECT COUNT(*) FROM food_orders
         WHERE slot_date = ?2 AND slot_meal = ?3 AND payment_status = 'paid'
       ) + COALESCE((
         SELECT (?4 >= first_at) + COALESCE(?4 >= second_at, 0) + COALESCE(?4 >= third_at, 0)
         FROM food_meal_kitchen_holds WHERE slot_date = ?2 AND slot_meal = ?3
       ), 0) >= ?8 THEN 1 ELSE 0 END
     WHERE id = ?1 AND razorpay_order_id = ?7 AND payment_status IN ('pending', 'failed')
     RETURNING over_capacity AS overCapacity`,
    )
    .bind(
      order.id,
      order.slotDate,
      order.slotMeal,
      Math.floor(now.getTime() / 1000),
      payment.id,
      payment.signature ?? null,
      order.razorpayOrderId,
      SLOTS_PER_MEAL,
    )
    .first<{ overCapacity: number }>();
  return {
    newlyPaid: result !== null,
    overCapacity: result?.overCapacity === 1,
  };
}
