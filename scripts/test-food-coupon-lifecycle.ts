import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import {
  attachFoodCouponReservation,
  finalizeFoodOrderRewards,
  reserveFoodRewardCoupon,
  validateFoodRewardCoupon,
} from "../lib/food/reward-coupons";
import { FOOD_REWARD_VALIDITY_SECONDS } from "../lib/food/rewards";

async function main() {
  const mf = new Miniflare(convertV4MiniflareOptions({
    name: "coupon-test-worker",
    modules: true,
    script: "export default { fetch() { return new Response('ok') } }",
    d1Databases: { DB: "coupon-test" },
  }));
  const db = await mf.getD1Database("DB");

  await db.prepare("CREATE TABLE food_orders (id INTEGER PRIMARY KEY, customer_phone TEXT NOT NULL, subtotal REAL NOT NULL, coupon_code TEXT, payment_status TEXT NOT NULL, created_at INTEGER NOT NULL, earned_coupon_code TEXT)").run();
  await db.prepare("CREATE TABLE food_reward_coupons (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, customer_phone TEXT NOT NULL UNIQUE, source_order_id INTEGER NOT NULL UNIQUE, reservation_token TEXT, reserved_order_id INTEGER, reserved_at INTEGER, redeemed_order_id INTEGER UNIQUE, redeemed_at INTEGER, created_at INTEGER DEFAULT (unixepoch()) NOT NULL)").run();

  await db.prepare("INSERT INTO food_orders VALUES (1, '9876543210', 349, NULL, 'paid', 1000, NULL)").run();
  const belowThreshold = await finalizeFoodOrderRewards(db, 1, "9876543210");
  if (belowThreshold.rewardCouponCode !== null) throw new Error("Below-threshold order earned a coupon");

  await db.prepare("INSERT INTO food_orders VALUES (2, '9876543210', 360, NULL, 'paid', 2000, NULL)").run();
  const first = await finalizeFoodOrderRewards(db, 2, "9876543210");
  if (!first.rewardCouponCode || !first.rewardCouponExpiresAt || !/^[A-Z0-9]{10}$/.test(first.rewardCouponCode)) {
    throw new Error("Qualifying coupon was not issued correctly");
  }

  const shareable = await validateFoodRewardCoupon(db, first.rewardCouponCode, 360);
  if (!shareable.valid || shareable.discount !== 50) throw new Error("Shareable coupon validation failed");

  await db.prepare("UPDATE food_reward_coupons SET created_at = ?1 WHERE code = ?2")
    .bind(Math.floor(Date.now() / 1000) - FOOD_REWARD_VALIDITY_SECONDS - 1, first.rewardCouponCode)
    .run();
  const expired = await validateFoodRewardCoupon(db, first.rewardCouponCode, 360);
  if (expired.valid) throw new Error("Expired coupon was accepted");
  await db.prepare("UPDATE food_reward_coupons SET created_at = unixepoch() WHERE code = ?1")
    .bind(first.rewardCouponCode)
    .run();

  const reserved = await reserveFoodRewardCoupon(db, first.rewardCouponCode, 60);
  if (!reserved.reserved || reserved.discount !== 30) throw new Error("No-minimum discount failed");
  await db.prepare("INSERT INTO food_orders VALUES (3, '9999999999', 360, ?1, 'pending', 3000, NULL)")
    .bind(first.rewardCouponCode)
    .run();
  if (!(await attachFoodCouponReservation(db, reserved.reservationToken, 3))) throw new Error("Reservation did not attach");
  await db.prepare("UPDATE food_orders SET payment_status = 'paid' WHERE id = 3").run();

  const redeemed = await finalizeFoodOrderRewards(db, 3, "9999999999");
  if (redeemed.redeemedCouponCode !== first.rewardCouponCode) throw new Error("Coupon was not redeemed after payment");
  if (redeemed.rewardCouponCode !== null) throw new Error("Coupon-funded order generated another coupon");
  const replay = await validateFoodRewardCoupon(db, first.rewardCouponCode, 360);
  if (replay.valid) throw new Error("Redeemed coupon was accepted again");

  const repeated = await finalizeFoodOrderRewards(db, 3, "9999999999");
  if (repeated.redeemedCouponCode !== first.rewardCouponCode) throw new Error("Finalization is not idempotent");

  console.log(JSON.stringify({
    thresholdEnforced: true,
    issuedCode: first.rewardCouponCode,
    validityDays: 30,
    shareable: true,
    capAt360: shareable.discount,
    discountAt60: reserved.discount,
    singleUse: true,
    noCouponChain: true,
    idempotent: true,
  }));
  await mf.dispose();
}

void main();
