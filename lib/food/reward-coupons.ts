import {
  FOOD_LOYALTY_COUPON_VALUE,
  FOOD_LOYALTY_MILESTONE_SIZE,
  FOOD_LOYALTY_ORDER_THRESHOLD,
  FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL,
  FOOD_REWARD_DISCOUNT_PERCENT,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
  FOOD_REWARD_VALIDITY_SECONDS,
} from "./rewards";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RESERVATION_SECONDS = 30 * 60;

type D1RunResult = { meta?: { changes?: number; last_row_id?: number } };
type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<D1RunResult>;
};

export type FoodCouponDatabase = { prepare(query: string): D1Statement };

type CouponStatus = "PENDING" | "ACTIVE" | "REDEEMED" | "REVOKED" | "EXPIRED";
type CouponRow = {
  id: number;
  code: string;
  rewardType: "NEXT_ORDER" | "LOYALTY_500" | "LEGACY_NEXT_ORDER";
  customerPhone: string | null;
  sourceOrderId: number | null;
  discountType: "PERCENT" | "FLAT";
  discountValuePaise: number;
  maxDiscountPaise: number | null;
  minSubtotalPaise: number;
  status: CouponStatus;
  reservationToken: string | null;
  reservedOrderId: number | null;
  reservedAt: number | null;
  redeemedOrderId: number | null;
  validFrom: number | null;
  expiresAt: number | null;
};

export type FoodCouponValidation =
  | {
      valid: true;
      code: string;
      rewardType: CouponRow["rewardType"];
      discount: number;
      discountPaise: number;
    }
  | { valid: false; message: string };

export type FoodRewardWallet = {
  qualifyingOrdersThisMonth: number;
  progressInCurrentMilestone: number;
  ordersUntilNextLoyaltyReward: number;
  coupons: Array<{
    code: string;
    rewardType: string;
    status: CouponStatus;
    expiresAt: number | null;
    minSubtotal: number;
    benefit: string;
  }>;
};

export function normalizeFoodCustomerPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? `+91${digits}` : "";
}

export function normalizeFoodCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isFoodCouponCodeFormatValid(code: string): boolean {
  return /^(?:BK-[A-Z0-9]{4}-[A-Z0-9]{4}|[A-Z0-9]{10})$/.test(
    normalizeFoodCouponCode(code),
  );
}

function createCouponCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) => CODE_ALPHABET[byte & 31]).join("");
  return `BK-${token.slice(0, 4)}-${token.slice(4)}`;
}

function createReservationToken(): string {
  return crypto.randomUUID();
}

function rupeesToPaise(value: number): number {
  return Math.max(0, Math.round(value * 100));
}

function paiseToRupees(value: number): number {
  return Math.round(value) / 100;
}

function calculateDiscountPaise(coupon: CouponRow, subtotalPaise: number): number {
  if (coupon.discountType === "FLAT") {
    return Math.min(coupon.discountValuePaise, subtotalPaise);
  }
  const percentageDiscount = Math.floor(
    (subtotalPaise * coupon.discountValuePaise) / 100,
  );
  return Math.min(
    percentageDiscount,
    coupon.maxDiscountPaise ?? percentageDiscount,
    subtotalPaise,
  );
}

async function getCoupon(
  db: FoodCouponDatabase,
  code: string,
): Promise<CouponRow | null> {
  return db
    .prepare(
      `SELECT id, code, reward_type AS rewardType,
        customer_phone AS customerPhone, source_order_id AS sourceOrderId,
        discount_type AS discountType, discount_value_paise AS discountValuePaise,
        max_discount_paise AS maxDiscountPaise,
        min_subtotal_paise AS minSubtotalPaise, status,
        reservation_token AS reservationToken, reserved_order_id AS reservedOrderId,
        reserved_at AS reservedAt, redeemed_order_id AS redeemedOrderId,
        valid_from AS validFrom, expires_at AS expiresAt
       FROM promotion_coupons
       WHERE store = 'food' AND code = ?1
       LIMIT 1`,
    )
    .bind(code)
    .first<CouponRow>();
}

