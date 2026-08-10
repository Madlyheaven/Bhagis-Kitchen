// ─── Bhagi's Kitchen — Razorpay Server-Side Helper ───────────────────────────
// Uses the official `razorpay` npm package on the server side.
// Never import this file in client components — it exposes the secret key.
//
// NOTE: In Cloudflare Workers, Secrets are NOT available via process.env.
// They must be accessed via context.env at request time. All functions here
// accept an `env` parameter (context.env) for this reason.

import Razorpay from "razorpay";
import crypto from "crypto";

function getRazorpayClient(env: Record<string, string | undefined>) {
  const key_id = env.RAZORPAY_KEY_ID;
  const key_secret = env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error("RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured in Cloudflare environment.");
  }

  return new Razorpay({ key_id, key_secret });
}

/**
 * Creates a Razorpay order.
 * @param amountRs — The order total in **rupees** (not paise). Will be multiplied by 100.
 * @param receipt — A unique receipt identifier (our internal order reference).
 * @param env — context.env from the Cloudflare Worker (contains secrets).
 * @param notes — Key-value pairs that appear in the Razorpay dashboard Notes section.
 */
export async function createRazorpayOrder(
  amountRs: number,
  receipt: string,
  env: Record<string, string | undefined>,
  notes?: Record<string, string>
) {
  const client = getRazorpayClient(env);
  const order = await client.orders.create({
    amount: Math.round(amountRs * 100), // Razorpay expects paise
    currency: "INR",
    receipt,
    notes: notes ?? {},
  });
  return order;
}

/**
 * Verifies the Razorpay payment signature using HMAC-SHA256.
 * This MUST be called server-side before marking an order as paid.
 *
 * @param env — context.env from the Cloudflare Worker (contains secrets).
 * @returns true if the signature is valid, false otherwise.
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  env: Record<string, string | undefined>
): boolean {
  const key_secret = env.RAZORPAY_KEY_SECRET;
  if (!key_secret) {
    throw new Error("RAZORPAY_KEY_SECRET is not configured in Cloudflare environment.");
  }
  const body = razorpayOrderId + "|" + razorpayPaymentId;
  const expectedSignature = crypto
    .createHmac("sha256", key_secret)
    .update(body)
    .digest("hex");
  return expectedSignature === razorpaySignature;
}
