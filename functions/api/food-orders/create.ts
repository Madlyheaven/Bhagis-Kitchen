// ─── POST /api/food-orders/create ────────────────────────────────────────────
// Pulavs & Curries payment flow:
// 1. Validates payload (customer, items, slot, delivery, payment_option)
// 2. Validates the confirmed route against its coordinates and recalculates the fee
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
import { isBookableDate, isOrderingOpen, toPublicSlotAvailability } from "../../../lib/food/slots";
import {
  attachFoodSlot,
  getFoodSlotAvailability,
  pinFoodSlot,
  releaseUncreatedFoodSlot,
  reserveFoodSlot,
} from "../../../lib/food/slot-capacity";
import {
  getDrivingDistance,
  getStraightLineDistance,
} from "../../../lib/food/delivery-calc";
import {
  foodMenu,
  getComboReferencePrice,
  MAX_COMBO_DISCOUNT,
} from "../../../data/food-menu";
import {
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_CHOCOLATE_THRESHOLD,
} from "../../../lib/food/rewards";
import { reserveOrderNumber } from "../../../lib/order-number";
import {
  attachFoodCouponReservation,
  type FoodCouponDatabase,
  normalizeFoodCustomerPhone,
  releaseFoodCouponReservation,
  reserveFoodRewardCoupon,
} from "../../../lib/food/reward-coupons";
import {
  abandonCheckout,
  claimCheckout,
  completeCheckout,
  type CheckoutDatabase,
} from "../../../lib/checkout-idempotency";

const cartItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().positive(),
  quantity: z.number().int().positive().max(15),
  variantLabel: z.string().optional(),
  category: z.string().optional(),
});

const createFoodOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1),
    phone: z.string().regex(/^\d{10}$/, "Phone must be 10 digits"),
  }),
  items: z.array(cartItemSchema).min(1).max(12),
  slot: z.object({
    date: z.string().refine((date) => isBookableDate(date), "Choose a date within the next 30 days."),
    meal: z.enum(["lunch", "dinner"]),
    dateLabel: z.string(),
  }),
  delivery: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("pickup") }),
    z.object({
      mode: z.literal("rapido"),
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
      distanceKm: z.number().positive(),
    }),
  ]),
  // "food_only" = pay food now, delivery fee on arrival (only valid for rapido)
  // "full"      = pay food + delivery together now
  paymentOption: z.enum(["food_only", "full"]),
  couponCode: z.string().trim().max(32).optional(),
  idempotencyKey: z.string().uuid(),
});

const MAX_DELIVERY_KM = 35;
const ADD_ON_PRICES: Record<string, { name: string; price: number }> = {
  "addon--extra-raita": { name: "Extra Raita", price: 20 },
  "addon--extra-gongura": { name: "Extra Gongura", price: 20 },
};

function resolveCatalogPrice(
  item: z.infer<typeof cartItemSchema>,
): { name: string; price: number; category?: string } | null {
  const addOn = ADD_ON_PRICES[item.id];
  if (addOn) return addOn;

  const dishId = item.id.split("--", 1)[0];
  const dish = foodMenu.find((candidate) => candidate.id === dishId);
  if (!dish) return null;

  const isOneKg =
    item.id.includes("--size:1kg") ||
    item.id.includes("--1kg") ||
    item.variantLabel?.startsWith("1 kg");
  const isBoneless =
    item.id.includes("--meat:boneless") ||
    item.id.includes("[Boneless]") ||
    item.variantLabel?.includes("Boneless");
  let price: number | undefined;

  if (dish.kgOnly && !isOneKg) return null;

  if (isOneKg) {
    price = isBoneless
      ? dish.bonelessPricing?.bonelessPricePerKg
      : dish.pricePerKg;
  } else {
    const variant = item.variantLabel
      ? dish.variants?.find((candidate) => candidate.label === item.variantLabel)
      : undefined;

    if (dish.variants?.length && !variant) return null;

    if (isBoneless) {
      price = variant
        ? dish.bonelessPricing?.variantBonelessPrices?.[variant.label] ??
          dish.bonelessPricing?.bonelessPrice
        : dish.bonelessPricing?.bonelessPrice;
    } else {
      price = variant?.price ?? dish.price;
    }
  }

  if (!price || price <= 0) return null;
  if (dish.category === "Combos") {
    const referencePrice = getComboReferencePrice(dish);
    const discount = referencePrice ? referencePrice - price : -1;
    if (
      !dish.comboItems?.length ||
      !referencePrice ||
      dish.originalPrice !== referencePrice ||
      discount < 0 ||
      discount > MAX_COMBO_DISCOUNT
    ) {
      console.error(`[food-orders/create] Invalid combo pricing for ${dish.id}.`);
      return null;
    }
  }
  return { name: dish.name, price, category: dish.category };
}

