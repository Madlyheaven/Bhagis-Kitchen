import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { onRequestPost as createOrder } from "../functions/api/food-orders/create.ts";
import { onRequestPost as verifyPayment } from "../functions/api/food-orders/verify.ts";
import { onRequestPost as receiveWebhook } from "../functions/api/webhooks/razorpay.ts";
import { onRequestGet as getAvailability } from "../functions/api/food-orders/availability.ts";
import { onRequestGet as getAdminOrders } from "../functions/api/admin/food-orders.ts";
import { foodMenu } from "../data/food-menu.ts";
import { todayStr } from "../lib/food/slots.ts";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "../lib/security.ts";

// Execute the real endpoints against SQLite and every SQL migration. Network
// access is replaced completely: no live payments or owner messages are sent.
class Statement {
  constructor(db, sql, values = []) { this.db = db; this.sql = sql; this.values = values; }
  bind(...values) { return new Statement(this.db, this.sql, values); }
  statement() {
    const numbered = /\?\d+/.test(this.sql);
    const ordered = [];
    const sql = this.sql.replace(/\?(\d+)/g, (_, number) => { ordered.push(this.values[Number(number) - 1]); return "?"; });
    return { stmt: this.db.prepare(sql), values: numbered ? ordered : this.values };
  }
  async run() { const { stmt, values } = this.statement(); const result = stmt.run(...values); return { success: true, meta: { changes: Number(result.changes) } }; }
  async all() { const { stmt, values } = this.statement(); return { results: stmt.all(...values), success: true, meta: {} }; }
  async raw() { const { stmt, values } = this.statement(); stmt.setReturnArrays(true); return stmt.all(...values); }
  async first() { const { stmt, values } = this.statement(); return stmt.get(...values) ?? null; }
}
const sqlite = new DatabaseSync(":memory:");
const migrations = new URL("../drizzle/migrations/", import.meta.url);
for (const file of readdirSync(migrations).filter(file => file.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(file, migrations), "utf8"));
const d1 = { prepare: sql => new Statement(sqlite, sql) };
const env = {
  DB: d1, RAZORPAY_KEY_ID: "test-only", RAZORPAY_KEY_SECRET: "test-only",
  NEXT_PUBLIC_RAZORPAY_KEY_ID: "test-only", RAZORPAY_WEBHOOK_SECRET: "webhook-test-only",
  ADMIN_TOKEN: "admin-test-only", TELEGRAM_BOT_TOKEN: "telegram-test-only", TELEGRAM_CHAT_ID: "owner-test-only",
};
const tasks = [];
const context = request => ({ request, env, waitUntil: task => tasks.push(task) });
const drain = async () => { await Promise.all(tasks.splice(0)); };
const post = (url, body) => new Request(`https://test.invalid${url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const notifications = [];
const payments = new Map();
let gatewayOrders = 0;
let gatewayUnavailable = false;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (url === "https://api.razorpay.com/v1/orders") {
    if (gatewayUnavailable) throw new Error("Simulated gateway outage");
    gatewayOrders++;
    return Response.json({ id: `order_test_${gatewayOrders}`, amount: JSON.parse(options.body).amount, currency: "INR" });
  }
  if (String(url).startsWith("https://api.razorpay.com/v1/payments/")) {
    assert.equal(options.method ?? "GET", "GET", "These endpoints never refund or capture payments");
    const payment = payments.get(String(url).split("/").at(-1));
    assert.ok(payment, `Unexpected payment fetch: ${url}`);
    return Response.json(payment);
  }
  if (url === "https://api.telegram.org/bottelegram-test-only/sendMessage") {
    notifications.push(JSON.parse(options.body).text);
    return Response.json({ ok: true });
  }
  throw new Error(`Unexpected network call: ${url}`);
};
const date = todayStr(new Date(Date.now() + 86_400_000));
const dish = foodMenu.find(item => !item.kgOnly && !item.variants?.length && item.price > 0 && item.category !== "Combos");
assert.ok(dish);
const payload = {
  customer: { name: " Test Customer ", phone: "9000000000" },
  items: [{ id: dish.id, name: dish.name, price: dish.price, quantity: 1 }],
  slot: { date, meal: "lunch", dateLabel: "Tomorrow" }, delivery: { mode: "pickup" }, paymentOption: "full",
};
const create = async (changes = {}) => {
  const response = await createOrder(context(post("/api/food-orders/create", { ...payload, idempotencyKey: crypto.randomUUID(), ...changes })));
  return { status: response.status, body: await response.json() };
};
const availability = async (day = date) => {
  const response = await getAvailability(context(new Request(`https://test.invalid/api/food-orders/availability?date=${day}`)));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const data = await response.json();
  assert.deepEqual(Object.keys(data.meals.lunch).sort(), ["capacity", "open", "remaining"]);
  return data;
};
const adminToken = await createAdminSessionToken(env.ADMIN_TOKEN);
const admin = async () => {
  const response = await getAdminOrders(context(new Request("https://test.invalid/api/admin/food-orders", { headers: { Cookie: `${ADMIN_SESSION_COOKIE}=${adminToken}` } })));
  assert.equal(response.status, 200);
  return response.json();
};
function paymentFor(order, changes = {}) {
  return { id: `pay_test_${order.orderId}`, order_id: order.razorpayOrderId, amount: order.amount, currency: "INR", status: "captured", captured: true, ...changes };
}
async function verify(order, payment, changes = {}) {
  payments.set(payment.id, payment);
  const response = await verifyPayment(context(post("/api/food-orders/verify", {
    orderId: order.orderId, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id,
    razorpaySignature: createHmac("sha256", env.RAZORPAY_KEY_SECRET).update(`${order.razorpayOrderId}|${payment.id}`).digest("hex"), ...changes,
  })));
  return { status: response.status, body: await response.json() };
}
async function webhook(event, payment) {
  const rawBody = JSON.stringify({ event, payload: { payment: { entity: payment } } });
  return receiveWebhook(context(new Request("https://test.invalid/api/webhooks/razorpay", {
    method: "POST", body: rawBody, headers: { "x-razorpay-signature": createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex") },
  })));
}

try {
  const checkouts = [];
  for (let index = 0; index < 10; index++) {
    const result = await create();
    assert.equal(result.status, 200, JSON.stringify(result.body));
    checkouts.push(result.body);
  }
  assert.equal((await availability()).meals.lunch.remaining, 7, "Ten opened checkouts do not fill any order slots");
  assert.equal((await admin()).total, 0, "Unpaid checkouts never reach the admin dashboard");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM food_slot_reservations").get().n, 0, "New checkouts never create capacity holds");
  const first = checkouts[0];
  sqlite.prepare("INSERT INTO food_slot_reservations (checkout_key, slot_date, slot_meal, order_id) VALUES ('old-pinned-checkout', ?, 'lunch', ?)").run(date, first.orderId);
  assert.equal((await availability()).meals.lunch.remaining, 7, "Old payable reservation rows are ignored too");
  const authorized = await verify(first, paymentFor(first, { status: "authorized", captured: false }));
  assert.equal(authorized.status, 202);
  assert.equal(authorized.body.code, "PAYMENT_PENDING");
  assert.equal((await availability()).meals.lunch.remaining, 7);
  assert.equal((await verify(first, paymentFor(first), { razorpaySignature: "bad-signature" })).status, 400);
  assert.equal((await verify(first, paymentFor(first, { amount: first.amount + 100 }))).status, 400);
  assert.equal((await verify(first, paymentFor(first, { order_id: "another-order" }))).status, 400);
  assert.equal((await verify(first, paymentFor(first, { currency: "USD" }))).status, 400);
  assert.equal(notifications.length, 0, "Unconfirmed or mismatched payments never notify the owner");
  assert.equal((await verify(first, paymentFor(first))).status, 200);
  await drain();
  assert.equal((await availability()).meals.lunch.remaining, 6);
  assert.equal(notifications.length, 1);
  assert.equal((await verify(first, paymentFor(first))).status, 200);
  await drain();
  assert.equal(notifications.length, 1, "A checkout verification replay does not notify twice");

  for (const order of checkouts.slice(1)) {
    const payment = paymentFor(order);
    const results = await Promise.all([verify(order, payment), webhook("payment.captured", payment)]);
    assert.equal(results[0].status, 200);
    assert.equal(results[1].status, 200);
    await drain();
  }
  const paidAdmin = await admin();
  assert.equal(paidAdmin.total, 10, "Extra confirmed payments are accepted as real admin orders");
  assert.equal(paidAdmin.orders.filter(order => order.overCapacity).length, 3);
  assert.equal(notifications.length, 10, "Each callback/webhook pair produces one order notification");
  assert.equal(notifications.filter(message => message.includes("EXTRA PAID ORDER")).length, 3, "Each extra payment gets a prominent owner warning");
  assert.equal((await availability()).meals.lunch.remaining, 0);
  assert.equal((await availability()).meals.dinner.remaining, 7);
  assert.equal((await create()).status, 409, "New checkouts stop once the paid meal is full");
  assert.equal(gatewayOrders, 10, "Sold-out attempts never create another gateway order");
  await webhook("payment.failed", paymentFor(first, { status: "failed", captured: false }));
  assert.equal(sqlite.prepare("SELECT payment_status FROM food_orders WHERE id = ?").get(first.orderId).payment_status, "paid", "A delayed failure cannot downgrade a successful payment");

  const plannedDate = todayStr(new Date(Date.now() + 2 * 86_400_000));
  const past = Math.floor(Date.now() / 1000) - 60;
  sqlite.prepare("INSERT INTO food_meal_kitchen_holds VALUES (?, 'lunch', ?, ?, ?)").run(plannedDate, past, past, past);
  const plannedSlot = { ...payload.slot, date: plannedDate };
  const planned = [];
  for (let index = 0; index < 5; index++) {
    const order = await create({ slot: plannedSlot });
    assert.equal(order.status, 200);
    planned.push(order.body);
  }
  assert.equal((await availability(plannedDate)).meals.lunch.remaining, 4, "Only the scheduled holds apply until real payment confirmation");
  const failed = planned[0];
  await webhook("payment.failed", paymentFor(failed, { status: "failed", captured: false }));
  assert.equal((await availability(plannedDate)).meals.lunch.remaining, 4, "Failed payment leaves the slot free");
  for (const order of planned) assert.equal((await verify(order, paymentFor(order))).status, 200);
  await drain();
  assert.equal((await availability(plannedDate)).meals.lunch.remaining, 0);
  assert.equal((await admin()).orders.filter(order => order.slotDate === plannedDate && order.overCapacity).length, 1);
  assert.equal(notifications.filter(message => message.includes("EXTRA PAID ORDER")).length, 4, "Scheduled meal limits also flag the extra accepted payment");
  assert.equal((await admin()).total, 15, "Kitchen holds never become admin order rows or totals");

  gatewayUnavailable = true;
  const failure = await create({ slot: { ...payload.slot, meal: "dinner" } });
  assert.equal(failure.status, 500);
  assert.equal((await availability()).meals.dinner.remaining, 7);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM checkout_idempotency WHERE status = 'PROCESSING'").get().n, 0);
  console.log("PASS: full migrations; real create/verify/webhook/admin routes; paid-only counts; capture and signature checks; simultaneous extra payments accepted and alerted once; late failure protection; no live payments or messages.");
} finally {
  globalThis.fetch = realFetch;
  sqlite.close();
}
