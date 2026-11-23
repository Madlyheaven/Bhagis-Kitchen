import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { cleanupStalePendingOrders } from "../worker/pending-order-cleanup.ts";

class TestStatement {
  constructor(database, query, values = []) {
    this.database = database;
    this.query = query;
    this.values = values;
  }

  bind(...values) {
    return new TestStatement(this.database, this.query, values);
  }

  run() {
    const result = this.database.prepare(this.query).run(...this.values);
    return { success: true, meta: { changes: Number(result.changes) } };
  }
}

class TestDatabase {
  sqlite = new DatabaseSync(":memory:");

  prepare(query) {
    return new TestStatement(this.sqlite, query);
  }

  async batch(statements) {
    this.sqlite.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map((statement) => statement.run());
      this.sqlite.exec("COMMIT");
      return results;
    } catch (error) {
      this.sqlite.exec("ROLLBACK");
      throw error;
    }
  }
}

const db = new TestDatabase();
db.sqlite.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    payment_status TEXT NOT NULL,
    status TEXT NOT NULL,
    fulfillment_status TEXT NOT NULL,
    razorpay_payment_id TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE order_items (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE
  );
  CREATE TABLE order_status_history (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE
  );
  CREATE TABLE food_orders (
    id INTEGER PRIMARY KEY,
    payment_status TEXT NOT NULL,
    fulfillment_status TEXT NOT NULL,
    razorpay_payment_id TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE shelf_firstbuy_claims (
    normalized_phone TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    order_id INTEGER,
    released_at INTEGER,
    release_reason TEXT
  );
  CREATE TABLE promotion_coupons (
    id INTEGER PRIMARY KEY,
    store TEXT NOT NULL,
    reward_type TEXT NOT NULL,
    status TEXT NOT NULL,
    reservation_token TEXT,
    reserved_order_id INTEGER,
    reserved_at INTEGER
  );
  CREATE TABLE food_reward_coupons (
    id INTEGER PRIMARY KEY,
    reservation_token TEXT,
    reserved_order_id INTEGER,
    reserved_at INTEGER
  );
  CREATE TABLE promotion_review_flags (
    id INTEGER PRIMARY KEY,
    store TEXT NOT NULL,
    order_id INTEGER NOT NULL
  );
  CREATE TABLE promotion_audit_log (
    id INTEGER PRIMARY KEY,
    store TEXT NOT NULL,
    order_id INTEGER
  );
  CREATE TABLE checkout_idempotency (
    idempotency_key TEXT PRIMARY KEY,
    store TEXT NOT NULL,
    order_id INTEGER
  );
`);

const nowMs = Date.UTC(2026, 9, 10, 21, 30, 0);
const nowSeconds = Math.floor(nowMs / 1000);
const eightDaysAgo = nowSeconds - (8 * 24 * 60 * 60);
const oneDayAgo = nowSeconds - (24 * 60 * 60);

const insertOrder = db.sqlite.prepare(
  "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)",
);
insertOrder.run(1, "pending", "pending", "upcoming", null, eightDaysAgo);
insertOrder.run(2, "paid", "confirmed", "upcoming", "pay_paid", eightDaysAgo);
insertOrder.run(3, "pending", "pending", "upcoming", null, oneDayAgo);
insertOrder.run(4, "pending", "pending", "upcoming", "pay_safety", eightDaysAgo);
insertOrder.run(5, "pending", "confirmed", "upcoming", null, eightDaysAgo);
insertOrder.run(6, "pending", "pending", "upcoming", null, eightDaysAgo);
db.sqlite.exec(`
  INSERT INTO order_items VALUES (1, 1);
  INSERT INTO order_status_history VALUES (1, 1);
  INSERT INTO shelf_firstbuy_claims VALUES ('+919000000001', 'RESERVED', 1, NULL, NULL);
  INSERT INTO promotion_review_flags VALUES (1, 'shelf', 1);
  INSERT INTO promotion_audit_log VALUES (1, 'shelf', 1);
  INSERT INTO checkout_idempotency VALUES ('shelf-stale', 'shelf', 1);
  INSERT INTO checkout_idempotency VALUES ('shelf-recent', 'shelf', 3);
  INSERT INTO checkout_idempotency VALUES ('shelf-gift', 'shelf', 6);
  INSERT INTO promotion_coupons VALUES (2, 'shelf', 'FREE_SHELF_ITEM', 'ACTIVE', 'gift-token', 6, ${eightDaysAgo});
`);

const insertFoodOrder = db.sqlite.prepare(
  "INSERT INTO food_orders VALUES (?, ?, ?, ?, ?)",
);
insertFoodOrder.run(11, "pending", "upcoming", null, eightDaysAgo);
insertFoodOrder.run(12, "paid", "upcoming", "pay_food_paid", eightDaysAgo);
insertFoodOrder.run(13, "pending", "upcoming", null, oneDayAgo);
insertFoodOrder.run(14, "pending", "done", null, eightDaysAgo);
insertFoodOrder.run(15, "pending", "upcoming", "pay_food_safety", eightDaysAgo);
db.sqlite.exec(`
  INSERT INTO promotion_coupons VALUES (1, 'food', 'NEXT_ORDER', 'ACTIVE', 'promo-token', 11, ${eightDaysAgo});
  INSERT INTO food_reward_coupons VALUES (1, 'legacy-token', 11, ${eightDaysAgo});
  INSERT INTO promotion_review_flags VALUES (2, 'food', 11);
  INSERT INTO promotion_audit_log VALUES (2, 'food', 11);
  INSERT INTO checkout_idempotency VALUES ('food-stale', 'food', 11);
  INSERT INTO checkout_idempotency VALUES ('food-recent', 'food', 13);
`);

const summary = await cleanupStalePendingOrders(db, nowMs);

assert.equal(summary.shelf.ordersDeleted, 1);
assert.equal(summary.shelf.firstBuyClaimsReleased, 1);
assert.equal(summary.food.ordersDeleted, 1);
assert.equal(summary.food.promotionReservationsReleased, 1);
assert.equal(summary.food.legacyReservationsReleased, 1);

assert.deepEqual(
  db.sqlite.prepare("SELECT id FROM orders ORDER BY id").all().map((row) => row.id),
  [2, 3, 4, 5, 6],
  "Only an old, untouched Shelf pending order should be deleted",
);
assert.deepEqual(
  db.sqlite.prepare("SELECT id FROM food_orders ORDER BY id").all().map((row) => row.id),
  [12, 13, 14, 15],
  "Only an old, untouched food pending order should be deleted",
);
assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS count FROM order_items").get().count, 0);
assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS count FROM order_status_history").get().count, 0);

const firstBuy = db.sqlite.prepare(
  "SELECT status, order_id, released_at FROM shelf_firstbuy_claims",
).get();
assert.deepEqual({ ...firstBuy }, {
  status: "RELEASED",
  order_id: null,
  released_at: nowSeconds,
});

const promotion = db.sqlite.prepare(
  "SELECT status, reservation_token, reserved_order_id, reserved_at FROM promotion_coupons WHERE store = 'food'",
).get();
assert.deepEqual({ ...promotion }, {
  status: "ACTIVE",
  reservation_token: null,
  reserved_order_id: null,
  reserved_at: null,
});
assert.equal(
  db.sqlite.prepare("SELECT reserved_order_id FROM promotion_coupons WHERE store = 'shelf'").get().reserved_order_id,
  6,
);

const legacy = db.sqlite.prepare(
  "SELECT reservation_token, reserved_order_id, reserved_at FROM food_reward_coupons",
).get();
assert.deepEqual({ ...legacy }, {
  reservation_token: null,
  reserved_order_id: null,
  reserved_at: null,
});

assert.deepEqual(
  db.sqlite
    .prepare("SELECT idempotency_key FROM checkout_idempotency ORDER BY idempotency_key")
    .all()
    .map((row) => ({ ...row })),
  [{ idempotency_key: "food-recent" }, { idempotency_key: "shelf-gift" }, { idempotency_key: "shelf-recent" }],
);
assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS count FROM promotion_review_flags").get().count, 0);
assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS count FROM promotion_audit_log").get().count, 0);

console.log("Pending-order cleanup test passed.");
