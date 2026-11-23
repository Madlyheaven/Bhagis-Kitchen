// ─── POST /api/orders/create ──────────────────────────────────────────────────
// 1. Validates the incoming cart + customer data
// 2. Calculates shipping via Delhivery (server-side, tamper-proof)
// 3. Applies the automatic free-shipping reward at Rs.1,299 and stacks coupons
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
import {
  applyShippingCoupon,
  FREE_SHIPPING_THRESHOLD,
  hasFreeShelfShipping,
} from "../../../lib/services/shipping-fees";
import { reserveOrderNumber } from "../../../lib/order-number";
import { getProductContentBySlug, slugifyProductName } from "../../../lib/product-content";
import {
  getFreeShelfItem,
  getShelfCouponOptionId,
  SHELF_PRODUCT_COUPON_CODE,
  type ShelfCouponOffer,
} from "../../../lib/shelf-product-coupon";
import {
  abortShelfGiftCheckout,
  canResumeShelfGiftCheckout,
  completeShelfGiftCheckout,
  getAvailableShelfCoupon,
  reserveShelfProductCoupon,
} from "../../../lib/shelf-product-coupon-ledger";

import {
  abandonCheckout,
  claimCheckout,
  completeCheckout,
  type CheckoutDatabase,
} from "../../../lib/checkout-idempotency";
import {
  attachFirstBuy,
  releaseFirstBuy,
  reserveFirstBuy,
} from "../../../lib/shelf-firstbuy";

const GIFT_CHECKOUT_UNAVAILABLE = "This gift code expired or was claimed by another checkout.";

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
    phone: z.string().regex(/^\d{10}$/),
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
  idempotencyKey: z.string().uuid(),
});

