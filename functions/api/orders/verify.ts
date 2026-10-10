// ─── POST /api/orders/verify ──────────────────────────────────────────────────
// Called by the frontend after Razorpay payment succeeds (client callback).
// This is the UX-path verifier. Webhooks (/api/webhooks/razorpay) are the
// source of truth, but we run the same logic here for immediate UX response.
//
// 1. Verify HMAC-SHA256 signature (tamper-proof — client callback ≠ proof)
// 2. Idempotency check — if already paid, return ok immediately
// 3. Mark order as confirmed + store payment IDs
// 4. Insert order_status_history row
// 5. Attempt Delhivery shipment (non-blocking — order confirmed even if it fails)
// 6. Return { ok, orderId } for redirect to /order-confirmation/[id]


/* eslint-disable @typescript-eslint/no-explicit-any */

import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { orders, orderStatusHistory } from "../../../drizzle/schema";
import { verifyRazorpaySignatureAsync } from "../../../lib/razorpay";
import { generateOrderToken } from "../../../lib/order-token";
import { createCustomerAccessToken } from "../../../lib/customer-access-token";
import { executePostPaymentTasks } from "../../../lib/post-payment";
import { consumeFirstBuy } from "../../../lib/shelf-firstbuy";
import type { CheckoutDatabase } from "../../../lib/checkout-idempotency";


const verifySchema = z.object({
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
  /** Our internal DB order ID (returned from /api/orders/create) */
  orderId: z.number().int().positive(),
});

export const onRequestPost = async (context: any) => {
  const req = context.request;
  
  try {
    // ── Get D1 binding ────────────────────────────────────────────────────────

    const d1 = context.env.DB;
    if (!d1) {
      return Response.json(
        { error: "Database not available." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } =
      parsed.data;

    // ── 1. Verify Razorpay HMAC-SHA256 signature ──────────────────────────────
    const isValid = await verifyRazorpaySignatureAsync(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      context.env
    );

    if (!isValid) {
      console.error(
        "[/api/orders/verify] Signature mismatch for order",
        orderId
      );
      return Response.json(
        { error: "Payment verification failed. Possible tampering detected." },
        { status: 400 }
      );
    }

    const db = getDb(d1);

    // ── 2. Fetch the pending order ────────────────────────────────────────────
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.razorpayOrderId !== razorpayOrderId) {
      return Response.json(
        { error: "Payment does not match this order." },
        { status: 400 }
      );
    }

    const tokenSecret = context.env.ORDER_TOKEN_SECRET ?? context.env.RAZORPAY_KEY_SECRET;
    if (!tokenSecret) {
      console.error("[/api/orders/verify] Order token secret is not configured.");
      return Response.json({ error: "Order confirmation is not configured." }, { status: 500 });
    }
    const confirmationToken = await generateOrderToken(
      `confirmation:${razorpayOrderId}`,
      tokenSecret
    );
    const trackingToken = await generateOrderToken(`tracking:${order.id}`, tokenSecret);
    const customerOrdersToken = await createCustomerAccessToken(
      order.customerPhone,
      tokenSecret,
    );

    // ── 3. Idempotency — already processed (e.g. webhook beat us here) ────────
    if (order.paymentStatus === "paid") {
      if (order.couponCode === "FIRSTBUY") {
        await consumeFirstBuy(d1 as CheckoutDatabase, order.id);
      }
      return Response.json({
        ok: true,
        orderId: order.id,
        publicOrderId: order.publicOrderId,
        confirmationToken,
        trackingToken,
        customerOrdersToken,
      });
    }

    const nowEpoch = Math.floor(Date.now() / 1000);

    // ── 4. Mark order confirmed ───────────────────────────────────────────────
    await db
      .update(orders)
      .set({
        paymentStatus: "paid",
        razorpayPaymentId,
        razorpaySignature,
        status: "confirmed",
        updatedAt: nowEpoch,
      })
      .where(eq(orders.id, orderId));

    // ── 5. Audit trail ────────────────────────────────────────────────────────
    await db.insert(orderStatusHistory).values({
      orderId,
      fromStatus: order.status,
      toStatus: "confirmed",
      changedBy: "system:verify",
      note: `Payment verified. Razorpay payment ID: ${razorpayPaymentId}`,
      createdAt: nowEpoch,
    });

    // ── 6. Post-payment background tasks (non-blocking) ──────────────────────
    context.waitUntil(executePostPaymentTasks(orderId, context.env));

    return Response.json({
      ok: true,
      orderId,
      publicOrderId: order.publicOrderId,
      confirmationToken,
      trackingToken,
      customerOrdersToken,
    });

    if (order.couponCode === "FIRSTBUY") {
      await consumeFirstBuy(d1 as CheckoutDatabase, orderId);
    }
  } catch (err) {
    console.error("[/api/orders/verify] Error:", err);
    return Response.json(
      { error: "Failed to verify payment. Please contact support." },
      { status: 500 }
    );
  }
}
