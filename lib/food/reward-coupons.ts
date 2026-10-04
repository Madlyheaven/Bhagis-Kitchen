import {
  FOOD_REWARD_CODE_LENGTH,
  FOOD_REWARD_DISCOUNT_PERCENT,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
  FOOD_REWARD_VALIDITY_SECONDS,
} from "./rewards";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RESERVATION_SECONDS = 30 * 60;

type D1RunResult = { meta?: { changes?: number } };

type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<D1RunResult>;
};

export type FoodCouponDatabase = {
  prepare(query: string): D1Statement;
};

type CouponRow = {
  id: number;
  code: string;
  customerPhone: string;
  sourceOrderId: number;
  reservationToken: string | null;
  reservedOrderId: number | null;
  reservedAt: number | null;
  redeemedOrderId: number | null;
  createdAt: number;
};

export function normalizeFoodCustomerPhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export function calculateFoodCouponDiscount(subtotal: number): number {
  return Math.min(
    FOOD_REWARD_MAX_DISCOUNT,
    subtotal * (FOOD_REWARD_DISCOUNT_PERCENT / 100),
  );
}

export function normalizeFoodCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isFoodCouponCodeFormatValid(code: string): boolean {
  return new RegExp(`^[A-Z0-9]{${FOOD_REWARD_CODE_LENGTH}}$`).test(
    normalizeFoodCouponCode(code),
  );
}

function createCouponCode(): string {
  const bytes = new Uint8Array(FOOD_REWARD_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte & 31]).join("");
}

function createReservationToken(): string {
  return crypto.randomUUID();
}

async function getCoupon(
  db: FoodCouponDatabase,
  code: string,
): Promise<CouponRow | null> {
  return db
    .prepare(
      `SELECT
        id,
        code,
        customer_phone AS customerPhone,
        source_order_id AS sourceOrderId,
        reservation_token AS reservationToken,
        reserved_order_id AS reservedOrderId,
        reserved_at AS reservedAt,
        redeemed_order_id AS redeemedOrderId,
        created_at AS createdAt
      FROM food_reward_coupons
      WHERE code = ?1
      LIMIT 1`,
    )
    .bind(code)
    .first<CouponRow>();
}

export async function validateFoodRewardCoupon(
  db: FoodCouponDatabase,
  rawCode: string,
  subtotal: number,
): Promise<
  | { valid: true; code: string; discount: number }
  | { valid: false; message: string }
> {
  const code = normalizeFoodCouponCode(rawCode);

  if (!isFoodCouponCodeFormatValid(code)) {
    return { valid: false, message: "Enter a valid 10-character coupon code." };
  }

  const coupon = await getCoupon(db, code);
  if (!coupon) {
    return { valid: false, message: "This coupon code is invalid." };
  }
  if (coupon.redeemedOrderId !== null) {
    return { valid: false, message: "This coupon has already been used." };
  }
  const now = Math.floor(Date.now() / 1000);
  if (coupon.createdAt + FOOD_REWARD_VALIDITY_SECONDS <= now) {
    return { valid: false, message: "This coupon expired 30 days after it was issued." };
  }

  const reservationIsActive =
    coupon.reservationToken !== null &&
    coupon.reservedAt !== null &&
    coupon.reservedAt >= now - RESERVATION_SECONDS;
  if (reservationIsActive) {
    return {
      valid: false,
      message: "This coupon is already attached to a checkout in progress. Please wait or complete that payment.",
    };
  }

  return { valid: true, code, discount: calculateFoodCouponDiscount(subtotal) };
}

export async function reserveFoodRewardCoupon(
  db: FoodCouponDatabase,
  rawCode: string,
  subtotal: number,
): Promise<
  | { reserved: true; code: string; discount: number; reservationToken: string }
  | { reserved: false; message: string }
> {
  const validation = await validateFoodRewardCoupon(db, rawCode, subtotal);
  if (!validation.valid) return { reserved: false, message: validation.message };

  const reservationToken = createReservationToken();
  const now = Math.floor(Date.now() / 1000);
  const staleBefore = now - RESERVATION_SECONDS;
  const result = await db
    .prepare(
      `UPDATE food_reward_coupons
       SET reservation_token = ?1, reserved_at = ?2, reserved_order_id = NULL
       WHERE code = ?3
         AND redeemed_order_id IS NULL
         AND created_at > ?4
         AND (reservation_token IS NULL OR reserved_at IS NULL OR reserved_at < ?5)`,
    )
    .bind(
      reservationToken,
      now,
      validation.code,
      now - FOOD_REWARD_VALIDITY_SECONDS,
      staleBefore,
    )
    .run();

  if ((result.meta?.changes ?? 0) !== 1) {
    return { reserved: false, message: "This coupon is already being used in another checkout." };
  }

  return {
    reserved: true,
    code: validation.code,
    discount: validation.discount,
    reservationToken,
  };
}

