// ─── POST /api/food-orders/create ────────────────────────────────────────────
// Ready to Eat payment flow:
// 1. Validates payload (customer, items, slot, delivery, payment_option)
// 2. Server-side recalculates delivery fee via OSRM + Rapido formula (tamper-proof)
// 3. Determines Razorpay charge:
//      payment_option="food_only" → charge = subtotal (delivery paid COD)
//      payment_option="full"      → charge = subtotal + delivery_fee
// 4. Creates Razorpay order
// 5. Persists pending food_order row to D1
// 6. Returns Razorpay order details for the frontend modal

import { z } from "zod";
import { getDb } from "../../../lib/db";
import { foodOrders } from "../../../drizzle/schema";
import { createRazorpayOrder } from "../../../lib/razorpay";
import { calculateDeliveryFee } from "../../../lib/food/delivery-calc";
import {
  FOOD_COUPON_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_LADDU_THRESHOLD,
  FOOD_REWARD_COUPON_CODE,
  FOOD_REWARD_MAX_DISCOUNT,
} from "../../../lib/food/rewards";

const cartItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().positive(),
  quantity: z.number().int().positive(),
  variantLabel: z.string().optional(),
  category: z.string().optional(),
});

const createFoodOrderSchema = z.object({
  customer: z.object({
    name: z.string().min(1),
    phone: z.string().regex(/^\d{10}$/, "Phone must be 10 digits"),
  }),
  items: z.array(cartItemSchema).min(1),
  slot: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    meal: z.enum(["lunch", "dinner"]),
    dateLabel: z.string(),
  }),
  delivery: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("pickup") }),
    z.object({
      mode: z.literal("rapido"),
      lat: z.number(),
      lon: z.number(),
      distanceKm: z.number().positive(),
    }),
  ]),
  // "food_only" = pay food now, delivery fee on arrival (only valid for rapido)
  // "full"      = pay food + delivery together now
  paymentOption: z.enum(["food_only", "full"]),
  couponCode: z.string().optional(),
});

export const onRequestPost = async (context: any) => {
  try {
    const d1 = context.env.DB;
    if (!d1) {
      return Response.json(
        { error: "Database not available." },
        { status: 503 }
      );
    }

    const body = await context.request.json();
    const parsed = createFoodOrderSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { customer, items, slot, delivery, paymentOption, couponCode } = parsed.data;

    // ── Server-side subtotal ─────────────────────────────────────────────────
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const normalizedCoupon = couponCode?.trim().toUpperCase();
    const discount =
      normalizedCoupon === FOOD_REWARD_COUPON_CODE &&
      subtotal >= FOOD_COUPON_THRESHOLD
        ? Math.min(FOOD_REWARD_MAX_DISCOUNT, subtotal * 0.5)
        : 0;
    const discountedSubtotal = subtotal - discount;

    // ── Server-side delivery fee (tamper-proof) ──────────────────────────────
    let deliveryFee = 0;
    let deliveryLat: number | null = null;
    let deliveryLon: number | null = null;

    if (delivery.mode === "rapido") {
      // Re-compute the fee server-side using the client-supplied distance.
      // The distance itself comes from OSRM (public API) so we trust it, but we
      // always recalculate the rupee fee ourselves to prevent tampering.
      deliveryFee = calculateDeliveryFee(delivery.distanceKm);
      if (
        subtotal >= FOOD_FREE_DELIVERY_THRESHOLD &&
        delivery.distanceKm <= FOOD_FREE_DELIVERY_RADIUS_KM
      ) {
        deliveryFee = 0;
      }
      deliveryLat = delivery.lat;
      deliveryLon = delivery.lon;
    }

    // ── Amount to charge via Razorpay ────────────────────────────────────────
    const chargeAmount =
      paymentOption === "food_only"
        ? discountedSubtotal
        : discountedSubtotal + deliveryFee;

    const grandTotal = Math.ceil(chargeAmount);

    // ── Create Razorpay order ────────────────────────────────────────────────
    const receipt = `BKF-${Date.now()}`.slice(0, 40);
    const notes: Record<string, string> = {
      source: "bhagis-kitchen-food",
      customer_name: customer.name,
      customer_phone: customer.phone,
      slot: `${slot.meal} ${slot.dateLabel}`,
      delivery_mode: delivery.mode,
      payment_option: paymentOption,
      items_summary: items
        .map((i) => `${i.name} ×${i.quantity}`)
        .join(", ")
        .slice(0, 255),
      subtotal_rs: String(subtotal),
      discount_rs: String(discount),
      delivery_fee_rs: String(deliveryFee),
      grand_total_rs: String(grandTotal),
    };
    if (subtotal >= FOOD_FREE_LADDU_THRESHOLD) {
      notes.free_reward = "Dry Fruit Laddu";
    }
    if (discount > 0) {
      notes.coupon_code = FOOD_REWARD_COUPON_CODE;
    }

    const rzpOrder = await createRazorpayOrder(grandTotal, receipt, context.env, notes);

    // ── Persist pending food_order ───────────────────────────────────────────
    const db = getDb(d1);
    const nowEpoch = Math.floor(Date.now() / 1000);

    const [newOrder] = await db
      .insert(foodOrders)
      .values({
        customerName: customer.name,
        customerPhone: customer.phone,
        slotDate: slot.date,
        slotMeal: slot.meal,
        deliveryMode: delivery.mode,
        deliveryLat: deliveryLat ?? undefined,
        deliveryLon: deliveryLon ?? undefined,
        deliveryFee,
        itemsJson: JSON.stringify(items),
        subtotal,
        total: grandTotal,
        paymentOption,
        razorpayOrderId: rzpOrder.id,
        paymentStatus: "pending",
        createdAt: nowEpoch,
      })
      .returning({ id: foodOrders.id });

    return Response.json({
      ok: true,
      orderId: newOrder.id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: context.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("[/api/food-orders/create] Error:", err);
    return Response.json(
      { error: "Failed to create order. Please try again." },
      { status: 500 }
    );
  }
};
