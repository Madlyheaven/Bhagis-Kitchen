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
import { notifyOwnerTelegram, buildReadyToEatMessage } from "../../../lib/notify";
import {
  type FoodCouponDatabase,
  finalizeFoodOrderRewards,
} from "../../../lib/food/reward-coupons";
import { createRewardWalletToken } from "../../../lib/food/reward-wallet-token";

const verifySchema = z.object({
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
  orderId: z.number().int().positive(),
});

// Cloudflare Pages injects this runtime context.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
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

    if (order.razorpayOrderId !== razorpayOrderId) {
      console.error("[/api/food-orders/verify] Razorpay order mismatch", {
        orderId,
        expected: order.razorpayOrderId,
        received: razorpayOrderId,
      });
      return Response.json(
        { error: "Payment does not match this order." },
        { status: 400 },
      );
    }

    // ── 3. Idempotency — already paid ─────────────────────────────────────────
    if (order.paymentStatus === "paid") {
      const rewards = await finalizeFoodOrderRewards(
        d1 as FoodCouponDatabase,
        order.id,
        order.customerPhone,
      );
      const walletSecret = context.env.ORDER_TOKEN_SECRET ?? context.env.RAZORPAY_KEY_SECRET;
      const rewardWalletToken = walletSecret
        ? await createRewardWalletToken(order.customerPhone, walletSecret)
        : null;
      return Response.json({
        ok: true,
        orderId: order.id,
        publicOrderId: order.publicOrderId,
        ...rewards,
        rewardWalletToken,
        customerOrdersToken: rewardWalletToken,
      });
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

    const rewards = await finalizeFoodOrderRewards(
      d1 as FoodCouponDatabase,
      orderId,
      order.customerPhone,
    );
    const walletSecret = context.env.ORDER_TOKEN_SECRET ?? context.env.RAZORPAY_KEY_SECRET;
    const rewardWalletToken = walletSecret
      ? await createRewardWalletToken(order.customerPhone, walletSecret)
      : null;

    // ── 5. Telegram owner notification (non-blocking) ───────────────────────────
    const notificationTask = (async () => {
      try {
        // itemsJson is a JSON string stored at order creation time
        const items = JSON.parse(order.itemsJson ?? "[]") as {
          name: string;
          quantity: number;
          price: number;
          variantLabel?: string;
        }[];

        const msg = buildReadyToEatMessage({
          orderId: order.publicOrderId,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          deliveryMode: order.deliveryMode,
          deliveryLat: order.deliveryLat,
          deliveryLon: order.deliveryLon,
          slotDate: order.slotDate,
          slotMeal: order.slotMeal,
          subtotal: order.subtotal,
          discount: order.discount,
          couponCode: order.couponCode,
          deliveryFee: order.deliveryFee,
          total: order.total,
          paymentOption: order.paymentOption,
          items,
        });

        await notifyOwnerTelegram(msg, context.env);
      } catch (err) {
        // Never block order processing on a notification failure
        console.error("[food-orders/verify] Telegram notification error:", err);
      }
    })();

    if (typeof context.waitUntil === "function") {
      context.waitUntil(notificationTask);
    } else {
      await notificationTask;
    }

    return Response.json({
      ok: true,
      orderId,
      publicOrderId: order.publicOrderId,
      ...rewards,
      rewardWalletToken,
      customerOrdersToken: rewardWalletToken,
    });
  } catch (err) {
    console.error("[/api/food-orders/verify] Error:", err);
    return Response.json(
      { error: "Failed to verify payment. Please contact support." },
      { status: 500 }
    );
  }
};
