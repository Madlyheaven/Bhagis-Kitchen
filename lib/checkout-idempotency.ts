type D1RunResult = { meta?: { changes?: number } };
type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<D1RunResult>;
};

export type CheckoutDatabase = { prepare(query: string): D1Statement };
export type CheckoutStore = "food" | "shelf";

type IdempotencyRow = {
  store: CheckoutStore;
  requestHash: string;
  status: "PROCESSING" | "CREATED";
  responseJson: string | null;
};

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, stableValue(child)]),
    );
  }
  return value;
}

async function sha256(value: unknown): Promise<string> {
  const encoded = new TextEncoder().encode(JSON.stringify(stableValue(value)));
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function claimCheckout(
  db: CheckoutDatabase,
  input: { key: string; store: CheckoutStore; payload: unknown },
): Promise<
  | { kind: "owner"; requestHash: string }
  | { kind: "replay"; response: Record<string, unknown> }
  | { kind: "conflict"; message: string }
  | { kind: "processing" }
> {
  const requestHash = await sha256(input.payload);
  const inserted = await db
    .prepare(
      `INSERT OR IGNORE INTO checkout_idempotency
       (idempotency_key, store, request_hash, status, created_at, updated_at)
       VALUES (?1, ?2, ?3, 'PROCESSING', unixepoch(), unixepoch())`,
    )
    .bind(input.key, input.store, requestHash)
    .run();

  if ((inserted.meta?.changes ?? 0) === 1) {
    return { kind: "owner", requestHash };
  }

  const row = await db
    .prepare(
      `SELECT store, request_hash AS requestHash, status,
              response_json AS responseJson
       FROM checkout_idempotency WHERE idempotency_key = ?1 LIMIT 1`,
    )
    .bind(input.key)
    .first<IdempotencyRow>();

  if (!row || row.store !== input.store || row.requestHash !== requestHash) {
    return {
      kind: "conflict",
      message: "This checkout reference was already used for different order details.",
    };
  }
  if (row.status === "CREATED" && row.responseJson) {
    try {
      return { kind: "replay", response: JSON.parse(row.responseJson) };
    } catch {
      return { kind: "conflict", message: "The saved checkout response is unavailable." };
    }
  }
  return { kind: "processing" };
}

export async function completeCheckout(
  db: CheckoutDatabase,
  input: {
    key: string;
    requestHash: string;
    orderId: number;
    response: Record<string, unknown>;
  },
): Promise<void> {
  const result = await db
    .prepare(
      `UPDATE checkout_idempotency
       SET status = 'CREATED', order_id = ?1, response_json = ?2,
           updated_at = unixepoch()
       WHERE idempotency_key = ?3 AND request_hash = ?4 AND status = 'PROCESSING'`,
    )
    .bind(input.orderId, JSON.stringify(input.response), input.key, input.requestHash)
    .run();
  if ((result.meta?.changes ?? 0) !== 1) {
    throw new Error("Unable to complete checkout idempotency record.");
  }
}

export async function abandonCheckout(
  db: CheckoutDatabase,
  key: string,
  requestHash: string,
): Promise<void> {
  await db
    .prepare(
      `DELETE FROM checkout_idempotency
       WHERE idempotency_key = ?1 AND request_hash = ?2
         AND status = 'PROCESSING' AND order_id IS NULL`,
    )
    .bind(key, requestHash)
    .run();
}
