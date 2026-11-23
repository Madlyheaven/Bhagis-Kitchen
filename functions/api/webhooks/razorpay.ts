// ─── POST /api/webhooks/razorpay ──────────────────────────────────────────────
// Source-of-truth handler for Razorpay payment events.
// The client callback (/api/orders/verify) is UX-only; this is the real signal.
//
// Events handled:
//   payment.captured  → confirm order + create Delhivery shipment
//   payment.failed    → mark order as failed
//
// Security: signature verified via HMAC-SHA256 of raw body + webhook secret.
// Set RAZORPAY_WEBHOOK_SECRET in .env and in the Razorpay dashboard webhook config.
//
// Idempotent: checks paymentStatus before mutating — safe on webhook replay.


/* eslint-disable @typescript-eslint/no-explicit-any */

import crypto from "crypto";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { foodOrders, orders, orderStatusHistory } from "../../../drizzle/schema";
import { executePostPaymentTasks } from "../../../lib/post-payment";
import { constantTimeEqual } from "../../../lib/security";
import { buildReadyToEatMessage, notifyOwnerTelegram } from "../../../lib/notify";
import {
  type FoodCouponDatabase,
  finalizeFoodOrderRewards,
} from "../../../lib/food/reward-coupons";
import { consumeFirstBuy } from "../../../lib/shelf-firstbuy";
import { SHELF_PRODUCT_COUPON_CODE } from "../../../lib/shelf-product-coupon";
import type { CheckoutDatabase } from "../../../lib/checkout-idempotency";
import { confirmFoodOrderPayment } from "../../../lib/food/slot-capacity";


/** Verify Razorpay webhook signature (different from payment signature). */
function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return constantTimeEqual(expected, signature);
}

