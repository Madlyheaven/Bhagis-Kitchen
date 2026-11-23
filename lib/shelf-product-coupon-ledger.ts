import { and, desc, eq, exists, isNull, sql } from "drizzle-orm";
import { checkoutIdempotency, orders, promotionCoupons } from "@/drizzle/schema";
import type { CheckoutDatabase } from "@/lib/checkout-idempotency";
import type { Db } from "@/lib/db";
import { getProductCouponCatalog } from "@/lib/product-coupon-catalog";
import type { ShelfCouponOffer } from "@/lib/shelf-product-coupon";

const REWARD_TYPE = "FREE_SHELF_ITEM";
const VALIDITY_SECONDS = 7 * 24 * 60 * 60;
const UNATTACHED_HOLD_SECONDS = 15 * 60;
const rewardFilter = and(
  eq(promotionCoupons.store, "shelf"),
  eq(promotionCoupons.rewardType, REWARD_TYPE),
);

export function getShelfCouponOptions() {
  return getProductCouponCatalog().flatMap((product) =>
    product.options.map((option) => ({
      id: option.id,
      name: `${product.name} · ${option.label}`,
      price: option.price,
    })),
  );
}

function getOffers(metadata: string): ShelfCouponOffer[] {
  const { optionIds } = JSON.parse(metadata) as { optionIds: string[] };
  const selected = new Set(optionIds);
  return getShelfCouponOptions().filter((option) => selected.has(option.id));
}

