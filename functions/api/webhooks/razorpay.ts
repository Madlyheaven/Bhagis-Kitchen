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


import crypto from "crypto";
import { eq } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { orders, orderItems, orderStatusHistory } from "../../../drizzle/schema";
import { createDelhiveryShipment } from "../../../lib/delhivery";
import { calculateTotalWeightKg } from "../../../lib/product-weights";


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
  return expected === signature;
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
          console.warn("[Webhook/Razorpay] No order found for", razorpayOrderId);
          break;
        }

        // Idempotency — webhook may arrive after verify already ran
        if (order.paymentStatus === "paid") {
          console.log("[Webhook/Razorpay] Order already paid:", order.id);
          break;
        }

        // Mark confirmed
        await db
          .update(orders)
          .set({
            paymentStatus: "paid",
            razorpayPaymentId,
            status: "confirmed",
            updatedAt: nowEpoch,
          })
          .where(eq(orders.id, order.id));

        await db.insert(orderStatusHistory).values({
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "confirmed",
          changedBy: "webhook:razorpay",
          note: `payment.captured. Payment ID: ${razorpayPaymentId}`,
          createdAt: nowEpoch,
        });

        // Create Delhivery shipment
        try {
          const items = await db
            .select()
            .from(orderItems)
            .where(eq(orderItems.orderId, order.id));

          const addressParts = [
            order.shippingLine1,
            order.shippingLine2,
            order.shippingLandmark,
            order.shippingCity,
            order.shippingState,
          ].filter(Boolean);

          const totalWeightKg = calculateTotalWeightKg(
            items.map((i) => ({
              name: i.productName,
              quantity: i.quantity,
              quantityLabel: i.productName,
            }))
          );

          const shipmentResult = await createDelhiveryShipment({
            orderId: String(order.id),
            customerName: `${order.customerFirstName} ${order.customerLastName}`.trim(),
            customerPhone: order.customerPhone,
            addressLine: addressParts.join(", "),
            pincode: order.shippingPincode,
            state: order.shippingState,
            city: order.shippingCity,
            orderValue: order.total,
            totalWeightKg,
            items: items.map((i) => ({
              name: i.productName,
              quantity: i.quantity,
              price: i.unitPrice,
            })),
            pickupLocation: context.env.DELHIVERY_PICKUP_LOCATION ?? "",
            sellerName: context.env.DELHIVERY_SELLER_NAME ?? "Bhagi's Kitchen",
            sellerAddress: context.env.DELHIVERY_SELLER_ADDRESS ?? "",
            sellerPincode: context.env.DELHIVERY_SELLER_PINCODE ?? "",
            sellerPhone: context.env.DELHIVERY_SELLER_PHONE ?? "",
          }, context.env);


          if (shipmentResult.success && shipmentResult.waybill) {
            await db
              .update(orders)
              .set({
                delhiveryWaybill: shipmentResult.waybill,
                delhiveryTrackingUrl: shipmentResult.trackingUrl,
                status: "processing",
                updatedAt: Math.floor(Date.now() / 1000),
              })
              .where(eq(orders.id, order.id));

            await db.insert(orderStatusHistory).values({
              orderId: order.id,
              fromStatus: "confirmed",
              toStatus: "processing",
              changedBy: "webhook:razorpay",
              note: `Shipment created. AWB: ${shipmentResult.waybill}`,
              createdAt: Math.floor(Date.now() / 1000),
            });
          }
        } catch (dErr) {
          console.error("[Webhook/Razorpay] Delhivery error:", dErr);
        }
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

        if (!order || order.paymentStatus === "paid") break;

        await db
          .update(orders)
          .set({
            paymentStatus: "failed",
            status: "pending",
            updatedAt: nowEpoch,
          })
          .where(eq(orders.id, order.id));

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
    // Still return 200 so Razorpay doesn't retry indefinitely
  }

  // Always return 200 to Razorpay to acknowledge receipt
  return Response.json({ ok: true });
}
