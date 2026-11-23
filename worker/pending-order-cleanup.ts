const PENDING_ORDER_RETENTION_SECONDS = 7 * 24 * 60 * 60;

type CleanupRunResult = {
  meta?: { changes?: number };
};

type CleanupStatement = {
  bind(...values: Array<string | number | null>): CleanupStatement;
};

export type PendingOrderCleanupDatabase = {
  prepare(query: string): CleanupStatement;
  batch(statements: CleanupStatement[]): Promise<CleanupRunResult[]>;
};

export type PendingOrderCleanupSummary = {
  cutoffEpochSeconds: number;
  shelf: {
    firstBuyClaimsReleased: number;
    ordersDeleted: number;
  };
  food: {
    promotionReservationsReleased: number;
    legacyReservationsReleased: number;
    ordersDeleted: number;
  };
};

// Keep orders with issued gift payments available to the capture webhook.
const SHELF_STALE_ORDER_IDS = `
  SELECT id
  FROM orders
  WHERE payment_status = 'pending'
    AND status = 'pending'
    AND fulfillment_status = 'upcoming'
    AND razorpay_payment_id IS NULL
    AND created_at < ?1
    AND NOT EXISTS (
      SELECT 1 FROM promotion_coupons
      WHERE store = 'shelf' AND reward_type = 'FREE_SHELF_ITEM'
        AND reserved_order_id = orders.id
    )
`;

const FOOD_STALE_ORDER_IDS = `
  SELECT id
  FROM food_orders
  WHERE payment_status = 'pending'
    AND fulfillment_status = 'upcoming'
    AND razorpay_payment_id IS NULL
    AND created_at < ?1
`;

function changes(result: CleanupRunResult | undefined): number {
  return result?.meta?.changes ?? 0;
}

/**
 * Removes abandoned checkout records after the retention window.
 *
 * Every statement uses the same strict stale-order predicate. The D1 batch is
 * atomic, so reservations and replay records cannot be left detached if an
 * order deletion fails. Paid, fulfilled, confirmed, and payment-linked orders
 * never match the predicate.
 */
export async function cleanupStalePendingOrders(
  db: PendingOrderCleanupDatabase,
  scheduledTimeMs: number,
): Promise<PendingOrderCleanupSummary> {
  const scheduledEpochSeconds = Math.floor(scheduledTimeMs / 1000);
  const cutoffEpochSeconds = scheduledEpochSeconds - PENDING_ORDER_RETENTION_SECONDS;

  const results = await db.batch([
    db
      .prepare(
        `UPDATE shelf_firstbuy_claims
         SET status = 'RELEASED', order_id = NULL, released_at = ?2,
             release_reason = 'Pending checkout expired after 7 days'
         WHERE status = 'RESERVED'
           AND order_id IN (${SHELF_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds, scheduledEpochSeconds),
    db
      .prepare(
        `DELETE FROM promotion_review_flags
         WHERE store = 'shelf' AND order_id IN (${SHELF_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM promotion_audit_log
         WHERE store = 'shelf' AND order_id IN (${SHELF_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM checkout_idempotency
         WHERE store = 'shelf' AND order_id IN (${SHELF_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM orders
         WHERE id IN (${SHELF_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `UPDATE promotion_coupons
         SET reservation_token = NULL, reserved_order_id = NULL, reserved_at = NULL
         WHERE store = 'food' AND status = 'ACTIVE'
           AND reserved_order_id IN (${FOOD_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `UPDATE food_reward_coupons
         SET reservation_token = NULL, reserved_order_id = NULL, reserved_at = NULL
         WHERE reserved_order_id IN (${FOOD_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM promotion_review_flags
         WHERE store = 'food' AND order_id IN (${FOOD_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM promotion_audit_log
         WHERE store = 'food' AND order_id IN (${FOOD_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM checkout_idempotency
         WHERE store = 'food' AND order_id IN (${FOOD_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
    db
      .prepare(
        `DELETE FROM food_orders
         WHERE id IN (${FOOD_STALE_ORDER_IDS})`,
      )
      .bind(cutoffEpochSeconds),
  ]);

  return {
    cutoffEpochSeconds,
    shelf: {
      firstBuyClaimsReleased: changes(results[0]),
      ordersDeleted: changes(results[4]),
    },
    food: {
      promotionReservationsReleased: changes(results[5]),
      legacyReservationsReleased: changes(results[6]),
      ordersDeleted: changes(results[10]),
    },
  };
}