async function auditCoupon(
  db: FoodCouponDatabase,
  input: {
    couponId?: number | null;
    orderId?: number | null;
    customerPhone?: string | null;
    action: string;
    fromStatus?: CouponStatus | null;
    toStatus?: CouponStatus | null;
    reason?: string | null;
    actor?: string;
    metadata?: Record<string, unknown>;
  },
) {
  await db
    .prepare(
      `INSERT INTO promotion_audit_log
       (store, coupon_id, order_id, customer_phone, action, from_status,
        to_status, reason, actor, metadata, created_at)
       VALUES ('food', ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, unixepoch())`,
    )
    .bind(
      input.couponId ?? null,
      input.orderId ?? null,
      input.customerPhone ?? null,
      input.action,
      input.fromStatus ?? null,
      input.toStatus ?? null,
      input.reason ?? null,
      input.actor ?? "system",
      JSON.stringify(input.metadata ?? {}),
    )
    .run();
}

export async function validateFoodRewardCoupon(
  db: FoodCouponDatabase,
  rawCode: string,
  subtotal: number,
  rawPhone?: string,
): Promise<FoodCouponValidation> {
  const code = normalizeFoodCouponCode(rawCode);
  if (!isFoodCouponCodeFormatValid(code)) {
    return { valid: false, message: "Enter a valid Bhagi's Kitchen coupon code." };
  }

  const coupon = await getCoupon(db, code);
  if (!coupon) return { valid: false, message: "This coupon code is invalid." };

  const now = Math.floor(Date.now() / 1000);
  if (coupon.status === "ACTIVE" && coupon.expiresAt !== null && coupon.expiresAt <= now) {
    await db
      .prepare("UPDATE promotion_coupons SET status = 'EXPIRED' WHERE id = ?1 AND status = 'ACTIVE'")
      .bind(coupon.id)
      .run();
    await auditCoupon(db, {
      couponId: coupon.id,
      action: "EXPIRED",
      fromStatus: "ACTIVE",
      toStatus: "EXPIRED",
      reason: "Validity period elapsed",
    });
    return { valid: false, message: "This coupon has expired." };
  }
  if (coupon.status === "PENDING") {
    return { valid: false, message: "This reward activates after its source order is delivered." };
  }
  if (coupon.status === "REDEEMED") {
    return { valid: false, message: "This coupon has already been used." };
  }
  if (coupon.status !== "ACTIVE") {
    return { valid: false, message: "This coupon is no longer available." };
  }

  const phone = normalizeFoodCustomerPhone(rawPhone ?? "");
  if (coupon.customerPhone && coupon.rewardType === "LOYALTY_500") {
    if (!phone) return { valid: false, message: "Enter the mobile number linked to this reward." };
    if (phone !== coupon.customerPhone) {
      return {
        valid: false,
        message: "This loyalty treasure belongs to another mobile number.",
      };
    }
  }

  const subtotalPaise = rupeesToPaise(subtotal);
  if (subtotalPaise < coupon.minSubtotalPaise) {
    const shortfall = paiseToRupees(coupon.minSubtotalPaise - subtotalPaise);
    return {
      valid: false,
      message: `This coupon needs a food subtotal of Rs.${paiseToRupees(coupon.minSubtotalPaise)}. Add Rs.${shortfall} more; the reward will not be consumed until the minimum is met.`,
    };
  }

  const reservationIsActive =
    coupon.reservationToken !== null &&
    coupon.reservedAt !== null &&
    coupon.reservedAt >= now - RESERVATION_SECONDS;
  if (reservationIsActive) {
    return {
      valid: false,
      message: "This coupon is attached to another checkout in progress. Please wait or complete that payment.",
    };
  }

  const discountPaise = calculateDiscountPaise(coupon, subtotalPaise);
  return {
    valid: true,
    code,
    rewardType: coupon.rewardType,
    discount: paiseToRupees(discountPaise),
    discountPaise,
  };
}

export async function reserveFoodRewardCoupon(
  db: FoodCouponDatabase,
  rawCode: string,
  subtotal: number,
  rawPhone?: string,
): Promise<
  | (Extract<FoodCouponValidation, { valid: true }> & { reserved: true; reservationToken: string })
  | { reserved: false; message: string }
