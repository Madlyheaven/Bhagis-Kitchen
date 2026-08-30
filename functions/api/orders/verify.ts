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


import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { orders, orderItems, orderStatusHistory } from "../../../drizzle/schema";
import { verifyRazorpaySignature } from "../../../lib/razorpay";
import { createDelhiveryShipment } from "../../../lib/delhivery";
import { calculateTotalWeightKg } from "../../../lib/product-weights";
import { notifyOwnerTelegram, buildShelfLifeMessage } from "../../../lib/notify";
import { generateOrderToken } from "../../../lib/order-token";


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
    const isValid = verifyRazorpaySignature(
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

    // ── 3. Idempotency — already processed (e.g. webhook beat us here) ────────
    if (order.paymentStatus === "paid") {
      return Response.json({ ok: true, orderId: order.id });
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
    void (async () => {
      try {
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        // ── 6a. Telegram owner notification ───────────────────────────────────
        const telegramMsg = buildShelfLifeMessage({
          orderId,
          customerFirstName: order.customerFirstName,
          customerLastName: order.customerLastName,
          customerPhone: order.customerPhone,
          shippingLine1: order.shippingLine1,
          shippingLine2: order.shippingLine2,
          shippingCity: order.shippingCity,
          shippingState: order.shippingState,
          shippingPincode: order.shippingPincode,
          subtotal: order.subtotal,
          shippingFee: order.shippingFee,
          couponDiscount: order.couponDiscount,
          total: order.total,
          items: items.map((i) => ({
            productName: i.productName,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
        });
        await notifyOwnerTelegram(telegramMsg, context.env);

        // ── 6b. Delhivery shipment creation ────────────────────────────────────
        const addressParts = [
          order.shippingLine1,
          order.shippingLine2,
          order.shippingLandmark,
          order.shippingCity,
          order.shippingState,
        ].filter(Boolean);
        const addressLine = addressParts.join(", ");

        // Product names in DB: "Roasted Almond Choclates - 10 Piece"
        // calculateTotalWeightKg needs the bare name + variant label separately.
        const extractVariantLabel = (productName: string) => {
          const idx = productName.lastIndexOf(" - ");
          return idx >= 0 ? productName.slice(idx + 3) : "";
        };

        const totalWeightKg = calculateTotalWeightKg(
          items.map((i) => ({
            name: i.productName,
            quantity: i.quantity,
            quantityLabel: extractVariantLabel(i.productName),
          }))
        );

        const shipmentResult = await createDelhiveryShipment({
          orderId: String(orderId),
          customerName:
            `${order.customerFirstName} ${order.customerLastName}`.trim(),
          customerPhone: order.customerPhone,
          addressLine,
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
          sellerName:
            context.env.DELHIVERY_SELLER_NAME ?? "Bhagi's Kitchen",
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
            .where(eq(orders.id, orderId));

          await db.insert(orderStatusHistory).values({
            orderId,
            fromStatus: "confirmed",
            toStatus: "processing",
            changedBy: "system:delhivery",
            note: `Shipment created. AWB: ${shipmentResult.waybill}`,
            createdAt: Math.floor(Date.now() / 1000),
          });
        } else {
          console.error(
            "[Delhivery] Shipment creation failed for order",
            orderId,
            shipmentResult.error
          );
        }
      } catch (bgErr) {
        // Do NOT fail the user's experience — order is paid and confirmed.
        console.error("[verify] Background task error:", bgErr);
      }
    })();

    // Generate a signed token so only the paying customer can view this order
    const secret = context.env.ORDER_TOKEN_SECRET ?? "dev-fallback-secret-change-in-prod";
    const confirmToken = await generateOrderToken(orderId, secret);

    return Response.json({ ok: true, orderId, confirmToken });
  } catch (err) {
    console.error("[/api/orders/verify] Error:", err);
    return Response.json(
      { error: "Failed to verify payment. Please contact support." },
      { status: 500 }
    );
  }
}
