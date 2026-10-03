import type { Db } from "./db";
import { orderNumberRegistry } from "../drizzle/schema";

const MIN_ORDER_NUMBER = 100_000;
const ORDER_NUMBER_RANGE = 900_000;
const MAX_ATTEMPTS = 32;

function randomSixDigitNumber(): number {
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  return MIN_ORDER_NUMBER + (random[0] % ORDER_NUMBER_RANGE);
}

/**
 * Claims a customer-facing six-digit number in the shared registry.
 * The primary-key insert is the concurrency guard: simultaneous requests may
 * generate the same candidate, but only one can reserve it.
 */
export async function reserveOrderNumber(
  db: Db,
  store: "shelf" | "food",
): Promise<number> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const candidate = randomSixDigitNumber();
    const [claimed] = await db
      .insert(orderNumberRegistry)
      .values({
        orderNumber: candidate,
        store,
        createdAt: Math.floor(Date.now() / 1000),
      })
      .onConflictDoNothing()
      .returning({ orderNumber: orderNumberRegistry.orderNumber });

    if (claimed) return claimed.orderNumber;
  }

  throw new Error("Unable to reserve a unique order number.");
}