export const onRequestPost = async (context: any) => {
  const req = context.request;
  
  // ── 0. Read raw body BEFORE any parsing ───────────────────────────────────
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const webhookSecret = context.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("[Webhook/Razorpay] RAZORPAY_WEBHOOK_SECRET is not set.");
    return Response.json({ error: "Webhook not configured." }, { status: 500 });
  }

  // ── 1. Verify webhook signature ───────────────────────────────────────────
  if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
    console.warn("[Webhook/Razorpay] Invalid signature — possible spoofing.");
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }

  // ── 2. Parse event ────────────────────────────────────────────────────────
  let event: { event: string; payload: Record<string, any> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  // ── 3. Get D1 binding ─────────────────────────────────────────────────────

  const d1 = context.env.DB;
  if (!d1) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }
  const db = getDb(d1);

  const nowEpoch = Math.floor(Date.now() / 1000);

  // ── 4. Route by event type ────────────────────────────────────────────────
  try {
    switch (event.event) {

      case "payment.captured": {
        const payment = event.payload?.payment?.entity;
        if (!payment) break;

        const razorpayOrderId: string = payment.order_id;
        const razorpayPaymentId: string = payment.id;

        // Find our internal order by Razorpay order ID
        const [order] = await db
          .select()
          .from(orders)
          .where(eq(orders.razorpayOrderId, razorpayOrderId))
          .limit(1);

        if (!order) {
          const [foodOrder] = await db
            .select()
            .from(foodOrders)
            .where(eq(foodOrders.razorpayOrderId, razorpayOrderId))
            .limit(1);

          if (!foodOrder) {
            console.warn("[Webhook/Razorpay] No order found for", razorpayOrderId);
            break;
          }
          if (foodOrder.paymentStatus === "paid") {
            await finalizeFoodOrderRewards(
              d1 as FoodCouponDatabase,
              foodOrder.id,
              foodOrder.customerPhone,
            );
            break;
          }

          if (payment.status !== "captured" || payment.currency !== "INR" ||
              payment.amount !== (foodOrder.totalPaise ?? Math.round(foodOrder.total * 100))) {
            throw new Error("Captured payment does not match the food order.");
          }
          const confirmation = await confirmFoodOrderPayment(d1, foodOrder, { id: razorpayPaymentId });

          context.waitUntil((async () => {
            if (!confirmation.newlyPaid) return;
            try {
              const items = JSON.parse(foodOrder.itemsJson ?? "[]");
              const message = buildReadyToEatMessage({
                orderId: foodOrder.publicOrderId,
                customerName: foodOrder.customerName,
                customerPhone: foodOrder.customerPhone,
                deliveryMode: foodOrder.deliveryMode,
                deliveryLat: foodOrder.deliveryLat,
                deliveryLon: foodOrder.deliveryLon,
                slotDate: foodOrder.slotDate,
                slotMeal: foodOrder.slotMeal,
                subtotal: foodOrder.subtotal,
                discount: foodOrder.discount,
                couponCode: foodOrder.couponCode,
                deliveryFee: foodOrder.deliveryFee,
                total: foodOrder.total,
                paymentOption: foodOrder.paymentOption,
                overCapacity: confirmation.overCapacity,
                items,
              });
              await notifyOwnerTelegram(message, context.env);
            } catch (notificationError) {
              console.error("[Webhook/Razorpay] Food order notification failed:", notificationError);
            }
          })());
          await finalizeFoodOrderRewards(
            d1 as FoodCouponDatabase,
            foodOrder.id,
            foodOrder.customerPhone,
          );
          break;
        }

        // Idempotency — webhook may arrive after verify already ran
        if (order.paymentStatus === "paid") {
          if (order.couponCode === "FIRSTBUY") {
            await consumeFirstBuy(d1 as CheckoutDatabase, order.id);
          }
          console.log("[Webhook/Razorpay] Order already paid:", order.id);
          break;
        }

        if (order.couponCode && SHELF_PRODUCT_COUPON_CODE.test(order.couponCode) &&
            (payment.status !== "captured" || payment.currency !== "INR" ||
             payment.amount !== (order.totalPaise ?? Math.round(order.total * 100)))) {
          throw new Error("Captured payment does not match the gift order.");
        }

        const [confirmed] = await db
          .update(orders)
          .set({
            paymentStatus: "paid",
            razorpayPaymentId,
            status: "confirmed",
            updatedAt: nowEpoch,
          })
          .where(and(eq(orders.id, order.id), ne(orders.paymentStatus, "paid")))
          .returning({ id: orders.id });
        if (!confirmed) break;

        await db.insert(orderStatusHistory).values({
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "confirmed",
          changedBy: "webhook:razorpay",
          note: `payment.captured. Payment ID: ${razorpayPaymentId}`,
          createdAt: nowEpoch,
        });

        if (order.couponCode === "FIRSTBUY") {
          await consumeFirstBuy(d1 as CheckoutDatabase, order.id);
        }

        // ── 5. Post-payment background tasks ──────────────────────────────────────
        // The webhook does not block on background tasks, but context.waitUntil 
        // prevents Cloudflare from killing the isolate early.
        context.waitUntil(executePostPaymentTasks(order.id, context.env));

        break;
      }

      case "payment.failed": {
        const payment = event.payload?.payment?.entity;
        if (!payment) break;

        const razorpayOrderId: string = payment.order_id;

        const [order] = await db
          .select()
          .from(orders)
          .where(eq(orders.razorpayOrderId, razorpayOrderId))
          .limit(1);

        if (!order) {
          const [foodOrder] = await db
            .select()
            .from(foodOrders)
            .where(eq(foodOrders.razorpayOrderId, razorpayOrderId))
            .limit(1);
          if (foodOrder) {
            // A delayed failure for another attempt must never undo a payment.
            await d1.prepare("UPDATE food_orders SET payment_status = 'failed' WHERE id = ?1 AND payment_status = 'pending'")
              .bind(foodOrder.id).run();
          }
          break;
        }
        if (order.paymentStatus === "paid") break;

        const [failed] = await db
          .update(orders)
          .set({
            paymentStatus: "failed",
            status: "pending",
            updatedAt: nowEpoch,
          })
          .where(and(eq(orders.id, order.id), ne(orders.paymentStatus, "paid")))
          .returning({ id: orders.id });
        if (!failed) break;

        await db.insert(orderStatusHistory).values({
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "pending",
          changedBy: "webhook:razorpay",
          note: `payment.failed. Error: ${payment.error_description ?? "unknown"}`,
          createdAt: nowEpoch,
        });
        break;
      }

      default:
        // Unhandled event types — acknowledge receipt without error
        console.log("[Webhook/Razorpay] Unhandled event:", event.event);
    }
  } catch (err) {
    console.error("[Webhook/Razorpay] Handler error:", err);
    // A non-2xx response is intentional: Razorpay must retry transient failures.
    return Response.json({ error: "Webhook processing failed." }, { status: 500 });
  }

  // Always return 200 to Razorpay to acknowledge receipt
  return Response.json({ ok: true });
}