export async function attachFoodCouponReservation(
  db: FoodCouponDatabase,
  reservationToken: string,
  orderId: number,
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE food_reward_coupons
       SET reserved_order_id = ?1
       WHERE reservation_token = ?2 AND redeemed_order_id IS NULL`,
    )
    .bind(orderId, reservationToken)
    .run();
  return (result.meta?.changes ?? 0) === 1;
}

export async function releaseFoodCouponReservation(
  db: FoodCouponDatabase,
  reservationToken: string,
  orderId?: number,
): Promise<void> {
  const orderClause = orderId === undefined ? "" : " AND reserved_order_id = ?2";
  const statement = db.prepare(
    `UPDATE food_reward_coupons
     SET reservation_token = NULL, reserved_order_id = NULL, reserved_at = NULL
     WHERE reservation_token = ?1 AND redeemed_order_id IS NULL${orderClause}`,
  );
  await (orderId === undefined
    ? statement.bind(reservationToken)
    : statement.bind(reservationToken, orderId)
  ).run();
}

export async function redeemFoodRewardCoupon(
  db: FoodCouponDatabase,
  orderId: number,
): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      `UPDATE food_reward_coupons
       SET redeemed_order_id = ?1,
           redeemed_at = ?2,
           reservation_token = NULL,
           reserved_at = NULL
       WHERE reserved_order_id = ?1 AND redeemed_order_id IS NULL`,
    )
    .bind(orderId, now)
    .run();

  const redeemed = await db
    .prepare(
      `SELECT code
       FROM food_reward_coupons
       WHERE redeemed_order_id = ?1
       LIMIT 1`,
    )
    .bind(orderId)
    .first<{ code: string }>();
  return redeemed?.code ?? null;
}

export async function issueFirstFoodOrderCoupon(
  db: FoodCouponDatabase,
  orderId: number,
  rawPhone: string,
): Promise<{ code: string; expiresAt: number } | null> {
  const phone = normalizeFoodCustomerPhone(rawPhone);
  const existing = await db
    .prepare(
      `SELECT code, source_order_id AS sourceOrderId, created_at AS createdAt
       FROM food_reward_coupons
       WHERE customer_phone = ?1
       LIMIT 1`,
    )
    .bind(phone)
    .first<{ code: string; sourceOrderId: number; createdAt: number }>();
  if (existing) {
    if (existing.sourceOrderId !== orderId) return null;
    await db
      .prepare("UPDATE food_orders SET earned_coupon_code = ?1 WHERE id = ?2")
      .bind(existing.code, orderId)
      .run();
    return {
      code: existing.code,
      expiresAt: existing.createdAt + FOOD_REWARD_VALIDITY_SECONDS,
    };
  }

  const firstPaidOrder = await db
    .prepare(
      `SELECT id
       FROM food_orders
       WHERE customer_phone = ?1
         AND payment_status = 'paid'
         AND subtotal >= ?2
         AND coupon_code IS NULL
       ORDER BY created_at ASC, id ASC
       LIMIT 1`,
    )
    .bind(phone, FOOD_REWARD_EARNING_THRESHOLD)
    .first<{ id: number }>();
  if (firstPaidOrder?.id !== orderId) return null;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = createCouponCode();
    await db
      .prepare(
        `INSERT OR IGNORE INTO food_reward_coupons
          (code, customer_phone, source_order_id, created_at)
         VALUES (?1, ?2, ?3, unixepoch())`,
      )
      .bind(code, phone, orderId)
      .run();

    const issued = await db
      .prepare(
        `SELECT code, source_order_id AS sourceOrderId, created_at AS createdAt
         FROM food_reward_coupons
         WHERE customer_phone = ?1
         LIMIT 1`,
      )
      .bind(phone)
      .first<{ code: string; sourceOrderId: number; createdAt: number }>();

    if (issued) {
      if (issued.sourceOrderId !== orderId) return null;
      await db
        .prepare("UPDATE food_orders SET earned_coupon_code = ?1 WHERE id = ?2")
        .bind(issued.code, orderId)
        .run();
      return {
        code: issued.code,
        expiresAt: issued.createdAt + FOOD_REWARD_VALIDITY_SECONDS,
      };
    }
  }

  throw new Error("Unable to generate a unique food reward coupon.");
}

export async function finalizeFoodOrderRewards(
  db: FoodCouponDatabase,
  orderId: number,
  customerPhone: string,
): Promise<{
  redeemedCouponCode: string | null;
  rewardCouponCode: string | null;
  rewardCouponExpiresAt: number | null;
}> {
  const redeemedCouponCode = await redeemFoodRewardCoupon(db, orderId);
  const rewardCoupon = await issueFirstFoodOrderCoupon(db, orderId, customerPhone);
  return {
    redeemedCouponCode,
    rewardCouponCode: rewardCoupon?.code ?? null,
    rewardCouponExpiresAt: rewardCoupon?.expiresAt ?? null,
  };
}
