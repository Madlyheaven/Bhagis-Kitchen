import type { CheckoutDatabase } from "./checkout-idempotency";

const RESERVATION_SECONDS = 30 * 60;

export function normalizeShelfPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? `+91${digits}` : "";
}

export type FirstBuyEligibility =
  | { eligible: true; phone: string; message: string }
  | { eligible: false; phone: string; message: string };

export async function checkFirstBuyEligibility(
  db: CheckoutDatabase,
  rawPhone: string,
): Promise<FirstBuyEligibility> {
  const phone = normalizeShelfPhone(rawPhone);
  if (!phone) {
    return {
      eligible: false,
      phone: "",
      message: "Enter a valid 10-digit mobile number.",
    };
  }

  const priorOrder = await db
    .prepare(
      `SELECT id FROM orders
       WHERE (payment_status = 'paid' OR fulfillment_status = 'done')
         AND COALESCE(normalized_phone,
           '+91' || substr(replace(replace(replace(replace(customer_phone, ' ', ''), '-', ''), '(', ''), ')', ''), -10)
         ) = ?1
       LIMIT 1`,
    )
    .bind(phone)
    .first<{ id: number }>();
  if (priorOrder) {
    return {
      eligible: false,
      phone,
      message: "FIRSTBUY is not available for this mobile number.",
    };
  }

  const existingClaim = await db
    .prepare(
      `SELECT status, expires_at AS expiresAt
       FROM shelf_firstbuy_claims
       WHERE normalized_phone = ?1
       LIMIT 1`,
    )
    .bind(phone)
    .first<{ status: string; expiresAt: number }>();
  const now = Math.floor(Date.now() / 1000);
  if (
    existingClaim?.status === "CONSUMED" ||
    (existingClaim?.status === "RESERVED" && existingClaim.expiresAt > now)
  ) {
    return {
      eligible: false,
      phone,
      message: "FIRSTBUY is not available for this mobile number.",
    };
  }

  return {
    eligible: true,
    phone,
    message: "New-customer number verified. FIRSTBUY is available.",
  };
}

async function audit(
  db: CheckoutDatabase,
  input: { orderId?: number | null; phone: string; action: string; reason: string },
) {
  await db
    .prepare(
      `INSERT INTO promotion_audit_log
       (store, order_id, customer_phone, action, reason, actor, metadata, created_at)
       VALUES ('shelf', ?1, ?2, ?3, ?4, 'system', '{}', unixepoch())`,
    )
    .bind(input.orderId ?? null, input.phone, input.action, input.reason)
    .run();
}

export async function reserveFirstBuy(
  db: CheckoutDatabase,
  rawPhone: string,
  idempotencyKey: string,
): Promise<
  | { reserved: true; token: string; phone: string }
  | { reserved: false; message: string }
> {
  const phone = normalizeShelfPhone(rawPhone);
  if (!phone) return { reserved: false, message: "Enter a valid 10-digit mobile number." };

  const existingForCheckout = await db
    .prepare(
      `SELECT reservation_token AS token, status, expires_at AS expiresAt
       FROM shelf_firstbuy_claims WHERE idempotency_key = ?1 LIMIT 1`,
    )
    .bind(idempotencyKey)
    .first<{ token: string; status: string; expiresAt: number }>();
  const now = Math.floor(Date.now() / 1000);
  if (
    existingForCheckout?.status === "RESERVED" &&
    existingForCheckout.expiresAt > now
  ) {
    return { reserved: true, token: existingForCheckout.token, phone };
  }

  const eligibility = await checkFirstBuyEligibility(db, phone);
  if (!eligibility.eligible) {
    return { reserved: false, message: eligibility.message };
  }

  const token = crypto.randomUUID();
  const result = await db
    .prepare(
      `INSERT INTO shelf_firstbuy_claims
       (normalized_phone, reservation_token, idempotency_key, status, reserved_at, expires_at)
       VALUES (?1, ?2, ?3, 'RESERVED', ?4, ?5)
       ON CONFLICT(normalized_phone) DO UPDATE SET
         reservation_token = excluded.reservation_token,
         idempotency_key = excluded.idempotency_key,
         order_id = NULL,
         status = 'RESERVED',
         reserved_at = excluded.reserved_at,
         expires_at = excluded.expires_at,
         released_at = NULL,
         release_reason = NULL
       WHERE shelf_firstbuy_claims.status = 'RELEASED'
          OR (shelf_firstbuy_claims.status = 'RESERVED' AND shelf_firstbuy_claims.expires_at <= ?4)`,
    )
    .bind(phone, token, idempotencyKey, now, now + RESERVATION_SECONDS)
    .run();
  if ((result.meta?.changes ?? 0) !== 1) {
    return {
      reserved: false,
      message: "FIRSTBUY is already attached to another checkout for this mobile number.",
    };
  }
  await audit(db, {
    phone,
    action: "FIRSTBUY_RESERVED",
    reason: "First-order shipping benefit reserved for checkout",
  });
  return { reserved: true, token, phone };
}

export async function attachFirstBuy(
  db: CheckoutDatabase,
  token: string,
  orderId: number,
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE shelf_firstbuy_claims SET order_id = ?1
       WHERE reservation_token = ?2 AND status = 'RESERVED'
         AND expires_at > unixepoch() AND order_id IS NULL`,
    )
    .bind(orderId, token)
    .run();
  return (result.meta?.changes ?? 0) === 1;
}

export async function consumeFirstBuy(
  db: CheckoutDatabase,
  orderId: number,
): Promise<void> {
  const row = await db
    .prepare(
      `SELECT normalized_phone AS phone FROM shelf_firstbuy_claims
       WHERE order_id = ?1 AND status = 'RESERVED' LIMIT 1`,
    )
    .bind(orderId)
    .first<{ phone: string }>();
  if (!row) return;
  const result = await db
    .prepare(
      `UPDATE shelf_firstbuy_claims
       SET status = 'CONSUMED', consumed_at = unixepoch()
       WHERE order_id = ?1 AND status = 'RESERVED'`,
    )
    .bind(orderId)
    .run();
  if ((result.meta?.changes ?? 0) === 1) {
    await audit(db, {
      orderId,
      phone: row.phone,
      action: "FIRSTBUY_CONSUMED",
      reason: "Payment successfully verified",
    });
  }
}

export async function releaseFirstBuy(
  db: CheckoutDatabase,
  input: { orderId?: number; token?: string; reason: string },
): Promise<void> {
  const row = await db
    .prepare(
      `SELECT normalized_phone AS phone, order_id AS orderId
       FROM shelf_firstbuy_claims
       WHERE status = 'RESERVED'
         AND ((?1 IS NOT NULL AND order_id = ?1) OR (?2 IS NOT NULL AND reservation_token = ?2))
       LIMIT 1`,
    )
    .bind(input.orderId ?? null, input.token ?? null)
    .first<{ phone: string; orderId: number | null }>();
  if (!row) return;
  await db
    .prepare(
      `UPDATE shelf_firstbuy_claims
       SET status = 'RELEASED', released_at = unixepoch(), release_reason = ?1
       WHERE status = 'RESERVED'
         AND ((?2 IS NOT NULL AND order_id = ?2) OR (?3 IS NOT NULL AND reservation_token = ?3))`,
    )
    .bind(input.reason, input.orderId ?? null, input.token ?? null)
    .run();
  await audit(db, {
    orderId: row.orderId,
    phone: row.phone,
    action: "FIRSTBUY_RELEASED",
    reason: input.reason,
  });
}
