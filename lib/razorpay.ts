// ─── Bhagi's Kitchen — Razorpay Server-Side Helper ───────────────────────────
// Uses the official `razorpay` npm package on the server side.
// Never import this file in client components — it exposes the secret key.

import Razorpay from "razorpay";
import crypto from "crypto";

const key_id = process.env.RAZORPAY_KEY_ID || "dummy_key_id";
const key_secret = process.env.RAZORPAY_KEY_SECRET || "dummy_key_secret";

if (!process.env.RAZORPAY_KEY_ID && process.env.NODE_ENV === "production") {
  console.warn("WARNING: Razorpay environment variables are missing.");
}

export const razorpay = new Razorpay({
  key_id,
  key_secret,
});

/**
 * Creates a Razorpay order.
 * @param amountRs — The order total in **rupees** (not paise). Will be multiplied by 100.
 * @param receipt — A unique receipt identifier (our internal order reference).
 */
export async function createRazorpayOrder(amountRs: number, receipt: string) {
  const order = await razorpay.orders.create({
    amount: Math.round(amountRs * 100), // Razorpay expects paise
    currency: "INR",
    receipt,
  });
  return order;
}

/**
 * Verifies the Razorpay payment signature using HMAC-SHA256.
 * This MUST be called server-side before marking an order as paid.
 *
 * @returns true if the signature is valid, false otherwise.
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  const body = razorpayOrderId + "|" + razorpayPaymentId;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest("hex");
  return expectedSignature === razorpaySignature;
}
