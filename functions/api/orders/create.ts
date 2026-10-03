// ─── POST /api/orders/create ──────────────────────────────────────────────────
// 1. Validates the incoming cart + customer data
// 2. Calculates shipping via Delhivery (server-side, tamper-proof)
// 3. Applies FREESHIPPING coupon if subtotal ≥ ₹1499
// 4. Creates a Razorpay order
// 5. Saves a pending order record to Cloudflare D1
// 6. Inserts first row in order_status_history (audit trail)
// 7. Returns Razorpay order details for the frontend payment modal

import { z } from "zod";
import { getDb } from "../../../lib/db";
import { orders, orderItems, orderStatusHistory } from "../../../drizzle/schema";
import { createRazorpayOrder } from "../../../lib/razorpay";
import { getDelhiveryRate } from "../../../lib/delhivery";
import { calculateTotalWeightKg } from "../../../lib/product-weights";
import { FREE_SHIPPING_THRESHOLD } from "../../../lib/services/shipping-fees";
import { reserveOrderNumber } from "../../../lib/order-number";

const cartItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().positive(),
  quantity: z.number().int().positive(),
  quantityLabel: z.string().optional(), // e.g. "250g", "10 Piece"
  weightGrams: z.number().int().positive().optional(), // net product weight per variant
  category: z.string().optional(),
  slug: z.string().optional(),
  imageKey: z.string().optional(),
});

const createOrderSchema = z.object({
  customer: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email().optional(),
    phone: z.string().length(10),
    addressLine1: z.string().min(1),
    addressLine2: z.string().optional().default(""),
    landmark: z.string().optional().default(""),
    pincode: z.string().length(6),
    state: z.string().min(1),
    city: z.string().min(1),
  }),
  items: z.array(cartItemSchema).min(1),
  couponCode: z.string().optional().nullable(),
  userId: z.number().int().optional().nullable(),
});

// Cloudflare Pages injects this runtime context.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequestPost = async (context: any) => {
  const req = context.request;

  try {
    const d1 = context.env.DB;
    if (!d1) {
      return Response.json(
        { error: "Database not available in local dev. Use `npm run preview` to test with D1." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { customer, items, couponCode, userId } = parsed.data;

    // ── Server-side subtotal ─────────────────────────────────────────────────
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const activeCoupon =
      couponCode?.trim().toUpperCase() === "FREESHIPPING" &&
      subtotal >= FREE_SHIPPING_THRESHOLD
        ? "FREESHIPPING"
        : null;

    // ── Shipping fee (Delhivery, server-side, tamper-proof) ─────────────────
    let shippingFee = 0;
    let couponDiscount = 0;
    const isFreeShipping = activeCoupon === "FREESHIPPING";

    const totalWeightKg = calculateTotalWeightKg(
      items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        quantityLabel: i.quantityLabel ?? i.name,
        weightGrams: i.weightGrams,     // prefer variant weight from cart
      }))
    );

    const rateResult = await getDelhiveryRate(
      { weightKg: totalWeightKg, destinationPin: customer.pincode },
      context.env
    );

    // Preserve the quoted fee as the coupon saving while charging zero shipping.
    couponDiscount = isFreeShipping ? rateResult.fee : 0;
    shippingFee = isFreeShipping ? 0 : rateResult.fee;

    // TODO: restore `+ shippingFee` before go-live — removed temporarily for testing
    const grandTotal = Math.ceil(subtotal);

    // ── Create Razorpay Order ─────────────────────────────────────────────────
    const db = getDb(d1);
    const publicOrderId = await reserveOrderNumber(db, "shelf");
    const receipt = `BK-${publicOrderId}`;

    const notes: Record<string, string> = {
      customer_name: `${customer.firstName} ${customer.lastName}`.trim(),
      customer_phone: customer.phone,
      shipping_city: customer.city,
      shipping_state: customer.state,
      shipping_pincode: customer.pincode,
      item_count: String(items.length),
      item_names: items.map((i) => `${i.name} ×${i.quantity}`).join(", ").slice(0, 255),
      subtotal_rs: String(subtotal),
      shipping_fee_rs: String(shippingFee),
      coupon_code: activeCoupon ?? "none",
      grand_total_rs: String(grandTotal),
      order_number: String(publicOrderId),
      source: "bhagis-kitchen-web",
    };
    if (customer.email) notes.customer_email = customer.email;

    const rzpOrder = await createRazorpayOrder(grandTotal, receipt, context.env, notes);

    const nowEpoch = Math.floor(Date.now() / 1000);

    // ── Persist pending order ─────────────────────────────────────────────────
    const [newOrder] = await db
      .insert(orders)
      .values({
        publicOrderId,
        userId: userId ?? null,
        status: "pending",
        customerFirstName: customer.firstName,
        customerLastName: customer.lastName,
        customerPhone: customer.phone,
        customerEmail: customer.email ?? null,
        shippingLine1: customer.addressLine1,
        shippingLine2: customer.addressLine2 || null,
        shippingLandmark: customer.landmark || null,
        shippingCity: customer.city,
        shippingState: customer.state,
        shippingPincode: customer.pincode,
        shippingCountry: "India",
        subtotal,
        shippingFee,
        couponCode: activeCoupon,
        couponDiscount,
        total: grandTotal,
        razorpayOrderId: rzpOrder.id,
        paymentStatus: "pending",
        paymentMethod: "razorpay",
        createdAt: nowEpoch,
        updatedAt: nowEpoch,
      })
      .returning({ id: orders.id });

    // ── Persist order items ───────────────────────────────────────────────────
    await db.insert(orderItems).values(
      items.map((item) => ({
        orderId: newOrder.id,
        productName: item.name,
        productSlug: item.slug ?? null,
        imageKey: item.imageKey ?? null,
        quantity: item.quantity,
        unitPrice: item.price,
        totalPrice: item.price * item.quantity,
      }))
    );

    // ── Audit trail ───────────────────────────────────────────────────────────
    await db.insert(orderStatusHistory).values({
      orderId: newOrder.id,
      fromStatus: null,
      toStatus: "pending",
      changedBy: "system",
      note: `Order created. Razorpay order: ${rzpOrder.id}. Shipping: ₹${shippingFee}`,
      createdAt: nowEpoch,
    });

    return Response.json({
      ok: true,
      orderId: newOrder.id,
      publicOrderId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: context.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("[/api/orders/create] Error:", err);
    return Response.json(
      { error: "Failed to create order. Please try again." },
      { status: 500 }
    );
  }
};
