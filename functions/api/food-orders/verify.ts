// ─── POST /api/food-orders/verify ────────────────────────────────────────────
// Called by the frontend after Razorpay payment succeeds.
// 1. Verify HMAC-SHA256 signature (tamper-proof)
// 2. Idempotency check — if already paid, return ok immediately
// 3. Mark food_order as paid
// 4. Return { ok, orderId }

import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { foodOrders } from "../../../drizzle/schema";
import { verifyRazorpaySignatureAsync } from "../../../lib/razorpay";

const verifySchema = z.object({
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
  orderId: z.number().int().positive(),
});

export const onRequestPost = async (context: any) => {
  try {
    const d1 = context.env.DB;
    if (!d1) {
      return Response.json({ error: "Database not available." }, { status: 503 });
    }

    const body = await context.request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = parsed.data;

    // ── 1. Verify Razorpay HMAC-SHA256 signature ──────────────────────────────
    const isValid = await verifyRazorpaySignatureAsync(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      context.env
    );

    if (!isValid) {
      console.error("[/api/food-orders/verify] Signature mismatch for order", orderId);
      return Response.json(
        { error: "Payment verification failed. Possible tampering detected." },
        { status: 400 }
      );
    }

    const db = getDb(d1);

    // ── 2. Fetch the pending food order ───────────────────────────────────────
    const [order] = await db
      .select()
      .from(foodOrders)
      .where(eq(foodOrders.id, orderId))
      .limit(1);

    if (!order) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    // ── 3. Idempotency — already paid ─────────────────────────────────────────
    if (order.paymentStatus === "paid") {
      return Response.json({ ok: true, orderId: order.id });
    }

    // ── 4. Mark as paid ───────────────────────────────────────────────────────
    await db
      .update(foodOrders)
      .set({
        paymentStatus: "paid",
        razorpayPaymentId,
        razorpaySignature,
      })
      .where(eq(foodOrders.id, orderId));

    return Response.json({ ok: true, orderId });
  } catch (err) {
    console.error("[/api/food-orders/verify] Error:", err);
    return Response.json(
      { error: "Failed to verify payment. Please contact support." },
      { status: 500 }
    );
  }
};