// Cloudflare Pages injects this runtime context.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequestPost = async (context: any) => {
  let couponReservation: {
    db: FoodCouponDatabase;
    token: string;
  } | null = null;
  let idempotencyOwner: { key: string; requestHash: string } | null = null;
  let persistedOrderId: number | null = null;
  let slotReservationKey: string | null = null;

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

    const {
      customer,
      items: requestedItems,
      slot,
      delivery,
      paymentOption,
      couponCode,
      idempotencyKey,
    } = parsed.data;

    if (delivery.mode === "pickup" && paymentOption !== "full") {
      return Response.json(
        { error: "Self-pickup orders must be paid in full." },
        { status: 400 },
      );
    }

    const items: typeof requestedItems = [];
    for (const item of requestedItems) {
      const catalogItem = resolveCatalogPrice(item);
      if (!catalogItem) {
        return Response.json(
          { error: "One or more menu items or options are no longer available." },
          { status: 400 },
        );
      }
      items.push({
        ...item,
        name: catalogItem.name,
        price: catalogItem.price,
        category: catalogItem.category ?? item.category,
      });
    }

    // ── Server-side subtotal ─────────────────────────────────────────────────
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    // ── Server-side delivery fee (tamper-proof) ──────────────────────────────
    let deliveryFee = 0;
    let originalDeliveryFee = 0;
    let deliveryLat: number | null = null;
    let deliveryLon: number | null = null;
    let deliveryDistanceKm: number | null = null;
    let deliveryDistanceSource: "routing" | "conservative_estimate" | null = null;

    if (delivery.mode === "rapido") {
      const straightLineDistance = getStraightLineDistance(
        delivery.lat,
        delivery.lon,
      );
      if (straightLineDistance > MAX_DELIVERY_KM) {
        return Response.json(
          { error: `Door delivery is available within ${MAX_DELIVERY_KM} km.` },
          { status: 400 },
        );
      }

      const serverRoute = await getDrivingDistance(delivery.lat, delivery.lon);
      if (!serverRoute) {
        return Response.json(
          { error: "We could not verify the delivery route. Please confirm your location and try again." },
          { status: 503 },
        );
      }
      if (serverRoute.distanceMeters > MAX_DELIVERY_KM * 1000) {
        return Response.json(
          { error: `Door delivery is available within ${MAX_DELIVERY_KM} km.` },
          { status: 400 },
        );
      }
      deliveryDistanceKm = serverRoute.distanceKm;
      deliveryDistanceSource = serverRoute.source;
      originalDeliveryFee = serverRoute.feeRs;
      deliveryFee = originalDeliveryFee;
      if (
        subtotal >= FOOD_FREE_DELIVERY_THRESHOLD &&
        serverRoute.distanceMeters <= FOOD_FREE_DELIVERY_RADIUS_KM * 1000
      ) {
        deliveryFee = 0;
      }
      deliveryLat = delivery.lat;
      deliveryLon = delivery.lon;
    }

    const checkoutClaim = await claimCheckout(d1 as CheckoutDatabase, {
      key: idempotencyKey,
      store: "food",
      payload: parsed.data,
    });
    if (checkoutClaim.kind === "replay") return Response.json(checkoutClaim.response);
    if (checkoutClaim.kind === "conflict") {
      return Response.json({ error: checkoutClaim.message }, { status: 409 });
    }
    if (checkoutClaim.kind === "processing") {
      return Response.json(
        { error: "This checkout is already being created. Please wait a moment and retry." },
        { status: 409 },
      );
    }
    idempotencyOwner = { key: idempotencyKey, requestHash: checkoutClaim.requestHash };

    if (!await reserveFoodSlot(d1, idempotencyKey, slot.date, slot.meal)) {
      await abandonCheckout(d1 as CheckoutDatabase, idempotencyKey, checkoutClaim.requestHash);
      idempotencyOwner = null;
      const open = isOrderingOpen(slot.date, slot.meal);
      return Response.json({
        error: open
          ? "This meal slot has just filled up. Please choose another meal or date."
          : "This ordering window is closed. Please choose an available meal or date.",
        code: "SLOT_UNAVAILABLE",
        availability: toPublicSlotAvailability(await getFoodSlotAvailability(d1, slot.date)),
      }, { status: 409 });
    }
    slotReservationKey = idempotencyKey;

    let normalizedCoupon: string | null = null;
    let discount = 0;
    if (couponCode) {
      const reservation = await reserveFoodRewardCoupon(
        d1,
        couponCode,
        subtotal,
        customer.phone,
      );
      if (!reservation.reserved) {
        await releaseUncreatedFoodSlot(d1, idempotencyKey);
        slotReservationKey = null;
        await abandonCheckout(d1 as CheckoutDatabase, idempotencyKey, checkoutClaim.requestHash);
        idempotencyOwner = null;
        return Response.json({ error: reservation.message }, { status: 400 });
      }
      normalizedCoupon = reservation.code;
      discount = reservation.discount;
      couponReservation = { db: d1, token: reservation.reservationToken };
    }
    const discountedSubtotal = subtotal - discount;

    // ── Amount to charge via Razorpay ────────────────────────────────────────
    const chargeAmount =
      paymentOption === "food_only"
        ? discountedSubtotal
        : discountedSubtotal + deliveryFee;

    const grandTotal = Math.ceil(chargeAmount);
    const remainingDue = paymentOption === "food_only" ? deliveryFee : 0;
    const orderTotal = grandTotal + remainingDue;

    // ── Create Razorpay order ────────────────────────────────────────────────
    const db = getDb(d1);
    const publicOrderId = await reserveOrderNumber(db, "food");
    const receipt = `BKF-${publicOrderId}`;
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
      original_delivery_fee_rs: String(originalDeliveryFee),
      grand_total_rs: String(grandTotal),
      order_number: String(publicOrderId),
    };
    if (subtotal >= FOOD_FREE_CHOCOLATE_THRESHOLD) {
      notes.free_reward = "3 Brown Chocolates";
    }
    if (discount > 0) {
      notes.coupon_code = normalizedCoupon ?? "none";
    }

    // Pin before creating any payable gateway order. Payment failure or modal
    // dismissal must not free a place that can still receive a late payment.
    await pinFoodSlot(d1, idempotencyKey);
    const rzpOrder = await createRazorpayOrder(grandTotal, receipt, context.env, notes);

    // ── Persist pending food_order ───────────────────────────────────────────
    const nowEpoch = Math.floor(Date.now() / 1000);

    const persistedItems = subtotal >= FOOD_FREE_CHOCOLATE_THRESHOLD
      ? [
          ...items,
          {
            id: "PROMO_BROWN_CHOCOLATE",
            name: "Brown Chocolates",
            price: 0,
            quantity: 3,
            category: "Promotion",
            promotion: true,
          },
        ]
      : items;

    const [newOrder] = await db
      .insert(foodOrders)
      .values({
        publicOrderId,
        customerName: customer.name,
        customerPhone: customer.phone,
        slotDate: slot.date,
        slotMeal: slot.meal,
        deliveryMode: delivery.mode,
        deliveryLat: deliveryLat ?? undefined,
        deliveryLon: deliveryLon ?? undefined,
        deliveryDistanceKm: deliveryDistanceKm ?? undefined,
        deliveryFee,
        itemsJson: JSON.stringify(persistedItems),
        subtotal,
        discount,
        couponCode: normalizedCoupon,
        total: grandTotal,
        idempotencyKey,
        normalizedPhone: normalizeFoodCustomerPhone(customer.phone),
        subtotalPaise: Math.round(subtotal * 100),
        deliveryFeePaise: Math.round(deliveryFee * 100),
        discountPaise: Math.round(discount * 100),
        totalPaise: Math.round(grandTotal * 100),
        promotionSnapshotJson: JSON.stringify({
          couponCode: normalizedCoupon,
          couponDiscount: discount,
          originalDeliveryFee,
          deliverySavings: originalDeliveryFee - deliveryFee,
          automaticBenefits: [
            ...(subtotal >= FOOD_FREE_CHOCOLATE_THRESHOLD
              ? [{ code: "FREE_BROWN_CHOCOLATES", description: "3 Brown Chocolates", value: 0 }]
              : []),
            ...(delivery.mode === "rapido" && deliveryFee === 0 && subtotal >= FOOD_FREE_DELIVERY_THRESHOLD
              ? [{ code: "LOCAL_FREE_DELIVERY", description: `Free delivery within ${FOOD_FREE_DELIVERY_RADIUS_KM} km`, value: originalDeliveryFee }]
              : []),
          ],
          deliveryDistanceKm,
          deliveryDistanceSource,
          paymentOption,
          remainingDue,
          rulesVersion: "2026-10-strict-v1",
        }),
        paymentOption,
        razorpayOrderId: rzpOrder.id,
        paymentStatus: "pending",
        createdAt: nowEpoch,
      })
      .returning({ id: foodOrders.id });
    persistedOrderId = newOrder.id;
    await attachFoodSlot(d1, idempotencyKey, newOrder.id);

    if (couponReservation) {
      const attached = await attachFoodCouponReservation(
        d1,
        couponReservation.token,
        newOrder.id,
      );
      if (!attached) {
        throw new Error("Coupon reservation expired before it could be attached to the order.");
      }
    }

    const response = {
      ok: true,
      orderId: newOrder.id,
      publicOrderId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: context.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      couponReservationToken: couponReservation?.token ?? null,
      summary: {
        subtotal,
        discount,
        estimatedDeliveryFee: deliveryFee,
        originalEstimatedDeliveryFee: originalDeliveryFee,
        orderTotal,
        amountPaid: grandTotal,
        remainingDue,
        paymentOption,
        promotionItems:
          subtotal >= FOOD_FREE_CHOCOLATE_THRESHOLD
            ? [{ id: "PROMO_BROWN_CHOCOLATE", name: "Brown Chocolates", quantity: 3, unitPrice: 0 }]
            : [],
        couponCode: normalizedCoupon,
        deliveryDistanceKm,
        deliveryDistanceSource,
        automaticBenefits: [
          ...(subtotal >= FOOD_FREE_CHOCOLATE_THRESHOLD ? ["3 Brown Chocolates"] : []),
          ...(delivery.mode === "rapido" && deliveryFee === 0 && subtotal >= FOOD_FREE_DELIVERY_THRESHOLD
            ? [`Free delivery saved Rs.${originalDeliveryFee} within ${FOOD_FREE_DELIVERY_RADIUS_KM} km`]
            : []),
        ],
      },
    };
    await completeCheckout(d1 as CheckoutDatabase, {
      key: idempotencyKey,
      requestHash: checkoutClaim.requestHash,
      orderId: newOrder.id,
      response,
    });
    return Response.json(response);
  } catch (err) {
    if (slotReservationKey && !persistedOrderId) {
      try {
        await releaseUncreatedFoodSlot(context.env.DB, slotReservationKey);
      } catch (releaseError) {
        console.error("[food-orders/create] Slot release failed:", releaseError);
      }
    }
    if (couponReservation) {
      try {
        await releaseFoodCouponReservation(couponReservation.db, couponReservation.token);
      } catch (releaseError) {
        console.error("[/api/food-orders/create] Coupon release failed:", releaseError);
      }
    }
    if (idempotencyOwner && !persistedOrderId) {
      try {
        await abandonCheckout(
          context.env.DB as CheckoutDatabase,
          idempotencyOwner.key,
          idempotencyOwner.requestHash,
        );
      } catch (abandonError) {
        console.error("[/api/food-orders/create] Idempotency release failed:", abandonError);
      }
    }
    console.error("[/api/food-orders/create] Error:", err);
    return Response.json(
      { error: "Failed to create order. Please try again." },
      { status: 500 }
    );
  }
};