> {
  const validation = await validateFoodRewardCoupon(db, rawCode, subtotal, rawPhone);
  if (!validation.valid) return { reserved: false, message: validation.message };

  const reservationToken = createReservationToken();
  const now = Math.floor(Date.now() / 1000);
  const result = await db
    .prepare(
      `UPDATE promotion_coupons
       SET reservation_token = ?1, reserved_at = ?2, reserved_order_id = NULL
       WHERE code = ?3 AND store = 'food' AND status = 'ACTIVE'
         AND (expires_at IS NULL OR expires_at > ?2)
         AND (reservation_token IS NULL OR reserved_at IS NULL OR reserved_at < ?4)`,
    )
    .bind(reservationToken, now, validation.code, now - RESERVATION_SECONDS)
    .run();

  if ((result.meta?.changes ?? 0) !== 1) {
    return { reserved: false, message: "This coupon is already being used in another checkout." };
  }
  return { ...validation, reserved: true, reservationToken };
}

export async function attachFoodCouponReservation(
  db: FoodCouponDatabase,
  reservationToken: string,
  orderId: number,
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE promotion_coupons SET reserved_order_id = ?1
       WHERE reservation_token = ?2 AND status = 'ACTIVE'`,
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
  const statement =
    orderId === undefined
      ? db
          .prepare(
            `UPDATE promotion_coupons
             SET reservation_token = NULL, reserved_order_id = NULL, reserved_at = NULL
             WHERE reservation_token = ?1 AND status = 'ACTIVE'`,
          )
          .bind(reservationToken)
      : db
          .prepare(
            `UPDATE promotion_coupons
             SET reservation_token = NULL, reserved_order_id = NULL, reserved_at = NULL
             WHERE reservation_token = ?1 AND status = 'ACTIVE'
               AND reserved_order_id = ?2`,
          )
          .bind(reservationToken, orderId);
  await statement.run();
}

export async function redeemFoodRewardCoupon(
  db: FoodCouponDatabase,
  orderId: number,
): Promise<string | null> {
  const coupon = await db
    .prepare(
      `SELECT id, code, customer_phone AS customerPhone
       FROM promotion_coupons
       WHERE store = 'food' AND reserved_order_id = ?1
       LIMIT 1`,
    )
    .bind(orderId)
    .first<{ id: number; code: string; customerPhone: string | null }>();
  if (!coupon) return null;

  const result = await db
    .prepare(
      `UPDATE promotion_coupons
       SET status = 'REDEEMED', redeemed_order_id = ?1, redeemed_at = unixepoch(),
           reservation_token = NULL, reserved_at = NULL
       WHERE id = ?2 AND status = 'ACTIVE' AND reserved_order_id = ?1`,
    )
    .bind(orderId, coupon.id)
    .run();
  if ((result.meta?.changes ?? 0) !== 1) {
    const replay = await db
      .prepare("SELECT code FROM promotion_coupons WHERE store = 'food' AND redeemed_order_id = ?1 LIMIT 1")
      .bind(orderId)
      .first<{ code: string }>();
    return replay?.code ?? null;
  }
  await auditCoupon(db, {
    couponId: coupon.id,
    orderId,
    customerPhone: coupon.customerPhone,
    action: "REDEEMED",
    fromStatus: "ACTIVE",
    toStatus: "REDEEMED",
  });
  return coupon.code;
}

async function insertGeneratedCoupon(
  db: FoodCouponDatabase,
  values: {
    rewardType: "NEXT_ORDER" | "LOYALTY_500";
    phone: string;
    sourceOrderId: number;
    milestoneKey?: string;
    status: "PENDING" | "ACTIVE";
  },
): Promise<{
  id: number;
  code: string;
  expiresAt: number | null;
  status: CouponStatus;
}> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = createCouponCode();
    const isLoyalty = values.rewardType === "LOYALTY_500";
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = values.status === "ACTIVE" ? now + FOOD_REWARD_VALIDITY_SECONDS : null;
    await db
      .prepare(
        `INSERT OR IGNORE INTO promotion_coupons
         (code, store, reward_type, customer_phone, source_order_id, milestone_key,
          discount_type, discount_value_paise, max_discount_paise,
          min_subtotal_paise, status, created_at, valid_from, expires_at, metadata)
         VALUES (?1, 'food', ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10,
                 ?11, ?12, ?13, '{}')`,
      )
      .bind(
        code,
        values.rewardType,
        values.phone,
        values.sourceOrderId,
        values.milestoneKey ?? null,
        isLoyalty ? "FLAT" : "PERCENT",
        isLoyalty ? rupeesToPaise(FOOD_LOYALTY_COUPON_VALUE) : FOOD_REWARD_DISCOUNT_PERCENT,
        isLoyalty ? null : rupeesToPaise(FOOD_REWARD_MAX_DISCOUNT),
        isLoyalty
          ? rupeesToPaise(FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL)
          : rupeesToPaise(FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL),
        values.status,
        now,
        values.status === "ACTIVE" ? now : null,
        expiresAt,
      )
      .run();

    const issued = values.milestoneKey
      ? await db
          .prepare(
            `SELECT id, code, expires_at AS expiresAt, status FROM promotion_coupons
             WHERE milestone_key = ?1 LIMIT 1`,
          )
          .bind(values.milestoneKey)
          .first<{
            id: number;
            code: string;
            expiresAt: number | null;
            status: CouponStatus;
          }>()
      : await db
          .prepare(
            `SELECT id, code, expires_at AS expiresAt, status FROM promotion_coupons
             WHERE store = 'food' AND source_order_id = ?1
               AND reward_type = 'NEXT_ORDER' LIMIT 1`,
          )
          .bind(values.sourceOrderId)
          .first<{
            id: number;
            code: string;
            expiresAt: number | null;
            status: CouponStatus;
          }>();
    if (issued) return issued;
  }
  throw new Error("Unable to generate a unique reward coupon.");
}

export async function issueFoodOrderCoupon(
  db: FoodCouponDatabase,
  orderId: number,
  rawPhone: string,
): Promise<{
  code: string;
  expiresAt: number | null;
  status: "PENDING" | "ACTIVE";
} | null> {
  const phone = normalizeFoodCustomerPhone(rawPhone);
  if (!phone) return null;
  const order = await db
    .prepare(
      `SELECT subtotal, payment_status AS paymentStatus,
              fulfillment_status AS fulfillmentStatus
       FROM food_orders WHERE id = ?1 LIMIT 1`,
    )
    .bind(orderId)
    .first<{
      subtotal: number;
      paymentStatus: string;
      fulfillmentStatus: string;
    }>();
  if (
    !order ||
    order.paymentStatus !== "paid" ||
    order.fulfillmentStatus === "cancelled" ||
    order.subtotal < FOOD_REWARD_EARNING_THRESHOLD
  ) {
    return null;
  }

  const issued = await insertGeneratedCoupon(db, {
    rewardType: "NEXT_ORDER",
    phone,
    sourceOrderId: orderId,
    status: order.fulfillmentStatus === "done" ? "ACTIVE" : "PENDING",
  });
  await db.prepare("UPDATE food_orders SET earned_coupon_code = ?1 WHERE id = ?2")
    .bind(issued.code, orderId).run();

  const alreadyAudited = await db
    .prepare(
      `SELECT id FROM promotion_audit_log
       WHERE coupon_id = ?1
         AND action IN ('ISSUED_PENDING', 'ISSUED_ACTIVE', 'ACTIVATED')
       LIMIT 1`,
    )
    .bind(issued.id)
    .first<{ id: number }>();
  if (!alreadyAudited) {
    await auditCoupon(db, {
      couponId: issued.id,
      orderId,
      customerPhone: phone,
      action: issued.status === "PENDING" ? "ISSUED_PENDING" : "ISSUED_ACTIVE",
      toStatus: issued.status,
      reason:
        issued.status === "PENDING"
          ? `Paid food subtotal met Rs.${FOOD_REWARD_EARNING_THRESHOLD} threshold; awaiting delivery`
          : `Delivered food order met Rs.${FOOD_REWARD_EARNING_THRESHOLD} threshold`,
    });
  }
  return {
    code: issued.code,
    expiresAt: issued.expiresAt,
    status: issued.status === "ACTIVE" ? "ACTIVE" : "PENDING",
  };
}

function indiaMonthKey(epochSeconds: number): string {
  return new Date(epochSeconds * 1000 + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 7);
}

async function reconcileFoodLoyaltyRewards(
  db: FoodCouponDatabase,
  input: {
    phone: string;
    monthKey: string;
    sourceOrderId: number;
    actor: string;
  },
): Promise<{ issuedCodes: string[]; revokedCodes: string[] }> {
  const countRow = await db
    .prepare(
      `SELECT count(*) AS qualifyingCount FROM food_orders
       WHERE payment_status = 'paid' AND fulfillment_status = 'done'
         AND subtotal >= ?1
         AND ('+91' || substr(replace(replace(replace(replace(customer_phone, ' ', ''), '-', ''), '(', ''), ')', ''), -10)) = ?2
         AND strftime('%Y-%m', created_at, 'unixepoch', '+5 hours', '+30 minutes') = ?3`,
    )
    .bind(FOOD_LOYALTY_ORDER_THRESHOLD, input.phone, input.monthKey)
    .first<{ qualifyingCount: number }>();
  const qualifyingCount = Number(countRow?.qualifyingCount ?? 0);
  const earnedMilestones = Math.floor(
    qualifyingCount / FOOD_LOYALTY_MILESTONE_SIZE,
  );
  const existingResult = await db
    .prepare(
      `SELECT id, code, status, milestone_key AS milestoneKey
       FROM promotion_coupons
       WHERE store = 'food' AND reward_type = 'LOYALTY_500'
         AND customer_phone = ?1 AND milestone_key LIKE ?2`,
    )
    .bind(input.phone, `${input.phone}:${input.monthKey}:%`)
    .all<{
      id: number;
      code: string;
      status: CouponStatus;
      milestoneKey: string;
    }>();
  const existingByMilestone = new Map(
    existingResult.results.map((coupon) => [coupon.milestoneKey, coupon]),
  );
  const now = Math.floor(Date.now() / 1000);
  const issuedCodes: string[] = [];
  const revokedCodes: string[] = [];

  for (let milestone = 1; milestone <= earnedMilestones; milestone += 1) {
    const milestoneKey = `${input.phone}:${input.monthKey}:${milestone}`;
    const existing = existingByMilestone.get(milestoneKey);
    if (existing?.status === "REVOKED") {
      const reactivated = await db
        .prepare(
          `UPDATE promotion_coupons
           SET status = 'ACTIVE', source_order_id = ?1, valid_from = ?2,
               expires_at = ?3, reservation_token = NULL,
               reserved_order_id = NULL, reserved_at = NULL
           WHERE id = ?4 AND status = 'REVOKED'`,
        )
        .bind(
          input.sourceOrderId,
          now,
          now + FOOD_REWARD_VALIDITY_SECONDS,
          existing.id,
        )
        .run();
      if ((reactivated.meta?.changes ?? 0) === 1) {
        issuedCodes.push(existing.code);
        await auditCoupon(db, {
          couponId: existing.id,
          orderId: input.sourceOrderId,
          customerPhone: input.phone,
          action: "LOYALTY_REACTIVATED",
          fromStatus: "REVOKED",
          toStatus: "ACTIVE",
          reason: `Delivered order restored milestone ${milestone * FOOD_LOYALTY_MILESTONE_SIZE} for ${input.monthKey}`,
          actor: input.actor,
          metadata: { monthKey: input.monthKey, milestone },
        });
      }
      continue;
    }
    if (existing) continue;

    const coupon = await insertGeneratedCoupon(db, {
      rewardType: "LOYALTY_500",
      phone: input.phone,
      sourceOrderId: input.sourceOrderId,
      milestoneKey,
      status: "ACTIVE",
    });
    const alreadyAudited = await db
      .prepare(
        `SELECT id FROM promotion_audit_log
         WHERE coupon_id = ?1 AND action = 'LOYALTY_ISSUED' LIMIT 1`,
      )
      .bind(coupon.id)
      .first<{ id: number }>();
    if (!alreadyAudited) {
      issuedCodes.push(coupon.code);
      await auditCoupon(db, {
        couponId: coupon.id,
        orderId: input.sourceOrderId,
        customerPhone: input.phone,
        action: "LOYALTY_ISSUED",
        toStatus: "ACTIVE",
        reason: `Delivered order milestone ${milestone * FOOD_LOYALTY_MILESTONE_SIZE} for ${input.monthKey}`,
        actor: input.actor,
        metadata: { monthKey: input.monthKey, milestone },
      });
    }
  }

  for (const coupon of existingResult.results) {
    const milestone = Number(coupon.milestoneKey.split(":").pop());
    if (
      coupon.status !== "ACTIVE" ||
      !Number.isInteger(milestone) ||
      milestone <= earnedMilestones
    ) {
      continue;
    }
    const revoked = await db
      .prepare(
        `UPDATE promotion_coupons
         SET status = 'REVOKED', reservation_token = NULL,
             reserved_order_id = NULL, reserved_at = NULL
         WHERE id = ?1 AND status = 'ACTIVE'`,
      )
      .bind(coupon.id)
      .run();
    if ((revoked.meta?.changes ?? 0) === 1) {
      revokedCodes.push(coupon.code);
      await auditCoupon(db, {
        couponId: coupon.id,
        orderId: input.sourceOrderId,
        customerPhone: input.phone,
        action: "LOYALTY_REVOKED",
        fromStatus: "ACTIVE",
        toStatus: "REVOKED",
        reason: `Cancellation reduced qualifying orders below milestone ${milestone * FOOD_LOYALTY_MILESTONE_SIZE}`,
        actor: input.actor,
        metadata: { monthKey: input.monthKey, milestone },
      });
    }
  }

  return { issuedCodes, revokedCodes };
}

async function reconcileFoodLoyaltyRewardsForOrder(
  db: FoodCouponDatabase,
  orderId: number,
  actor: string,
): Promise<{ issuedCodes: string[]; revokedCodes: string[] }> {
  const order = await db
    .prepare(
      `SELECT customer_phone AS customerPhone, created_at AS createdAt,
              payment_status AS paymentStatus
       FROM food_orders WHERE id = ?1 LIMIT 1`,
    )
    .bind(orderId)
    .first<{
      customerPhone: string;
      createdAt: number;
      paymentStatus: string;
    }>();
  const phone = normalizeFoodCustomerPhone(order?.customerPhone ?? "");
  if (!order || order.paymentStatus !== "paid" || !phone) {
    return { issuedCodes: [], revokedCodes: [] };
  }
  return reconcileFoodLoyaltyRewards(db, {
    phone,
    monthKey: indiaMonthKey(order.createdAt),
    sourceOrderId: orderId,
    actor,
  });
}

export async function finalizeFoodOrderRewards(
  db: FoodCouponDatabase,
  orderId: number,
  customerPhone: string,
): Promise<{
  redeemedCouponCode: string | null;
  rewardCouponCode: string | null;
  rewardCouponExpiresAt: number | null;
  rewardCouponStatus: "PENDING" | "ACTIVE" | null;
  loyaltyCodes: string[];
  rewardWallet: FoodRewardWallet;
}> {
  const redeemedCouponCode = await redeemFoodRewardCoupon(db, orderId);
  const rewardCoupon = await issueFoodOrderCoupon(db, orderId, customerPhone);
  const loyalty = await reconcileFoodLoyaltyRewardsForOrder(
    db,
    orderId,
    "payment",
  );
  const rewardWallet = await getFoodRewardWallet(db, customerPhone);
  return {
    redeemedCouponCode,
    rewardCouponCode: rewardCoupon?.code ?? null,
    rewardCouponExpiresAt: rewardCoupon?.expiresAt ?? null,
    rewardCouponStatus: rewardCoupon?.status ?? null,
    loyaltyCodes: loyalty.issuedCodes,
    rewardWallet,
  };
}

export async function processFoodFulfillmentRewards(
  db: FoodCouponDatabase,
  orderId: number,
  fulfillmentStatus: "done" | "cancelled",
  actor = "admin",
): Promise<{
  activatedCodes: string[];
  loyaltyCodes: string[];
  revokedCodes: string[];
}> {
  const order = await db
    .prepare(
      `SELECT customer_phone AS customerPhone, payment_status AS paymentStatus
       FROM food_orders WHERE id = ?1 LIMIT 1`,
    )
    .bind(orderId)
    .first<{ customerPhone: string; paymentStatus: string }>();
  if (!order || order.paymentStatus !== "paid") {
    return { activatedCodes: [], loyaltyCodes: [], revokedCodes: [] };
  }

  const phone = normalizeFoodCustomerPhone(order.customerPhone);
  const activatedCodes: string[] = [];
  const revokedCodes: string[] = [];
  if (fulfillmentStatus === "cancelled") {
    const sourceCoupon = await db
      .prepare(
        `SELECT id, code, status FROM promotion_coupons
         WHERE store = 'food' AND source_order_id = ?1
           AND reward_type = 'NEXT_ORDER' AND status IN ('PENDING', 'ACTIVE')
         LIMIT 1`,
      )
      .bind(orderId)
      .first<{ id: number; code: string; status: CouponStatus }>();
    if (sourceCoupon) {
      const revoked = await db
        .prepare(
          `UPDATE promotion_coupons
           SET status = 'REVOKED', reservation_token = NULL,
               reserved_order_id = NULL, reserved_at = NULL
           WHERE id = ?1 AND status IN ('PENDING', 'ACTIVE')`,
        )
        .bind(sourceCoupon.id)
        .run();
      if ((revoked.meta?.changes ?? 0) === 1) {
        revokedCodes.push(sourceCoupon.code);
        await auditCoupon(db, {
          couponId: sourceCoupon.id,
          orderId,
          customerPhone: phone,
          action: "REVOKED",
          fromStatus: sourceCoupon.status,
          toStatus: "REVOKED",
          reason: "Source order cancelled",
          actor,
        });
      }
    }

    const redeemedCoupon = await db
      .prepare(
        `SELECT id, code, customer_phone AS customerPhone,
                expires_at AS expiresAt
         FROM promotion_coupons
         WHERE store = 'food' AND redeemed_order_id = ?1
           AND status = 'REDEEMED' LIMIT 1`,
      )
      .bind(orderId)
      .first<{
        id: number;
        code: string;
        customerPhone: string | null;
        expiresAt: number | null;
      }>();
    if (redeemedCoupon) {
      const now = Math.floor(Date.now() / 1000);
      const restoredStatus: CouponStatus =
        redeemedCoupon.expiresAt !== null && redeemedCoupon.expiresAt <= now
          ? "EXPIRED"
          : "ACTIVE";
      const restored = await db
        .prepare(
          `UPDATE promotion_coupons
           SET status = ?1, redeemed_order_id = NULL, redeemed_at = NULL
           WHERE id = ?2 AND status = 'REDEEMED' AND redeemed_order_id = ?3`,
        )
        .bind(restoredStatus, redeemedCoupon.id, orderId)
        .run();
      if ((restored.meta?.changes ?? 0) === 1) {
        if (restoredStatus === "ACTIVE") {
          activatedCodes.push(redeemedCoupon.code);
        }
        await auditCoupon(db, {
          couponId: redeemedCoupon.id,
          orderId,
          customerPhone: redeemedCoupon.customerPhone,
          action: "REDEMPTION_REVERSED",
          fromStatus: "REDEEMED",
          toStatus: restoredStatus,
          reason: "Redeeming order cancelled",
          actor,
        });
      }
    }
  } else {
    const pending = await db
      .prepare(
        `SELECT id, code FROM promotion_coupons
         WHERE store = 'food' AND source_order_id = ?1
           AND reward_type = 'NEXT_ORDER' AND status = 'PENDING' LIMIT 1`,
      )
      .bind(orderId)
      .first<{ id: number; code: string }>();
    if (pending) {
      const now = Math.floor(Date.now() / 1000);
      const activated = await db
        .prepare(
          `UPDATE promotion_coupons SET status = 'ACTIVE', valid_from = ?1,
                  expires_at = ?2 WHERE id = ?3 AND status = 'PENDING'`,
        )
        .bind(now, now + FOOD_REWARD_VALIDITY_SECONDS, pending.id)
        .run();
      if ((activated.meta?.changes ?? 0) === 1) {
        activatedCodes.push(pending.code);
        await auditCoupon(db, {
          couponId: pending.id,
          orderId,
          customerPhone: phone,
          action: "ACTIVATED",
          fromStatus: "PENDING",
          toStatus: "ACTIVE",
          reason: "Source order marked done",
          actor,
        });
      }
    }
  }

  const loyalty = await reconcileFoodLoyaltyRewardsForOrder(db, orderId, actor);
  return {
    activatedCodes,
    loyaltyCodes: loyalty.issuedCodes,
    revokedCodes: [...revokedCodes, ...loyalty.revokedCodes],
  };
}

export async function getFoodRewardWallet(
  db: FoodCouponDatabase,
  rawPhone: string,
): Promise<FoodRewardWallet> {
  const phone = normalizeFoodCustomerPhone(rawPhone);
  if (!phone) {
    return {
      qualifyingOrdersThisMonth: 0,
      progressInCurrentMilestone: 0,
      ordersUntilNextLoyaltyReward: FOOD_LOYALTY_MILESTONE_SIZE,
      coupons: [],
    };
  }
  const now = Math.floor(Date.now() / 1000);
  const expiredResult = await db
    .prepare(
      `SELECT id, code FROM promotion_coupons
       WHERE store = 'food' AND customer_phone = ?1 AND status = 'ACTIVE'
         AND expires_at IS NOT NULL AND expires_at <= ?2 LIMIT 50`,
    )
    .bind(phone, now)
    .all<{ id: number; code: string }>();
  await db
    .prepare(
      `UPDATE promotion_coupons SET status = 'EXPIRED'
       WHERE store = 'food' AND customer_phone = ?1 AND status = 'ACTIVE'
         AND expires_at IS NOT NULL AND expires_at <= ?2`,
    )
    .bind(phone, now)
    .run();
  for (const expired of expiredResult.results) {
    await auditCoupon(db, {
      couponId: expired.id,
      customerPhone: phone,
      action: "EXPIRED",
      fromStatus: "ACTIVE",
      toStatus: "EXPIRED",
      reason: "Validity period elapsed during wallet refresh",
      metadata: { code: expired.code },
    });
  }

  const latestOrder = await db
    .prepare(
      `SELECT id FROM food_orders
       WHERE payment_status = 'paid' AND fulfillment_status = 'done'
         AND ('+91' || substr(replace(replace(replace(replace(customer_phone, ' ', ''), '-', ''), '(', ''), ')', ''), -10)) = ?1
         AND strftime('%Y-%m', created_at, 'unixepoch', '+5 hours', '+30 minutes') =
             strftime('%Y-%m', 'now', '+5 hours', '+30 minutes')
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .bind(phone)
    .first<{ id: number }>();
  if (latestOrder) {
    await reconcileFoodLoyaltyRewards(db, {
      phone,
      monthKey: indiaMonthKey(now),
      sourceOrderId: latestOrder.id,
      actor: "wallet",
    });
  }

  const count = await db
    .prepare(
      `SELECT count(*) AS qualifyingCount FROM food_orders
       WHERE payment_status = 'paid' AND fulfillment_status = 'done'
         AND subtotal >= ?1
         AND ('+91' || substr(replace(replace(replace(replace(customer_phone, ' ', ''), '-', ''), '(', ''), ')', ''), -10)) = ?2
         AND strftime('%Y-%m', created_at, 'unixepoch', '+5 hours', '+30 minutes') =
             strftime('%Y-%m', 'now', '+5 hours', '+30 minutes')`,
    )
    .bind(FOOD_LOYALTY_ORDER_THRESHOLD, phone)
    .first<{ qualifyingCount: number }>();

  type WalletCouponRow = {
    code: string;
    rewardType: string;
    status: CouponStatus;
    expiresAt: number | null;
    minSubtotalPaise: number;
    discountType: "PERCENT" | "FLAT";
    discountValuePaise: number;
    maxDiscountPaise: number | null;
  };
  const couponResult = await db
    .prepare(
      `SELECT code, reward_type AS rewardType, status, expires_at AS expiresAt,
              min_subtotal_paise AS minSubtotalPaise,
              discount_type AS discountType,
              discount_value_paise AS discountValuePaise,
              max_discount_paise AS maxDiscountPaise
       FROM promotion_coupons
       WHERE store = 'food' AND customer_phone = ?1
       ORDER BY created_at DESC, id DESC LIMIT 40`,
    )
    .bind(phone)
    .all<WalletCouponRow>();
  const qualifying = count?.qualifyingCount ?? 0;
  const progress = qualifying % FOOD_LOYALTY_MILESTONE_SIZE;
  return {
    qualifyingOrdersThisMonth: qualifying,
    progressInCurrentMilestone: progress,
    ordersUntilNextLoyaltyReward:
      progress === 0 && qualifying > 0
        ? FOOD_LOYALTY_MILESTONE_SIZE
        : FOOD_LOYALTY_MILESTONE_SIZE - progress,
    coupons: couponResult.results.map((coupon) => ({
      code: coupon.code,
      rewardType: coupon.rewardType,
      status: coupon.status,
      expiresAt: coupon.expiresAt,
      minSubtotal: paiseToRupees(coupon.minSubtotalPaise),
      benefit:
        coupon.discountType === "FLAT"
          ? `Rs.${paiseToRupees(coupon.discountValuePaise)} off`
          : `${coupon.discountValuePaise}% off up to Rs.${paiseToRupees(coupon.maxDiscountPaise ?? 0)}`,
    })),
  };
}
