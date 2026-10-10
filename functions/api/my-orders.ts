import { and, desc, eq, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { foodOrders, orderItems, orders } from "../../drizzle/schema";
import { getDb } from "../../lib/db";
import {
  normalizeCustomerPhone,
  verifyCustomerAccessToken,
} from "../../lib/customer-access-token";
import type {
  CustomerOrder,
  CustomerOrderItem,
  MyOrdersResponse,
} from "../../features/my-orders/types";

const requestSchema = z.object({
  phone: z.string().trim().min(10).max(20),
});

type FoodItemSnapshot = {
  id?: string;
  name?: string;
  price?: number;
  quantity?: number;
  variantLabel?: string;
  category?: string;
  promotion?: boolean;
};

type FoodPromotionSnapshot = {
  originalDeliveryFee?: number;
  remainingDue?: number;
};

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  try {
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getBearerToken(request: Request): string {
  const authorization = request.headers.get("Authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? "";
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.DB) {
    return Response.json(
      { error: "Order history is temporarily unavailable." },
      { status: 503 },
    );
  }

  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return Response.json(
      { error: "Content-Type must be application/json." },
      { status: 415 },
    );
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Enter a valid 10-digit mobile number." },
      { status: 400 },
    );
  }

  const phone = normalizeCustomerPhone(parsed.data.phone);
  if (!phone) {
    return Response.json(
      { error: "Enter a valid 10-digit mobile number." },
      { status: 400 },
    );
  }

  const secret = env.ORDER_TOKEN_SECRET ?? env.RAZORPAY_KEY_SECRET;
  const hasAccess = secret
    ? await verifyCustomerAccessToken(getBearerToken(request), phone, secret)
    : false;
  if (!hasAccess) {
    return Response.json(
      {
        error:
          "We could not securely verify this number on this device. Open My Orders from a recent order confirmation, or contact us for help.",
      },
      { status: 401 },
    );
  }

  const db = getDb(env.DB);
  const nationalPhone = phone.slice(-10);
  const phoneMatch = (
    normalizedPhone: typeof orders.normalizedPhone,
    customerPhone: typeof orders.customerPhone,
  ) =>
    or(
      eq(normalizedPhone, phone),
      eq(customerPhone, nationalPhone),
      eq(customerPhone, phone),
    );

  const [shelfRows, foodRows] = await Promise.all([
    db
      .select({
        id: orders.id,
        publicOrderId: orders.publicOrderId,
        customerFirstName: orders.customerFirstName,
        customerLastName: orders.customerLastName,
        customerPhone: orders.customerPhone,
        customerEmail: orders.customerEmail,
        status: orders.status,
        fulfillmentStatus: orders.fulfillmentStatus,
        paymentStatus: orders.paymentStatus,
        subtotal: orders.subtotal,
        shippingFee: orders.shippingFee,
        couponCode: orders.couponCode,
        couponDiscount: orders.couponDiscount,
        total: orders.total,
        razorpayPaymentId: orders.razorpayPaymentId,
        shippingLine1: orders.shippingLine1,
        shippingLine2: orders.shippingLine2,
        shippingLandmark: orders.shippingLandmark,
        shippingCity: orders.shippingCity,
        shippingState: orders.shippingState,
        shippingPincode: orders.shippingPincode,
        delhiveryWaybill: orders.delhiveryWaybill,
        delhiveryTrackingUrl: orders.delhiveryTrackingUrl,
        estimatedDeliveryAt: orders.estimatedDeliveryAt,
        deliveredAt: orders.deliveredAt,
        promotionSnapshotJson: orders.promotionSnapshotJson,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(
        and(
          eq(orders.paymentStatus, "paid"),
          phoneMatch(orders.normalizedPhone, orders.customerPhone),
        ),
      )
      .orderBy(desc(orders.createdAt))
      .limit(50),
    db
      .select({
        id: foodOrders.id,
        publicOrderId: foodOrders.publicOrderId,
        customerName: foodOrders.customerName,
        customerPhone: foodOrders.customerPhone,
        slotDate: foodOrders.slotDate,
        slotMeal: foodOrders.slotMeal,
        deliveryMode: foodOrders.deliveryMode,
        deliveryDistanceKm: foodOrders.deliveryDistanceKm,
        deliveryFee: foodOrders.deliveryFee,
        itemsJson: foodOrders.itemsJson,
        subtotal: foodOrders.subtotal,
        discount: foodOrders.discount,
        couponCode: foodOrders.couponCode,
        earnedCouponCode: foodOrders.earnedCouponCode,
        total: foodOrders.total,
        paymentOption: foodOrders.paymentOption,
        razorpayPaymentId: foodOrders.razorpayPaymentId,
        paymentStatus: foodOrders.paymentStatus,
        fulfillmentStatus: foodOrders.fulfillmentStatus,
        promotionSnapshotJson: foodOrders.promotionSnapshotJson,
        createdAt: foodOrders.createdAt,
      })
      .from(foodOrders)
      .where(
        and(
          eq(foodOrders.paymentStatus, "paid"),
          or(
            eq(foodOrders.normalizedPhone, phone),
            eq(foodOrders.customerPhone, nationalPhone),
            eq(foodOrders.customerPhone, phone),
          ),
        ),
      )
      .orderBy(desc(foodOrders.createdAt))
      .limit(50),
  ]);

  const shelfIds = shelfRows.map((order) => order.id);
  const shelfItemRows = shelfIds.length
    ? await db
        .select()
        .from(orderItems)
        .where(inArray(orderItems.orderId, shelfIds))
    : [];
  const shelfItemsByOrder = new Map<number, CustomerOrderItem[]>();
  for (const item of shelfItemRows) {
    const orderItemsForCard = shelfItemsByOrder.get(item.orderId) ?? [];
    orderItemsForCard.push({
      id: String(item.id),
      name: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      imageUrl:
        item.imageKey && env.R2_PUBLIC_URL
          ? `${env.R2_PUBLIC_URL.replace(/\/$/, "")}/${item.imageKey.replace(/^\//, "")}`
          : null,
    });
    shelfItemsByOrder.set(item.orderId, orderItemsForCard);
  }

  const shelfOrders: CustomerOrder[] = shelfRows.map((order) => {
    const promotion = parseJson<{ shippingBeforeDiscount?: number }>(
      order.promotionSnapshotJson,
      {},
    );
    const address = [
      order.shippingLine1,
      order.shippingLine2,
      order.shippingLandmark,
      order.shippingCity,
      order.shippingState,
      order.shippingPincode,
    ]
      .filter(Boolean)
      .join(", ");

    return {
      id: `shelf-${order.id}`,
      store: "shelf",
      orderNumber: `BK-${order.publicOrderId}`,
      placedAt: order.createdAt,
      status: order.fulfillmentStatus || order.status,
      paymentStatus: order.paymentStatus,
      customerName: `${order.customerFirstName} ${order.customerLastName}`.trim(),
      customerPhone: nationalPhone,
      customerEmail: order.customerEmail,
      items: shelfItemsByOrder.get(order.id) ?? [],
      subtotal: order.subtotal,
      discount: order.couponDiscount,
      deliveryFee: order.shippingFee,
      originalDeliveryFee: promotion.shippingBeforeDiscount ?? order.shippingFee,
      amountPaid: order.total,
      amountDue: 0,
      orderTotal: order.total,
      couponCode: order.couponCode,
      paymentId: order.razorpayPaymentId,
      deliveryAddress: address,
      deliveryMode: "Home delivery",
      waybill: order.delhiveryWaybill,
      trackingUrl: order.delhiveryTrackingUrl,
      estimatedDeliveryAt: order.estimatedDeliveryAt,
      deliveredAt: order.deliveredAt,
    };
  });

  const preparedFoodOrders: CustomerOrder[] = foodRows.map((order) => {
    const items = parseJson<FoodItemSnapshot[]>(order.itemsJson, []).map(
      (item, index): CustomerOrderItem => {
        const quantity = Math.max(1, Number(item.quantity) || 1);
        const unitPrice = Math.max(0, Number(item.price) || 0);
        return {
          id: item.id ?? `${order.id}-${index}`,
          name: item.name ?? "Food item",
          quantity,
          unitPrice,
          totalPrice: unitPrice * quantity,
          detail: [item.variantLabel, item.category].filter(Boolean).join(" · ") || null,
          isReward: Boolean(item.promotion),
        };
      },
    );
    const promotion = parseJson<FoodPromotionSnapshot>(
      order.promotionSnapshotJson,
      {},
    );
    const amountDue = Math.max(0, Number(promotion.remainingDue) || 0);

    return {
      id: `food-${order.id}`,
      store: "food",
      orderNumber: `BKF-${order.publicOrderId}`,
      placedAt: order.createdAt,
      status: order.fulfillmentStatus,
      paymentStatus: order.paymentStatus,
      customerName: order.customerName,
      customerPhone: nationalPhone,
      items,
      subtotal: order.subtotal,
      discount: order.discount,
      deliveryFee: order.deliveryFee,
      originalDeliveryFee: promotion.originalDeliveryFee ?? order.deliveryFee,
      amountPaid: order.total,
      amountDue,
      orderTotal: order.total + amountDue,
      couponCode: order.couponCode,
      paymentId: order.razorpayPaymentId,
      deliveryMode:
        order.deliveryMode === "pickup" ? "Self pickup" : "Door delivery",
      mealSlot: `${order.slotMeal} · ${order.slotDate}`,
      distanceKm: order.deliveryDistanceKm,
      earnedCouponCode: order.earnedCouponCode,
    };
  });

  const response: MyOrdersResponse = {
    orders: [...shelfOrders, ...preparedFoodOrders].sort(
      (left, right) => right.placedAt - left.placedAt,
    ),
  };

  return Response.json(response, {
    headers: { "Cache-Control": "private, no-store" },
  });
};
