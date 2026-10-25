import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  attachFoodSlot, ensureKitchenHoldPlan, getFoodSlotAvailability,
  pinFoodSlot, releaseUncreatedFoodSlot, reserveFoodSlot,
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
const buyers = await Promise.all(Array.from({ length: 40 }, (_, index) => reserveFoodSlot(db, `buyer-${index}`, date, "lunch", now)));
assert.equal(buyers.filter(Boolean).length, 7, "Only seven simultaneous buyers can claim lunch");
assert.equal((await getFoodSlotAvailability(db, date, now)).meals.lunch.remaining, 0);
assert.equal(await reserveFoodSlot(db, "dinner-buyer", date, "dinner", now), true, "Meals have independent capacity");
assert.equal(await reserveFoodSlot(db, "buyer-0", date, "lunch", now), false, "Duplicate key cannot consume another place");

const legacy = database();
noKitchenHolds(legacy, date);
for (let index = 1; index <= 6; index++) {
  legacy.sqlite.prepare("INSERT INTO food_orders VALUES (?, ?, 'lunch', ?, ?)").run(index, date, `old-${index}`, index % 2 ? "paid" : "failed");
}
assert.equal(await reserveFoodSlot(legacy, "new", date, "lunch", now), true);
legacy.sqlite.prepare("INSERT INTO food_orders VALUES (7, ?, 'lunch', 'new', 'pending')").run(date);
assert.equal((await getFoodSlotAvailability(legacy, date, now)).meals.lunch.remaining, 0, "Persisted order and matching reservation count only once");
await attachFoodSlot(legacy, "new", 7);
legacy.sqlite.prepare("DELETE FROM food_orders WHERE id = 7").run();
assert.equal((await getFoodSlotAvailability(legacy, date, now)).meals.lunch.remaining, 0, "Housekeeping does not free a payable reservation");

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
const heldBuyers = await Promise.all(Array.from({ length: 12 }, (_, index) => reserveFoodSlot(holds, `held-${index}`, date, "lunch", now)));
assert.equal(heldBuyers.filter(Boolean).length, 3, "Morning holds are enforced by the server");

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
const eveningBuyers = await Promise.all(Array.from({ length: 15 }, (_, index) => reserveFoodSlot(evening, `evening-${index}`, date, "dinner", eveningNow)));
assert.equal(eveningBuyers.filter(Boolean).length, 3, "Real dinner orders add to evening holds within the hard seven-slot cap");
assert.equal((await getFoodSlotAvailability(evening, date, eveningNow)).meals.dinner.remaining, 0);
assert.equal(await reserveFoodSlot(evening, "after-five", date, "dinner", new Date(`${date}T17:00:00+05:30`)), false);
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

const failure = database();
noKitchenHolds(failure, date);
assert.equal(await reserveFoodSlot(failure, "failed-create", date, "lunch", now), true);
await releaseUncreatedFoodSlot(failure, "failed-create");
assert.equal((await getFoodSlotAvailability(failure, date, now)).meals.lunch.remaining, 7);
await reserveFoodSlot(failure, "expires", date, "lunch", now);
assert.equal((await getFoodSlotAvailability(failure, date, new Date(now.getTime() + 300_000))).meals.lunch.remaining, 7, "Unfinished preparation holds expire");
failure.sqlite.prepare("UPDATE food_slot_reservations SET expires_at = ? WHERE checkout_key = 'expires'").run(Math.floor(Date.now() / 1000) - 1);
await assert.rejects(() => pinFoodSlot(failure, "expires"), /expired/, "An expired hold cannot become a payable checkout");
failure.sqlite.prepare("UPDATE food_slot_reservations SET expires_at = ? WHERE checkout_key = 'expires'").run(Math.floor(Date.now() / 1000) + 60);
await pinFoodSlot(failure, "expires");
await attachFoodSlot(failure, "expires", 99);
await releaseUncreatedFoodSlot(failure, "expires");
assert.equal((await getFoodSlotAvailability(failure, date, now)).meals.lunch.remaining, 6, "Linked payable holds cannot be released by error cleanup");

assert.equal(todayStr(new Date("2026-10-23T18:30:00Z")), "2026-10-24", "India date rolls over independently of host time zone");
assert.equal(isOrderingOpen(date, "lunch", new Date(`${date}T09:59:59+05:30`)), true);
assert.equal(isOrderingOpen(date, "lunch", new Date(`${date}T10:00:00+05:30`)), false);
assert.equal(isOrderingOpen(date, "dinner", new Date(`${date}T17:00:00+05:30`)), false);
assert.equal(await reserveFoodSlot(db, "closed", date, "lunch", new Date(`${date}T10:00:00+05:30`)), false);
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

console.log("PASS: capacity races, legacy migration, independent morning/evening hold schedules, evening capacity, payment reservations, India cutoffs, validation and retry identity.");
