import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  confirmFoodOrderPayment, ensureKitchenHoldPlan, getFoodSlotAvailability,
} from "../lib/food/slot-capacity.ts";
import {
  getAvailableDates, getCountdown, isBookableDate, isOrderingOpen, todayStr, toPublicSlotAvailability,
} from "../lib/food/slots.ts";
import { getFoodCheckoutIssues } from "../features/food-checkout/validation.ts";
import { clearFoodCheckoutAttempt, getFoodCheckoutAttempt } from "../lib/food/checkout-attempt.ts";

class Statement {
  constructor(db, sql, values = []) { this.db = db; this.sql = sql; this.values = values; }
  bind(...values) { return new Statement(this.db, this.sql, values); }
  execute(method) {
    const ordered = [];
    const numbered = /\?\d+/.test(this.sql);
    const sql = this.sql.replace(/\?(\d+)/g, (_, number) => { ordered.push(this.values[Number(number) - 1]); return "?"; });
    const stmt = this.db.prepare(sql);
    return stmt[method](...(numbered ? ordered : this.values));
  }
  async run() { const result = this.execute("run"); return { meta: { changes: Number(result.changes) } }; }
  async first() { return this.execute("get") ?? null; }
  async all() { return { results: this.execute("all") }; }
}
function database(legacyPlan = null) {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE food_orders (
    id INTEGER PRIMARY KEY, slot_date TEXT, slot_meal TEXT,
    idempotency_key TEXT, payment_status TEXT
  )`);
  sqlite.exec(readFileSync(new URL("../drizzle/migrations/0013_food_slot_capacity.sql", import.meta.url), "utf8"));
  if (legacyPlan) sqlite.prepare("INSERT INTO food_kitchen_holds VALUES (?, ?, ?, ?)").run(...legacyPlan);
  sqlite.exec(readFileSync(new URL("../drizzle/migrations/0014_food_meal_kitchen_holds.sql", import.meta.url), "utf8"));
  return { sqlite, prepare(sql) { return new Statement(sqlite, sql); } };
}
function noKitchenHolds(db, date) {
  const tomorrow = Math.floor(new Date(`${date}T23:59:59+05:30`).getTime() / 1000);
  for (const meal of ["lunch", "dinner"]) {
    db.sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, ?, ?, NULL, NULL)").run(date, meal, tomorrow);
  }
}

const now = new Date("2026-10-23T07:40:00+05:30");
const date = todayStr(now);
const db = database();
noKitchenHolds(db, date);
for (let index = 1; index <= 40; index++) {
  db.sqlite.prepare("INSERT INTO food_orders VALUES (?, ?, 'lunch', ?, ?)").run(index, date, `buyer-${index}`, index % 2 ? "pending" : "failed");
  db.sqlite.prepare("INSERT INTO food_slot_reservations VALUES (?, ?, 'lunch', ?, NULL, 0)").run(`buyer-${index}`, date, index);
}
assert.equal((await getFoodSlotAvailability(db, date, now)).meals.lunch.remaining, 7, "Pending, failed and legacy pinned checkouts never fill order slots");
db.sqlite.prepare("UPDATE food_orders SET payment_status = 'paid' WHERE id <= 7").run();
assert.equal((await getFoodSlotAvailability(db, date, now)).meals.lunch.remaining, 0);
assert.equal((await getFoodSlotAvailability(db, date, now)).meals.dinner.remaining, 7, "Meals have independent capacity");

const legacy = database();
noKitchenHolds(legacy, date);
for (let index = 1; index <= 6; index++) {
  legacy.sqlite.prepare("INSERT INTO food_orders VALUES (?, ?, 'lunch', ?, ?)").run(index, date, `old-${index}`, index % 2 ? "paid" : "failed");
}
legacy.sqlite.prepare("INSERT INTO food_orders VALUES (7, ?, 'lunch', 'new', 'pending')").run(date);
assert.equal((await getFoodSlotAvailability(legacy, date, now)).meals.lunch.remaining, 4, "Only the three confirmed payments reduce availability");
legacy.sqlite.prepare("DELETE FROM food_orders WHERE id = 7").run();
assert.equal((await getFoodSlotAvailability(legacy, date, now)).meals.lunch.remaining, 4, "Removing unpaid checkout records has no effect on availability");

const holds = database();
const epoch = (time) => Math.floor(new Date(`${date}T${time}+05:30`).getTime() / 1000);
holds.sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, 'lunch', ?, ?, ?)").run(date, epoch("06:12:00"), epoch("06:47:00"), epoch("07:22:00"));
for (const [time, held] of [["05:59:59", 0], ["06:12:00", 1], ["06:47:00", 2], ["07:22:00", 3]]) {
  const value = await getFoodSlotAvailability(holds, date, new Date(`${date}T${time}+05:30`));
  assert.equal(value.meals.lunch.kitchenHeld, held);
  assert.equal(value.meals.dinner.kitchenHeld, 0, "Morning holds do not touch dinner");
  assert.equal(value.meals.dinner.remaining, 7);
}
holds.sqlite.prepare("INSERT INTO food_orders VALUES (1, ?, 'lunch', 'real', 'paid')").run(date);
const afterRealOrder = (await getFoodSlotAvailability(holds, date, now)).meals.lunch;
assert.equal(afterRealOrder.kitchenHeld, 3);
assert.equal(afterRealOrder.remaining, 3, "At 7:40 three kitchen holds plus one real order leave three places");
const publicAvailability = toPublicSlotAvailability(await getFoodSlotAvailability(holds, date, now));
assert.deepEqual(Object.keys(publicAvailability.meals.lunch).sort(), ["capacity", "open", "remaining"]);
assert.equal(publicAvailability.meals.lunch.remaining, 3);
assert.equal(publicAvailability.meals.lunch.capacity - publicAvailability.meals.lunch.remaining, 4, "Customer count combines all reserved capacity");
assert.ok(!JSON.stringify(publicAvailability).includes("kitchenHeld"), "Public availability never identifies kitchen-held slots");
holds.sqlite.prepare("INSERT INTO food_orders VALUES (2, ?, 'lunch', 'waiting', 'pending')").run(date);
assert.equal((await getFoodSlotAvailability(holds, date, now)).meals.lunch.remaining, 3, "A pending payment does not add to the scheduled holds or paid orders");
holds.sqlite.prepare("UPDATE food_orders SET payment_status = 'paid' WHERE id = 2").run();
assert.equal((await getFoodSlotAvailability(holds, date, now)).meals.lunch.remaining, 2, "A successful payment fills exactly one order slot");

const early = database();
early.sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, 'lunch', ?, ?, ?)").run(date, epoch("06:12:00"), epoch("06:47:00"), epoch("07:22:00"));
for (let index = 1; index <= 6; index++) early.sqlite.prepare("INSERT INTO food_orders VALUES (?, ?, 'lunch', ?, 'paid')").run(index, date, `early-${index}`);
const preserved = (await getFoodSlotAvailability(early, date, now)).meals.lunch;
assert.equal(preserved.kitchenHeld, 1, "Kitchen holds cannot displace existing customers");
assert.equal(preserved.remaining, 0);

const randomness = database();
for (let day = 1; day <= 90; day++) {
  const dayDate = new Date(Date.UTC(2026, 10, day)).toISOString().slice(0, 10);
  for (const meal of ["lunch", "dinner"]) {
    await ensureKitchenHoldPlan(randomness, dayDate, meal);
    const select = randomness.sqlite.prepare("SELECT * FROM food_meal_kitchen_holds WHERE slot_date = ? AND slot_meal = ?");
    const original = select.get(dayDate, meal);
    await ensureKitchenHoldPlan(randomness, dayDate, meal);
    assert.deepEqual(select.get(dayDate, meal), original, "Visitors and refreshes share a persistent meal plan");
    const times = [original.first_at, original.second_at, original.third_at].filter((value) => value !== null);
    assert.ok(times.length >= 1 && times.length <= 3);
    if (original.third_at !== null) assert.notEqual(original.second_at, null);
    const base = Math.floor(new Date(`${dayDate}T${meal === "lunch" ? "06:00:00" : "15:00:00"}+05:30`).getTime() / 1000);
    const windowSeconds = meal === "lunch" ? 1800 : 7200 / times.length;
    times.forEach((time, index) => {
      assert.ok(time >= base + index * windowSeconds && time < base + (index + 1) * windowSeconds);
      assert.ok(time < base + (meal === "lunch" ? 5400 : 7200));
    });
  }
}

const evening = database();
evening.sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, 'lunch', ?, NULL, NULL)").run(date, epoch("06:12:00"));
evening.sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, 'dinner', ?, ?, ?)").run(date, epoch("15:10:00"), epoch("16:05:00"), epoch("16:50:00"));
for (const [time, held] of [["14:59:59", 0], ["15:09:59", 0], ["15:10:00", 1], ["16:05:00", 2], ["16:50:00", 3]]) {
  const value = await getFoodSlotAvailability(evening, date, new Date(`${date}T${time}+05:30`));
  assert.equal(value.meals.dinner.kitchenHeld, held);
  assert.equal(value.meals.dinner.remaining, 7 - held);
  assert.equal(value.meals.lunch.kitchenHeld, 1, "Dinner has its own count and cannot alter lunch holds");
}
const eveningNow = new Date(`${date}T16:50:00+05:30`);
evening.sqlite.prepare("INSERT INTO food_orders VALUES (1, ?, 'dinner', 'real-dinner', 'paid')").run(date);
assert.equal((await getFoodSlotAvailability(evening, date, eveningNow)).meals.dinner.remaining, 3);
evening.sqlite.prepare("INSERT INTO food_orders VALUES (2, ?, 'dinner', 'pending-dinner', 'pending')").run(date);
assert.equal((await getFoodSlotAvailability(evening, date, eveningNow)).meals.dinner.remaining, 3, "Evening checkouts also wait for payment confirmation");
assert.equal((await getFoodSlotAvailability(evening, date, new Date(`${date}T17:00:00+05:30`))).meals.dinner.open, false);
evening.sqlite.prepare("DELETE FROM food_orders WHERE id = 2").run();
assert.equal(evening.sqlite.prepare("SELECT COUNT(*) AS count FROM food_orders").get().count, 1, "Kitchen holds never become admin order records");

const migrated = database([date, epoch("06:12:00"), epoch("06:47:00"), null]);
const copiedPlan = migrated.sqlite.prepare("SELECT * FROM food_meal_kitchen_holds WHERE slot_date = ? AND slot_meal = 'lunch'").get(date);
assert.equal(copiedPlan.first_at, epoch("06:12:00"));
assert.equal(copiedPlan.second_at, epoch("06:47:00"));
assert.equal(copiedPlan.third_at, null);
assert.equal(migrated.sqlite.prepare("SELECT COUNT(*) AS count FROM food_meal_kitchen_holds WHERE slot_meal = 'dinner'").get().count, 0, "The migration never copies morning times into dinner");
const migratedAvailability = await getFoodSlotAvailability(migrated, date, now);
assert.equal(migratedAvailability.meals.lunch.kitchenHeld, 2);
assert.equal(migratedAvailability.meals.dinner.kitchenHeld, 0);

assert.equal(todayStr(new Date("2026-10-23T18:30:00Z")), "2026-10-24", "India date rolls over independently of host time zone");
assert.equal(isOrderingOpen(date, "lunch", new Date(`${date}T09:59:59+05:30`)), true);
assert.equal(isOrderingOpen(date, "lunch", new Date(`${date}T10:00:00+05:30`)), false);
assert.equal(isOrderingOpen(date, "dinner", new Date(`${date}T17:00:00+05:30`)), false);
assert.equal(isBookableDate("2026-02-30", new Date("2026-02-01")), false);
assert.equal(isBookableDate("2026-10-22", now), false);
assert.equal(isBookableDate("2026-11-21", now), true);
assert.equal(isBookableDate("2026-11-22", now), false);
assert.equal(getAvailableDates(now).length, 30);
assert.deepEqual(getCountdown("lunch", new Date(`${date}T09:59:59+05:30`)), { hours: 0, minutes: 0, seconds: 1, closed: false });

const incomplete = { slotSelected: false, deliveryConfirmed: false, name: " ", phone: "123" };
assert.deepEqual(getFoodCheckoutIssues(incomplete).map((issue) => issue.field), ["slot", "delivery", "name", "phone"]);
const complete = { slotSelected: true, deliveryConfirmed: true, name: "Customer", phone: "9000000000" };
assert.deepEqual(getFoodCheckoutIssues(complete), []);
for (const [field, value, expected] of [["slotSelected", false, "slot"], ["deliveryConfirmed", false, "delivery"], ["name", " ", "name"], ["phone", "123", "phone"]]) {
  assert.equal(getFoodCheckoutIssues({ ...complete, [field]: value })[0].field, expected);
}
const storage = new Map();
globalThis.window = { localStorage: {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key),
} };
const key = await getFoodCheckoutAttempt({ date, meal: "lunch", total: 500 });
assert.equal(await getFoodCheckoutAttempt({ date, meal: "lunch", total: 500 }), key, "Unchanged retry reuses its checkout");
assert.notEqual(await getFoodCheckoutAttempt({ date, meal: "dinner", total: 500 }), key, "Changed details get a new reference");
for (const value of storage.values()) assert.deepEqual(Object.keys(JSON.parse(value)).sort(), ["hash", "key"], "Only a hash and opaque key are stored");
clearFoodCheckoutAttempt();
assert.equal(storage.size, 0);

function paymentDatabase() {
  const value = database();
  value.sqlite.exec("ALTER TABLE food_orders ADD COLUMN razorpay_order_id TEXT; ALTER TABLE food_orders ADD COLUMN razorpay_payment_id TEXT; ALTER TABLE food_orders ADD COLUMN razorpay_signature TEXT;");
  value.sqlite.exec(readFileSync(new URL("../drizzle/migrations/0015_food_paid_capacity_alert.sql", import.meta.url), "utf8"));
  return value;
}
function pendingOrder(db, id, meal = "lunch") {
  db.sqlite.prepare("INSERT INTO food_orders (id, slot_date, slot_meal, idempotency_key, payment_status, razorpay_order_id) VALUES (?, ?, ?, ?, 'pending', ?)")
    .run(id, date, meal, `checkout-${id}`, `order-${id}`);
  return { id, slotDate: date, slotMeal: meal, razorpayOrderId: `order-${id}` };
}
const paidRace = paymentDatabase();
noKitchenHolds(paidRace, date);
const pendingOrders = Array.from({ length: 12 }, (_, index) => pendingOrder(paidRace, index + 1));
assert.equal((await getFoodSlotAvailability(paidRace, date, now)).meals.lunch.remaining, 7);
const confirmations = await Promise.all(pendingOrders.map(order => confirmFoodOrderPayment(paidRace, order, { id: `pay-${order.id}` }, now)));
assert.equal(confirmations.filter(result => result.newlyPaid).length, 12, "Every captured payment is accepted, including simultaneous overflow");
assert.equal(confirmations.filter(result => result.overCapacity).length, 5, "Only payments beyond the first seven get an owner alert");
assert.equal(paidRace.sqlite.prepare("SELECT COUNT(*) AS n FROM food_orders WHERE payment_status = 'paid'").get().n, 12);
assert.equal((await getFoodSlotAvailability(paidRace, date, now)).meals.lunch.remaining, 0, "Availability stops at zero even when extra paid orders are accepted");
const dinnerOrder = pendingOrder(paidRace, 13, "dinner");
const duplicateConfirmations = await Promise.all(Array.from({ length: 10 }, () => confirmFoodOrderPayment(paidRace, dinnerOrder, { id: "pay-dinner" }, now)));
assert.equal(duplicateConfirmations.filter(result => result.newlyPaid).length, 1, "Callback and webhook races elect exactly one notifier");
assert.equal(duplicateConfirmations.some(result => result.overCapacity), false, "Lunch overflow does not flag an independent dinner payment");
assert.equal((await getFoodSlotAvailability(paidRace, date, now)).meals.dinner.remaining, 6);
await confirmFoodOrderPayment(paidRace, pendingOrders[11], { id: "pay-12" }, now);
assert.equal(paidRace.sqlite.prepare("SELECT over_capacity FROM food_orders WHERE id = 12").get().over_capacity, 1, "Replay never loses the extra-order flag");

const plannedRace = paymentDatabase();
plannedRace.sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, 'lunch', ?, ?, ?)").run(date, epoch("06:12:00"), epoch("06:47:00"), epoch("07:22:00"));
for (let id = 1; id <= 5; id++) {
  const order = pendingOrder(plannedRace, id);
  const result = await confirmFoodOrderPayment(plannedRace, order, { id: `held-pay-${id}` }, now);
  assert.equal(result.overCapacity, id === 5, "The extra paid order is flagged when scheduled capacity was already full");
}
assert.equal((await getFoodSlotAvailability(plannedRace, date, now)).meals.lunch.remaining, 0);
assert.equal(plannedRace.sqlite.prepare("SELECT COUNT(*) AS n FROM food_orders WHERE payment_status = 'paid'").get().n, 5, "Scheduled holds never discard a captured payment");

console.log("PASS: paid-only availability, abandoned checkout exclusion, concurrent extra payments accepted and flagged, duplicate callback/webhook election, independent hold schedules, India cutoffs, validation and retry identity.");
