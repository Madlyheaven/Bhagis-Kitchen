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
import { getProductContentBySlug, slugifyProductName } from "../../../lib/product-content";
import { getChocolateSalePrice } from "../../../lib/chocolate-sale";

const cartItemSchema = z.object({
  id: z.string().min(1).max(180),
  name: z.string().min(1).max(180),
  price: z.number().positive().max(100_000),
  quantity: z.number().int().positive().max(25),
  quantityLabel: z.string().max(80).optional(), // e.g. "250g", "10 Piece"
  weightGrams: z.number().int().positive().max(50_000).optional(), // net product weight per variant
  category: z.string().max(120).optional(),
  slug: z.string().max(160).optional(),
  imageKey: z.string().max(500).optional(),
});

const createOrderSchema = z.object({
  customer: z.object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.string().email().optional(),
    phone: z.string().length(10),
    addressLine1: z.string().trim().min(1).max(240),
    addressLine2: z.string().trim().max(240).optional().default(""),
    landmark: z.string().trim().max(160).optional().default(""),
    pincode: z.string().regex(/^\d{6}$/),
    state: z.string().trim().min(1).max(100),
    city: z.string().trim().min(1).max(100),
  }),
  items: z.array(cartItemSchema).min(1).max(25),
  couponCode: z.string().max(80).optional().nullable(),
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

    const { customer, items: requestedItems, couponCode, userId } = parsed.data;

    // Prices, names and weights must come from the server catalog. Cart data is untrusted.
    const resolvedItems = requestedItems.map((item) => {
      const productSlug = item.slug || slugifyProductName(item.name.split(" - ")[0]);
      const product = getProductContentBySlug(productSlug);
      const option = product?.priceOptions.find(
        (candidate) => candidate.quantity === item.quantityLabel
      );
      if (!product || !option) return null;

      return {
        ...item,
        name: `${product.name} - ${option.quantity}`,
        price: getChocolateSalePrice(option.price, product.name).price,
        category: product.category,
        quantityLabel: option.quantity,
        weightGrams: option.weightGrams,
        slug: slugifyProductName(product.name),
      };
    });

    if (resolvedItems.some((item) => item === null)) {
      return Response.json(
        { error: "One or more products or options are no longer available." },
        { status: 400 }
      );
    }
    const items = resolvedItems.filter((item) => item !== null);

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

    // Charge the server-calculated delivery fee unless a valid free-shipping reward applies.
    const grandTotal = Math.ceil(subtotal + shippingFee);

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
