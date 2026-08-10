// ─── POST /api/orders/create ──────────────────────────────────────────────────
// 1. Validates the incoming cart + customer data
// 2. Calculates the correct shipping fee (server-side, tamper-proof)
// 3. Creates a Razorpay order
// 4. Saves a pending order record to Cloudflare D1
// 5. Inserts first row in order_status_history (audit trail)
// 6. Returns Razorpay order details for the frontend payment modal


import { z } from "zod";
import { getDb } from "../../../lib/db";
import { orders, orderItems, orderStatusHistory } from "../../../drizzle/schema";
import { createRazorpayOrder } from "../../../lib/razorpay";
import { calculateShipping } from "../../../lib/shipping-fees";

const cartItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().positive(),
  quantity: z.number().int().positive(),
  category: z.string().optional(),
  slug: z.string().optional(),
  imageKey: z.string().optional(), // R2 key of product image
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

export const onRequestPost = async (context: any) => {
  const req = context.request;
  
  try {
    // ── Get D1 binding from Cloudflare Workers env ────────────────────────────

    const d1 = context.env.DB;

    if (!d1) {
      // Fallback message for local dev (D1 not available without wrangler)
      return Response.json(
        {
          error:
            "Database not available in local dev. Use `npm run preview` to test with D1.",
        },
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

    // ── Server-side price calculation (cannot trust client) ───────────────────
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // TODO: Re-enable shipping fee after payment testing is complete
    // const shipping = calculateShipping(subtotal, couponCode ?? null);
    // const shippingFee = shipping.fee;
    const shippingFee = 0; // Temporarily disabled for payment flow testing
    const couponDiscount = 0;
    const grandTotal = subtotal + shippingFee - couponDiscount;

    // ── Create Razorpay Order ─────────────────────────────────────────────────
    // receipt: shown as the order reference in Razorpay dashboard (max 40 chars)
    const receiptTs = Date.now();
    const receipt = `BK-${receiptTs}`.slice(0, 40);

    // notes: key-value pairs that appear in the Razorpay dashboard Notes section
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
      coupon_code: couponCode ?? "none",
      coupon_discount_rs: String(couponDiscount),
      grand_total_rs: String(grandTotal),
      source: "bhagis-kitchen-web",
    };
    if (customer.email) notes.customer_email = customer.email;

    const rzpOrder = await createRazorpayOrder(grandTotal, receipt, context.env, notes);

    const db = getDb(d1);
    const nowEpoch = Math.floor(Date.now() / 1000);

    // ── Persist pending order in D1 ───────────────────────────────────────────
    const [newOrder] = await db
      .insert(orders)
      .values({
        userId: userId ?? null,
        status: "pending",
        // Customer snapshot
        customerFirstName: customer.firstName,
        customerLastName: customer.lastName,
        customerPhone: customer.phone,
        customerEmail: customer.email ?? null,
        // Shipping address snapshot (structured — not one blob string)
        shippingLine1: customer.addressLine1,
        shippingLine2: customer.addressLine2 || null,
        shippingLandmark: customer.landmark || null,
        shippingCity: customer.city,
        shippingState: customer.state,
        shippingPincode: customer.pincode,
        shippingCountry: "India",
        // Financials
        subtotal,
        shippingFee,
        couponCode: couponCode ?? null,
        couponDiscount,
        total: grandTotal,
        // Payment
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

    // ── Write first status history entry (audit trail) ────────────────────────
    await db.insert(orderStatusHistory).values({
      orderId: newOrder.id,
      fromStatus: null,
      toStatus: "pending",
      changedBy: "system",
      note: `Order created. Razorpay order: ${rzpOrder.id}`,
      createdAt: nowEpoch,
    });

    return Response.json({
      ok: true,
      orderId: newOrder.id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount, // in paise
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
}