export async function createShelfProductCoupon(db: Db, optionIds: string[]) {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const code = `GIFT-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  const [row] = await db
    .insert(promotionCoupons)
    .values({
      code,
      store: "shelf",
      rewardType: REWARD_TYPE,
      discountType: REWARD_TYPE,
      discountValuePaise: 0,
      status: "ACTIVE",
      validFrom: sql`unixepoch()`,
      expiresAt: sql`unixepoch() + ${VALIDITY_SECONDS}`,
      metadata: JSON.stringify({ optionIds }),
    })
    .returning({ code: promotionCoupons.code, expiresAt: promotionCoupons.expiresAt });
  return row;
}

export async function listShelfProductCoupons(db: Db) {
  const rows = await db
    .select({
      code: promotionCoupons.code,
      expiresAt: promotionCoupons.expiresAt,
      state: promotionCoupons.status,
      metadata: promotionCoupons.metadata,
      reservedAt: promotionCoupons.reservedAt,
      reservedOrderId: promotionCoupons.reservedOrderId,
      publicOrderId: orders.publicOrderId,
      paymentStatus: orders.paymentStatus,
    })
    .from(promotionCoupons)
    .leftJoin(orders, eq(promotionCoupons.reservedOrderId, orders.id))
    .where(rewardFilter)
    .orderBy(desc(promotionCoupons.id))
    .limit(50);

  const now = Math.floor(Date.now() / 1000);
  return rows.map((row) => {
    let status = "Available";
    if (row.state === "REVOKED") status = "Disabled";
    else if (row.paymentStatus === "paid") status = "Redeemed";
    else if ((row.expiresAt ?? 0) <= now) status = "Expired";
    else if (row.reservedOrderId && row.paymentStatus) status = "Checkout started";
    else if ((row.reservedAt ?? 0) + UNATTACHED_HOLD_SECONDS > now) status = "Checkout starting";
    return {
      code: row.code,
      expiresAt: row.expiresAt,
      status,
      products: getOffers(row.metadata).map((offer) => offer.name),
      publicOrderId: row.publicOrderId,
    };
  });
}

export async function disableShelfProductCoupon(db: Db, code: string) {
  const [row] = await db
    .update(promotionCoupons)
    .set({ status: "REVOKED" })
    .where(and(
      rewardFilter,
      eq(promotionCoupons.code, code),
      eq(promotionCoupons.status, "ACTIVE"),
      isNull(promotionCoupons.reservedOrderId),
      sql`${promotionCoupons.expiresAt} > unixepoch()`,
      sql`coalesce(${promotionCoupons.reservedAt}, 0) <= unixepoch() - ${UNATTACHED_HOLD_SECONDS}`,
    ))
    .returning({ id: promotionCoupons.id });
  return !!row;
}

// An attached Razorpay order remains payable. Keep the code bound to that
// order, even if the payment window closes or an individual attempt fails.
const AVAILABLE = `
  store = 'shelf' AND reward_type = ?1 AND code = ?2 AND status = 'ACTIVE'
  AND valid_from <= unixepoch() AND expires_at > unixepoch()
  AND reserved_order_id IS NULL
  AND (reservation_token IS NULL OR reserved_at <= unixepoch() - ?3)
`;

export async function getAvailableShelfCoupon(db: CheckoutDatabase, code: string) {
  const row = await db.prepare(`SELECT metadata FROM promotion_coupons WHERE ${AVAILABLE}`)
    .bind(REWARD_TYPE, code, UNATTACHED_HOLD_SECONDS)
    .first<{ metadata: string }>();
  return row ? getOffers(row.metadata) : null;
}

export async function canResumeShelfGiftCheckout(db: CheckoutDatabase, code: string, orderId: number) {
  const match = await db.prepare(
    `SELECT id FROM promotion_coupons
     WHERE store = 'shelf' AND reward_type = ?1 AND code = ?2 AND reserved_order_id = ?3
       AND status = 'ACTIVE' AND expires_at > unixepoch()`,
  ).bind(REWARD_TYPE, code, orderId).first<{ id: number }>();
  return match !== null;
}

export async function reserveShelfProductCoupon(db: CheckoutDatabase, code: string) {
  const token = crypto.randomUUID();
  const result = await db.prepare(
    `UPDATE promotion_coupons SET reservation_token = ?4, reserved_at = unixepoch()
     WHERE ${AVAILABLE}`,
  ).bind(REWARD_TYPE, code, UNATTACHED_HOLD_SECONDS, token).run();
  return result.meta?.changes === 1 ? token : null;
}

type GiftCheckout = {
  token: string;
  key: string;
  requestHash: string;
};

function processingGiftCheckout(input: GiftCheckout) {
  return and(
    eq(checkoutIdempotency.idempotencyKey, input.key),
    eq(checkoutIdempotency.store, "shelf"),
    eq(checkoutIdempotency.requestHash, input.requestHash),
    eq(checkoutIdempotency.status, "PROCESSING"),
  );
}

export async function completeShelfGiftCheckout(db: Db, input: GiftCheckout & {
  orderId: number;
  response: Record<string, unknown>;
}) {
  const checkout = processingGiftCheckout(input);
  const gift = and(rewardFilter, eq(promotionCoupons.reservationToken, input.token));
  const [attached, completed] = await db.batch([
    db.update(promotionCoupons).set({ reservedOrderId: input.orderId }).where(and(
      gift,
      isNull(promotionCoupons.reservedOrderId),
      eq(promotionCoupons.status, "ACTIVE"),
      sql`${promotionCoupons.expiresAt} > unixepoch()`,
      exists(db.select({ key: checkoutIdempotency.idempotencyKey }).from(checkoutIdempotency).where(checkout)),
    )).returning({ id: promotionCoupons.id }),
    db.update(checkoutIdempotency).set({
      status: "CREATED",
      orderId: input.orderId,
      responseJson: JSON.stringify(input.response),
      updatedAt: sql`unixepoch()`,
    }).where(and(
      checkout,
      exists(db.select({ id: promotionCoupons.id }).from(promotionCoupons)
        .where(and(gift, eq(promotionCoupons.reservedOrderId, input.orderId)))),
    )).returning({ key: checkoutIdempotency.idempotencyKey }),
  ]);
  return attached.length === 1 && completed.length === 1;
}

export async function abortShelfGiftCheckout(db: Db, input: GiftCheckout) {
  // Only PROCESSING orders have an unpublished Razorpay ID. A completed
  // checkout must remain retryable even if its first HTTP response was lost.
  const checkout = processingGiftCheckout(input);
  await db.batch([
    db.update(promotionCoupons).set({ reservationToken: null, reservedAt: null }).where(and(
      rewardFilter,
      eq(promotionCoupons.reservationToken, input.token),
      isNull(promotionCoupons.reservedOrderId),
    )),
    db.delete(orders).where(and(
      eq(orders.idempotencyKey, input.key),
      eq(orders.paymentStatus, "pending"),
      exists(db.select({ key: checkoutIdempotency.idempotencyKey }).from(checkoutIdempotency).where(checkout)),
    )),
    db.delete(checkoutIdempotency).where(checkout),
  ]);
}
