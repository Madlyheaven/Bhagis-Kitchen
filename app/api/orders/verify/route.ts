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

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders, orderItems, orderStatusHistory } from "@/drizzle/schema";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { createDelhiveryShipment } from "@/lib/delhivery";

const verifySchema = z.object({
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
  /** Our internal DB order ID (returned from /api/orders/create) */
  orderId: z.number().int().positive(),
});

export async function POST(req: NextRequest) {
  try {
    // ── Get D1 binding ────────────────────────────────────────────────────────

    const d1 = (req as any).cf?.env?.DB as any | undefined;
    if (!d1) {
      return NextResponse.json(
        { error: "Database not available." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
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
      razorpaySignature
    );

    if (!isValid) {
      console.error(
        "[/api/orders/verify] Signature mismatch for order",
        orderId
      );
      return NextResponse.json(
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
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    // ── 3. Idempotency — already processed (e.g. webhook beat us here) ────────
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ ok: true, orderId: order.id });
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

    // ── 6. Create Delhivery shipment (non-blocking — catch all errors) ─────────
    void (async () => {
      try {
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        // Build address from structured fields (new schema)
        const addressParts = [
          order.shippingLine1,
          order.shippingLine2,
          order.shippingLandmark,
          order.shippingCity,
          order.shippingState,
        ].filter(Boolean);
        const addressLine = addressParts.join(", ");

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
          items: items.map((i) => ({
            name: i.productName,
            quantity: i.quantity,
            price: i.unitPrice,
          })),
          pickupLocation: process.env.DELHIVERY_PICKUP_LOCATION ?? "",
          sellerName:
            process.env.DELHIVERY_SELLER_NAME ?? "Bhagi's Kitchen",
          sellerAddress: process.env.DELHIVERY_SELLER_ADDRESS ?? "",
          sellerPincode: process.env.DELHIVERY_SELLER_PINCODE ?? "",
          sellerPhone: process.env.DELHIVERY_SELLER_PHONE ?? "",
        });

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
      } catch (delhiveryErr) {
        // Do NOT fail the user's experience — order is paid and confirmed.
        // Can create shipment manually from Delhivery dashboard.
        console.error("[Delhivery] Unexpected error:", delhiveryErr);
      }
    })();

    return NextResponse.json({ ok: true, orderId });
  } catch (err) {
    console.error("[/api/orders/verify] Error:", err);
    return NextResponse.json(
      { error: "Failed to verify payment. Please contact support." },
      { status: 500 }
    );
  }
}