// Cloudflare Pages injects this runtime context.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequestPost = async (context: any) => {
  const req = context.request;
  let idempotencyOwner: { key: string; requestHash: string } | null = null;
  let checkoutRequestHash: string | null = null;
  let firstBuyReservationToken: string | null = null;
  let giftReservationToken: string | null = null;
  let persistedOrderId: number | null = null;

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

    const { customer, items: requestedItems, couponCode, userId, idempotencyKey } = parsed.data;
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
        price: option.price,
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
    const submittedCoupon = couponCode?.trim().toUpperCase() || null;
    // Older open checkout tabs may still submit the retired code. Treat it as
    // no coupon because the Rs.1,299 shipping reward is now automatic.
    const normalizedCoupon =
      submittedCoupon === "FREESHIPPING" ? null : submittedCoupon;
    let activeCoupon: string | null = null;
    let orderDiscount = 0;
    let freeItem: ShelfCouponOffer | null = null;
    const giftCode = normalizedCoupon && SHELF_PRODUCT_COUPON_CODE.test(normalizedCoupon)
      ? normalizedCoupon
      : null;
    if (normalizedCoupon && !giftCode) {
      const validation = applyShippingCoupon(normalizedCoupon, subtotal);
      if (!validation.success) {
        return Response.json({ error: validation.message }, { status: 400 });
      }
      activeCoupon = normalizedCoupon;
      orderDiscount = validation.orderDiscount;
    }

    // ── Shipping fee (Delhivery, server-side, tamper-proof) ─────────────────
    const totalWeightKg = calculateTotalWeightKg(
      items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        quantityLabel: i.quantityLabel ?? i.name,
        weightGrams: i.weightGrams,     // prefer variant weight from cart
      }))
    );

    const checkoutClaim = await claimCheckout(d1 as CheckoutDatabase, {
      key: idempotencyKey,
      store: "shelf",
      payload: parsed.data,
    });
    if (checkoutClaim.kind === "replay") {
      const orderId = checkoutClaim.response.orderId;
      if (giftCode && (
        typeof orderId !== "number" ||
        !(await canResumeShelfGiftCheckout(d1, giftCode, orderId))
      )) {
        return Response.json({ error: "This gift checkout has expired." }, { status: 409 });
      }
      return Response.json(checkoutClaim.response);
    }
    if (checkoutClaim.kind === "conflict") {
      return Response.json({
        error: giftCode
          ? "This gift checkout already has an order. Restore the original cart and delivery details to retry payment."
          : checkoutClaim.message,
      }, { status: 409 });
    }
    if (checkoutClaim.kind === "processing") {
      return Response.json(
        { error: "This checkout is already being created. Please wait a moment and retry." },
        { status: 409 },
      );
    }
    checkoutRequestHash = checkoutClaim.requestHash;
    idempotencyOwner = { key: idempotencyKey, requestHash: checkoutClaim.requestHash };

    if (giftCode) {
      const offers = await getAvailableShelfCoupon(d1, giftCode);
      freeItem = offers ? getFreeShelfItem(
        items.map((item) => getShelfCouponOptionId(item.slug, item.quantityLabel)),
        offers,
      ) : null;
      if (!freeItem) {
        await abandonCheckout(d1, idempotencyKey, checkoutClaim.requestHash);
        return Response.json(
          { error: offers ? "Add an eligible product option to use this gift code." : "This gift code is invalid, expired or already in use." },
          { status: 400 },
        );
      }
      activeCoupon = giftCode;
      orderDiscount = freeItem.price;
    }

    const shippingSubtotal = freeItem ? subtotal - orderDiscount : subtotal;
    const automaticFreeShipping = shippingSubtotal >= FREE_SHIPPING_THRESHOLD;
    const firstBuyFreeShipping = activeCoupon === "FIRSTBUY";
    const isFreeShipping = hasFreeShelfShipping(shippingSubtotal, activeCoupon);
    const rateResult = await getDelhiveryRate(
      { weightKg: totalWeightKg, destinationPin: customer.pincode },
      context.env,
    );
    if (giftCode && !isFreeShipping && !(rateResult.fee > 0 && Number.isFinite(rateResult.fee))) {
      await abandonCheckout(d1, idempotencyKey, checkoutClaim.requestHash);
      return Response.json({ error: "Could not quote delivery for this order. Please try again." }, { status: 503 });
    }

    if (activeCoupon === "FIRSTBUY") {
      const reservation = await reserveFirstBuy(
        d1 as CheckoutDatabase,
        customer.phone,
        idempotencyKey,
      );
      if (!reservation.reserved) {
        await abandonCheckout(d1 as CheckoutDatabase, idempotencyKey, checkoutClaim.requestHash);
        idempotencyOwner = null;
        return Response.json({ error: reservation.message }, { status: 400 });
      }
      firstBuyReservationToken = reservation.token;
    }

    if (giftCode) {
      giftReservationToken = await reserveShelfProductCoupon(d1, giftCode);
      if (!giftReservationToken) {
        await abandonCheckout(d1, idempotencyKey, checkoutClaim.requestHash);
        return Response.json({ error: GIFT_CHECKOUT_UNAVAILABLE }, { status: 409 });
      }
    }

    const shippingSaving = isFreeShipping ? rateResult.fee : 0;
    const couponDiscount = orderDiscount;
    const totalSavings = orderDiscount + shippingSaving;
    const shippingFee = isFreeShipping ? 0 : rateResult.fee;

    // Charge the server-calculated delivery fee unless a valid free-shipping reward applies.
    const grandTotal = Math.ceil(subtotal - orderDiscount + shippingFee);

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
      coupon_code: giftCode ? "FREE_SHELF_ITEM" : (activeCoupon ?? "none"),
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
        idempotencyKey,
        normalizedPhone: `+91${customer.phone.replace(/\D/g, "").slice(-10)}`,
        subtotalPaise: Math.round(subtotal * 100),
        shippingFeePaise: Math.round(shippingFee * 100),
        couponDiscountPaise: Math.round(couponDiscount * 100),
        totalPaise: Math.round(grandTotal * 100),
        promotionSnapshotJson: JSON.stringify({
          couponCode: activeCoupon,
          merchandiseDiscount: orderDiscount,
          ...(freeItem ? { freeItem: { ...freeItem, quantity: 1 } } : {}),
          shippingBeforeDiscount: rateResult.fee,
          shippingCharged: shippingFee,
          shippingReward: firstBuyFreeShipping
            ? "FIRSTBUY"
            : automaticFreeShipping
              ? "AUTO_FREE_SHIPPING_1299"
              : null,
          totalSavings,
          rulesVersion: freeItem ? "shelf-product-gift-v1" : "2026-10-firstbuy-phone-v3",
        }),
        razorpayOrderId: rzpOrder.id,
        paymentStatus: "pending",
        paymentMethod: "razorpay",
        createdAt: nowEpoch,
        updatedAt: nowEpoch,
      })
      .returning({ id: orders.id });
    persistedOrderId = newOrder.id;

    if (firstBuyReservationToken) {
      const attached = await attachFirstBuy(
        d1 as CheckoutDatabase,
        firstBuyReservationToken,
        newOrder.id,
      );
      if (!attached) throw new Error("FIRSTBUY reservation expired before order creation.");
    }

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

    const response = {
      ok: true,
      orderId: newOrder.id,
      publicOrderId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: context.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      firstBuyReservationToken,
      summary: {
        subtotal,
        shippingBeforeDiscount: rateResult.fee,
        shippingFee,
        couponCode: activeCoupon,
        couponDiscount,
        ...(freeItem ? { freeItem: { ...freeItem, quantity: 1 } } : {}),
        totalSavings,
        orderTotal: grandTotal,
      },
    };
    const completedCheckout = {
      key: idempotencyKey,
      requestHash: checkoutRequestHash!,
      orderId: newOrder.id,
      response,
    };
    if (giftReservationToken) {
      const giftCheckout = { ...completedCheckout, token: giftReservationToken };
      if (!(await completeShelfGiftCheckout(db, giftCheckout))) {
        await abortShelfGiftCheckout(db, giftCheckout);
        return Response.json({ error: GIFT_CHECKOUT_UNAVAILABLE }, { status: 409 });
      }
    } else {
      await completeCheckout(d1 as CheckoutDatabase, completedCheckout);
    }
    return Response.json(response);
  } catch (err) {
    const d1 = context.env.DB as CheckoutDatabase | undefined;
    if (context.env.DB && giftReservationToken && idempotencyOwner) {
      await abortShelfGiftCheckout(getDb(context.env.DB), {
        ...idempotencyOwner,
        token: giftReservationToken,
      }).catch((cleanupError) => {
        console.error("[/api/orders/create] Could not roll back the unpublished gift checkout:", cleanupError);
      });
    }
    if (d1 && firstBuyReservationToken && !persistedOrderId) {
      await releaseFirstBuy(d1, {
        token: firstBuyReservationToken,
        reason: "Checkout creation failed before an order was saved",
      }).catch(() => undefined);
    }
    if (d1 && idempotencyOwner && !persistedOrderId && !giftReservationToken) {
      await abandonCheckout(
        d1,
        idempotencyOwner.key,
        idempotencyOwner.requestHash,
      ).catch(() => undefined);
    }
    console.error("[/api/orders/create] Error:", err);
    return Response.json(
      { error: "Failed to create order. Please try again." },
      { status: 500 }
    );
  }
};
