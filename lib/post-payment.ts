import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { orders, orderItems, orderStatusHistory } from "../drizzle/schema";
import { notifyOwnerTelegram, buildShelfLifeMessage } from "./notify";
import { createDelhiveryShipment } from "./delhivery";
import { calculateTotalWeightKg } from "./product-weights";

const extractVariantLabel = (productName: string) => {
  const idx = productName.lastIndexOf(" - ");
  return idx >= 0 ? productName.slice(idx + 3) : "";
};

export async function executePostPaymentTasks(
  orderId: number,
  env: Record<string, string | undefined>
) {
  try {
    const db = getDb(env.DB as any);
    
    // Fetch the latest order state
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      console.error("[postPayment] Order not found:", orderId);
      return;
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    // ── 1. Telegram owner notification ──────────────────────────────────────────
    const telegramMsg = buildShelfLifeMessage({
      orderId: order.publicOrderId,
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
    await notifyOwnerTelegram(telegramMsg, env);

    // ── 2. Delhivery shipment creation ──────────────────────────────────────────
    
    // Skip Delhivery if it's already generated (idempotency safety net)
    if (order.delhiveryWaybill) {
      console.log(`[postPayment] Order ${orderId} already has AWB: ${order.delhiveryWaybill}`);
      return;
    }

    const addressParts = [
      order.shippingLine1,
      order.shippingLine2,
      order.shippingLandmark,
      order.shippingCity,
      order.shippingState,
    ].filter(Boolean);
    const addressLine = addressParts.join(", ");

    const totalWeightKg = calculateTotalWeightKg(
      items.map((i) => ({
        name: i.productName,
        quantity: i.quantity,
        quantityLabel: extractVariantLabel(i.productName),
      }))
    );

    const shipmentResult = await createDelhiveryShipment({
      orderId: String(order.publicOrderId),
      customerName: `${order.customerFirstName} ${order.customerLastName}`.trim(),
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
      pickupLocation: env.DELHIVERY_PICKUP_LOCATION ?? "",
      sellerName: env.DELHIVERY_SELLER_NAME ?? "Bhagi's Kitchen",
      sellerAddress: env.DELHIVERY_SELLER_ADDRESS ?? "",
      sellerPincode: env.DELHIVERY_SELLER_PINCODE ?? "",
      sellerPhone: env.DELHIVERY_SELLER_PHONE ?? "",
    }, env);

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
        "[postPayment] Delhivery Shipment creation failed for order",
        orderId,
        shipmentResult.error
      );
    }
  } catch (bgErr) {
    console.error("[postPayment] Background task error:", bgErr);
  }
}
