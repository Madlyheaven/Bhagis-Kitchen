import { readFile } from "node:fs/promises";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import {
  attachFoodCouponReservation,
  finalizeFoodOrderRewards,
  getFoodRewardWallet,
  processFoodFulfillmentRewards,
  reserveFoodRewardCoupon,
  validateFoodRewardCoupon,
} from "../lib/food/reward-coupons";
import {
  applyShippingCoupon,
  FIRSTBUY_THRESHOLD,
  hasFreeShelfShipping,
  isEligibleForFreeShipping,
} from "../lib/services/shipping-fees";
import {
  FOOD_LOYALTY_MILESTONE_SIZE,
  FOOD_LOYALTY_ORDER_THRESHOLD,
  FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
} from "../lib/food/rewards";
import {
  attachFirstBuy,
  checkFirstBuyEligibility,
  consumeFirstBuy,
  releaseFirstBuy,
  reserveFirstBuy,
} from "../lib/shelf-firstbuy";
import { claimCheckout, completeCheckout } from "../lib/checkout-idempotency";
import {
  createRewardWalletToken,
  verifyRewardWalletToken,
} from "../lib/food/reward-wallet-token";
import { onRequestPost as checkShelfCouponEligibility } from "../functions/api/shelf-coupons/eligibility";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function main() {
  assert(
    FOOD_REWARD_EARNING_THRESHOLD === 499,
    "Food reward earning threshold must stay at Rs.499",
  );
  assert(
    FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL === 399,
    "Food reward redemption minimum must stay at Rs.399",
  );
  assert(
    FOOD_LOYALTY_ORDER_THRESHOLD === 399,
    "Food loyalty order threshold must stay at Rs.399",
  );
  assert(
    FIRSTBUY_THRESHOLD === 399,
    "Shelf FIRSTBUY threshold must stay at Rs.399",
  );

  const mf = new Miniflare(convertV4MiniflareOptions({
    name: "promotion-engine-test-worker",
    modules: true,
    script: "export default { fetch() { return new Response('ok') } }",
    d1Databases: { DB: "promotion-engine-test" },
  }));
  const db = await mf.getD1Database("DB");

  await db.prepare("CREATE TABLE food_orders (id INTEGER PRIMARY KEY, customer_phone TEXT NOT NULL, subtotal REAL NOT NULL, coupon_code TEXT, payment_status TEXT NOT NULL, fulfillment_status TEXT NOT NULL DEFAULT 'upcoming', created_at INTEGER NOT NULL, earned_coupon_code TEXT)").run();
  await db.prepare("CREATE TABLE food_reward_coupons (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, customer_phone TEXT NOT NULL UNIQUE, source_order_id INTEGER NOT NULL UNIQUE, reservation_token TEXT, reserved_order_id INTEGER, reserved_at INTEGER, redeemed_order_id INTEGER UNIQUE, redeemed_at INTEGER, created_at INTEGER DEFAULT (unixepoch()) NOT NULL)").run();
  const migration = await readFile(
    new URL("../drizzle/migrations/0009_promotion_engine.sql", import.meta.url),
    "utf8",
  );
  for (const statement of migration
    .replace(/^--.*$/gm, "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)) {
    await db.prepare(statement).run();
  }
  const rewardPolicyMigration = await readFile(
    new URL("../drizzle/migrations/0011_reward_treasure_hunt.sql", import.meta.url),
    "utf8",
  );
  for (const statement of rewardPolicyMigration
    .replace(/^--.*$/gm, "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)) {
    await db.prepare(statement).run();
  }
  const deliveryGateMigration = await readFile(
    new URL("../drizzle/migrations/0012_delivery_gated_food_rewards.sql", import.meta.url),
    "utf8",
  );
  for (const statement of deliveryGateMigration
    .replace(/^--.*$/gm, "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)) {
    await db.prepare(statement).run();
  }
  await db.prepare("CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_phone TEXT NOT NULL, normalized_phone TEXT, payment_status TEXT NOT NULL, fulfillment_status TEXT NOT NULL)").run();
  await db.prepare("CREATE TABLE checkout_idempotency (idempotency_key TEXT PRIMARY KEY, store TEXT NOT NULL, request_hash TEXT NOT NULL, status TEXT NOT NULL, order_id INTEGER, response_json TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)").run();
  await db.prepare("CREATE TABLE shelf_firstbuy_claims (normalized_phone TEXT PRIMARY KEY, reservation_token TEXT UNIQUE NOT NULL, idempotency_key TEXT UNIQUE NOT NULL, order_id INTEGER UNIQUE, status TEXT NOT NULL, reserved_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, consumed_at INTEGER, released_at INTEGER, release_reason TEXT)").run();

  const now = Math.floor(Date.now() / 1000);
  const insertOrder = async (
    id: number,
    phone: string,
    subtotal: number,
    paymentStatus = "paid",
  ) => db.prepare(
    "INSERT INTO food_orders (id, customer_phone, subtotal, payment_status, fulfillment_status, created_at) VALUES (?1, ?2, ?3, ?4, 'upcoming', ?5)",
  ).bind(id, phone, subtotal, paymentStatus, now).run();

  await insertOrder(1, "9876543210", FOOD_REWARD_EARNING_THRESHOLD - 1);
  const below = await finalizeFoodOrderRewards(db, 1, "9876543210");
  assert(below.rewardCouponCode === null, "Below-threshold order earned a coupon");

  await insertOrder(2, "9876543210", FOOD_REWARD_EARNING_THRESHOLD);
  const earned = await finalizeFoodOrderRewards(db, 2, "9876543210");
  assert(earned.rewardCouponCode && /^BK-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(earned.rewardCouponCode), "Pending coupon was not issued");
  assert(earned.rewardCouponStatus === "PENDING", "New coupon did not wait for delivery");
  assert(earned.rewardCouponExpiresAt === null, "Pending coupon validity started before delivery");
  const locked = await validateFoodRewardCoupon(db, earned.rewardCouponCode, FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL, "9999999999");
  assert(!locked.valid, "Pending coupon was redeemable before delivery");
  await db.prepare("UPDATE food_orders SET fulfillment_status = 'done' WHERE id = 2").run();
  const delivered = await processFoodFulfillmentRewards(db, 2, "done", "test");
  assert(delivered.activatedCodes.includes(earned.rewardCouponCode), "Delivery did not activate the pending coupon");
  const shared = await validateFoodRewardCoupon(db, earned.rewardCouponCode, FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL, "9999999999");
  assert(shared.valid, "Shareable coupon was rejected for another phone");
  const belowMinimum = await validateFoodRewardCoupon(db, earned.rewardCouponCode, FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL - 1, "9876543210");
  assert(!belowMinimum.valid, "Coupon was accepted below its redemption minimum");
  const redemptionSubtotal = Math.max(
    FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
    FOOD_REWARD_EARNING_THRESHOLD,
    FOOD_REWARD_MAX_DISCOUNT * 2,
  );
  const active = await validateFoodRewardCoupon(db, earned.rewardCouponCode, redemptionSubtotal, "9876543210");
  assert(active.valid && active.discount === 100, "50 percent coupon cap or minimum failed");

  const reservation = await reserveFoodRewardCoupon(db, earned.rewardCouponCode, redemptionSubtotal, "9999999999");
  assert(reservation.reserved, "Active coupon could not be reserved");
  await insertOrder(3, "9999999999", redemptionSubtotal, "pending");
  assert(await attachFoodCouponReservation(db, reservation.reservationToken, 3), "Reservation did not attach");
  await db.prepare("UPDATE food_orders SET payment_status = 'paid' WHERE id = 3").run();
  const redeemed = await finalizeFoodOrderRewards(db, 3, "9999999999");
  assert(redeemed.redeemedCouponCode === earned.rewardCouponCode, "Paid order did not redeem coupon");
  assert(
    redeemed.rewardCouponCode && redeemed.rewardCouponCode !== earned.rewardCouponCode,
    "A qualifying discounted order did not earn a pending coupon",
  );
  assert(redeemed.rewardCouponStatus === "PENDING", "Discounted order reward bypassed the delivery gate");
  const replay = await validateFoodRewardCoupon(db, earned.rewardCouponCode, redemptionSubtotal, "9876543210");
  assert(!replay.valid, "Redeemed coupon was accepted again");

  await db
    .prepare("UPDATE food_orders SET fulfillment_status = 'cancelled' WHERE id = 3")
    .run();
  const reversedRedemption = await processFoodFulfillmentRewards(
    db,
    3,
    "cancelled",
    "test",
  );
  assert(
    reversedRedemption.activatedCodes.includes(earned.rewardCouponCode),
    "Cancelling the redeeming order did not restore its coupon",
  );
  assert(
    redeemed.rewardCouponCode &&
      reversedRedemption.revokedCodes.includes(redeemed.rewardCouponCode),
    "Cancelling a qualifying order did not revoke the reward it earned",
  );

  await insertOrder(4, "9876543210", FOOD_REWARD_EARNING_THRESHOLD);
  const cancelReward = await finalizeFoodOrderRewards(db, 4, "9876543210");
  assert(cancelReward.rewardCouponCode, "Cancellation test coupon was not issued");
  await db.prepare("UPDATE food_orders SET fulfillment_status = 'cancelled' WHERE id = 4").run();
  const cancelled = await processFoodFulfillmentRewards(db, 4, "cancelled", "test");
  assert(cancelled.revokedCodes.includes(cancelReward.rewardCouponCode), "Cancellation did not revoke pending coupon");

  let loyaltyCode: string | null = null;
  for (let id = 10; id < 10 + FOOD_LOYALTY_MILESTONE_SIZE; id += 1) {
    await insertOrder(id, "9123456789", FOOD_LOYALTY_ORDER_THRESHOLD);
    const result = await finalizeFoodOrderRewards(db, id, "9123456789");
    assert(result.loyaltyCodes.length === 0, "Paid but undelivered order advanced the loyalty reward");
    await db.prepare("UPDATE food_orders SET fulfillment_status = 'done' WHERE id = ?1").bind(id).run();
    const completion = await processFoodFulfillmentRewards(db, id, "done", "test");
    loyaltyCode = completion.loyaltyCodes[0] ?? loyaltyCode;
  }
  assert(loyaltyCode, "Seventh qualifying delivered order did not issue loyalty coupon");
  const loyalty = await validateFoodRewardCoupon(db, loyaltyCode, FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL - 1, "9123456789");
  assert(!loyalty.valid, `Loyalty coupon must reject carts below Rs.${FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL}`);
  const eligibleLoyalty = await validateFoodRewardCoupon(db, loyaltyCode, FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL, "9123456789");
  assert(
    eligibleLoyalty.valid && eligibleLoyalty.discount === 500,
    "Loyalty coupon must redeem its full value on an eligible cart",
  );
  const wrongLoyaltyPhone = await validateFoodRewardCoupon(
    db,
    loyaltyCode,
    FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL,
    "9000000000",
  );
  assert(!wrongLoyaltyPhone.valid, "Mobile-specific loyalty coupon was transferable");

  const seventhOrderId = 10 + FOOD_LOYALTY_MILESTONE_SIZE - 1;
  await db
    .prepare("UPDATE food_orders SET fulfillment_status = 'cancelled' WHERE id = ?1")
    .bind(seventhOrderId)
    .run();
  const loyaltyCancellation = await processFoodFulfillmentRewards(
    db,
    seventhOrderId,
    "cancelled",
    "test",
  );
  assert(
    loyaltyCancellation.revokedCodes.includes(loyaltyCode),
    "Cancellation did not revoke the unearned loyalty milestone",
  );
  const rolledBackWallet = await getFoodRewardWallet(db, "9123456789");
  assert(
    rolledBackWallet.qualifyingOrdersThisMonth ===
      FOOD_LOYALTY_MILESTONE_SIZE - 1,
    "Cancellation did not remove the order from loyalty progress",
  );

  await insertOrder(20, "9123456789", FOOD_LOYALTY_ORDER_THRESHOLD);
  const pendingReplacement = await finalizeFoodOrderRewards(db, 20, "9123456789");
  assert(pendingReplacement.loyaltyCodes.length === 0, "Undelivered replacement restored a loyalty milestone");
  await db.prepare("UPDATE food_orders SET fulfillment_status = 'done' WHERE id = 20").run();
  const restoredMilestone = await processFoodFulfillmentRewards(db, 20, "done", "test");
  assert(
    restoredMilestone.loyaltyCodes.includes(loyaltyCode),
    "A replacement qualifying order did not restore the loyalty milestone",
  );

  assert(applyShippingCoupon("FLAT50", 499).orderDiscount === 50, "FLAT50 rule failed");
  assert(!applyShippingCoupon("FLAT50", 498).success, "FLAT50 minimum was bypassed");
  assert(applyShippingCoupon("FLAT100", 999).orderDiscount === 100, "FLAT100 rule failed");
  assert(!applyShippingCoupon("FLAT100", 998).success, "Shelf minimum order was bypassed");
  assert(
    applyShippingCoupon("FIRSTBUY", FIRSTBUY_THRESHOLD).fee === 0,
    "FIRSTBUY minimum failed",
  );
  assert(
    !applyShippingCoupon("FIRSTBUY", FIRSTBUY_THRESHOLD - 1).success,
    "FIRSTBUY minimum was bypassed",
  );
  assert(
    !hasFreeShelfShipping(FIRSTBUY_THRESHOLD, null),
    "A FIRSTBUY-sized cart received free shipping without the coupon",
  );
  assert(
    hasFreeShelfShipping(FIRSTBUY_THRESHOLD, "FIRSTBUY"),
    "A verified FIRSTBUY coupon did not unlock free shipping",
  );
  assert(isEligibleForFreeShipping(1299), "Automatic free shipping threshold failed");
  assert(!isEligibleForFreeShipping(1298), "Automatic free shipping started below threshold");

  const invalidFirstBuyPhone = await checkFirstBuyEligibility(db, "");
  assert(!invalidFirstBuyPhone.eligible, "FIRSTBUY accepted an empty phone number");
  const freshFirstBuyPhone = await checkFirstBuyEligibility(db, "9000000001");
  assert(freshFirstBuyPhone.eligible, "A new phone number was not eligible for FIRSTBUY");
  const invalidEligibilityResponse = await checkShelfCouponEligibility({
    request: new Request("https://example.test/api/shelf-coupons/eligibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "" }),
    }),
    env: { DB: db },
  });
  assert(invalidEligibilityResponse.status === 400, "Eligibility API accepted an empty phone");
  const freshEligibilityResponse = await checkShelfCouponEligibility({
    request: new Request("https://example.test/api/shelf-coupons/eligibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "9000000001" }),
    }),
    env: { DB: db },
  });
  const freshEligibilityBody = await freshEligibilityResponse.json() as { eligible?: boolean };
  assert(freshEligibilityResponse.ok && freshEligibilityBody.eligible, "Eligibility API rejected a new phone");

  await db.prepare("INSERT INTO orders (id, customer_phone, normalized_phone, payment_status, fulfillment_status) VALUES (100, '9000000003', '+919000000003', 'paid', 'upcoming')").run();
  const returningCustomer = await checkFirstBuyEligibility(db, "9000000003");
  assert(returningCustomer.eligible === false, "A returning paid customer received FIRSTBUY");
  const returningEligibilityResponse = await checkShelfCouponEligibility({
    request: new Request("https://example.test/api/shelf-coupons/eligibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "9000000003" }),
    }),
    env: { DB: db },
  });
  const returningEligibilityBody = await returningEligibilityResponse.json() as { eligible?: boolean };
  assert(returningEligibilityBody.eligible === false, "Eligibility API exposed FIRSTBUY to a returning customer");

  const concurrentClaims = await Promise.all([
    reserveFirstBuy(db, "9000000001", crypto.randomUUID()),
    reserveFirstBuy(db, "9000000001", crypto.randomUUID()),
  ]);
  assert(
    concurrentClaims.filter((claim) => claim.reserved).length === 1,
    "Concurrent FIRSTBUY checkouts both received the benefit",
  );
  const firstBuy = concurrentClaims.find((claim) => claim.reserved);
  assert(firstBuy?.reserved, "FIRSTBUY was not reserved");
  await db.prepare("INSERT INTO orders (id, customer_phone, normalized_phone, payment_status, fulfillment_status) VALUES (101, '9000000001', '+919000000001', 'pending', 'upcoming')").run();
  assert(await attachFirstBuy(db, firstBuy.token, 101), "FIRSTBUY reservation did not attach");
  await consumeFirstBuy(db, 101);
  const consumedRetry = await reserveFirstBuy(db, "9000000001", crypto.randomUUID());
  assert(!consumedRetry.reserved, "Consumed FIRSTBUY was issued again");

  const releasable = await reserveFirstBuy(db, "9000000002", crypto.randomUUID());
  assert(releasable.reserved, "Releasable FIRSTBUY was not reserved");
  await releaseFirstBuy(db, { token: releasable.token, reason: "test abandonment" });
  const afterRelease = await reserveFirstBuy(db, "9000000002", crypto.randomUUID());
  assert(afterRelease.reserved, "Abandoned FIRSTBUY did not become eligible again");

  const idempotencyKey = crypto.randomUUID();
  const claimed = await claimCheckout(db, { key: idempotencyKey, store: "shelf", payload: { cart: [1] } });
  assert(claimed.kind === "owner", "Checkout idempotency owner was not established");
  await completeCheckout(db, {
    key: idempotencyKey,
    requestHash: claimed.requestHash,
    orderId: 101,
    response: { ok: true, orderId: 101 },
  });
  const replayed = await claimCheckout(db, { key: idempotencyKey, store: "shelf", payload: { cart: [1] } });
  assert(replayed.kind === "replay", "Checkout idempotency response was not replayed");

  const walletToken = await createRewardWalletToken("9876543210", "test-wallet-secret");
  assert(
    await verifyRewardWalletToken(walletToken, "9876543210", "test-wallet-secret"),
    "Signed reward wallet token was rejected",
  );
  assert(
    !(await verifyRewardWalletToken(walletToken, "9999999999", "test-wallet-secret")),
    "Reward wallet token exposed another mobile number",
  );

  console.log(JSON.stringify({
    nextOrderThreshold: FOOD_REWARD_EARNING_THRESHOLD,
    nextOrderRedemptionMinimum: FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
    pendingAfterPayment: true,
    activeAfterDelivery: true,
    shareableNextOrderCoupon: true,
    percentageCap: active.valid ? active.discount : null,
    redeemedOnlyAfterPayment: true,
    cancelledRedemptionRestoresCoupon: true,
    qualifyingDiscountedOrderEarnsFreshCoupon: true,
    cancellationRevokesUnusedReward: true,
    loyaltyOrderThreshold: FOOD_LOYALTY_ORDER_THRESHOLD,
    loyaltyMilestone: FOOD_LOYALTY_MILESTONE_SIZE,
    loyaltyCountsDeliveredOrders: true,
    loyaltyCancellationRollsBack: true,
    loyaltyRejectedBelow500: !loyalty.valid,
    loyaltyDiscountAt500: eligibleLoyalty.valid ? eligibleLoyalty.discount : null,
    idempotent: true,
    firstBuyRequiresPhone: true,
    firstBuyRequiresNewCustomer: true,
    firstBuyConcurrencySafe: true,
    walletPrivacyToken: true,
    shelfPublicCoupons: ["FLAT50", "FLAT100", "FIRSTBUY"],
    shelfAutomaticFreeShippingThreshold: 1299,
  }, null, 2));
  await mf.dispose();
}

void main();
