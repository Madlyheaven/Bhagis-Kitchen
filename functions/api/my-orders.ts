import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { foodOrders, orderItems, orders } from "../../drizzle/schema";
import { getDb } from "../../lib/db";
import {
  normalizeCustomerPhone,
  verifyCustomerAccessToken,
} from "../../lib/customer-access-token";
import {
  type FoodCouponDatabase,
  getFoodRewardWallet,
} from "../../lib/food/reward-coupons";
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
  remainingDue?: number;
};

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  try {
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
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

  const db = getDb(env.DB);
  const nationalPhone = phone.slice(-10);
  const shelfPhoneMatch =
    or(
      eq(orders.normalizedPhone, phone),
      eq(orders.customerPhone, nationalPhone),
      eq(orders.customerPhone, phone),
    );
  const foodPhoneMatch = or(
    eq(foodOrders.normalizedPhone, phone),
    eq(foodOrders.customerPhone, nationalPhone),
    eq(foodOrders.customerPhone, phone),
  );
  const shelfPaidOrders = and(
    eq(orders.paymentStatus, "paid"),
    shelfPhoneMatch,
  );
  const foodPaidOrders = and(
    eq(foodOrders.paymentStatus, "paid"),
    foodPhoneMatch,
  );

  const [shelfRows, foodRows, shelfSummaryRows, foodSummaryRows] = await Promise.all([
    db
      .select({
        id: orders.id,
        publicOrderId: orders.publicOrderId,
        customerFirstName: orders.customerFirstName,
        customerLastName: orders.customerLastName,
        status: orders.status,
        fulfillmentStatus: orders.fulfillmentStatus,
        paymentStatus: orders.paymentStatus,
        subtotal: orders.subtotal,
        shippingFee: orders.shippingFee,
        couponCode: orders.couponCode,
        couponDiscount: orders.couponDiscount,
        total: orders.total,
        estimatedDeliveryAt: orders.estimatedDeliveryAt,
        deliveredAt: orders.deliveredAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(shelfPaidOrders)
      .orderBy(desc(orders.createdAt))
      .limit(50),
    db
      .select({
        id: foodOrders.id,
        publicOrderId: foodOrders.publicOrderId,
        customerName: foodOrders.customerName,
        slotDate: foodOrders.slotDate,
        slotMeal: foodOrders.slotMeal,
        deliveryMode: foodOrders.deliveryMode,
        deliveryFee: foodOrders.deliveryFee,
        itemsJson: foodOrders.itemsJson,
        subtotal: foodOrders.subtotal,
        discount: foodOrders.discount,
        couponCode: foodOrders.couponCode,
        total: foodOrders.total,
        paymentStatus: foodOrders.paymentStatus,
        fulfillmentStatus: foodOrders.fulfillmentStatus,
        promotionSnapshotJson: foodOrders.promotionSnapshotJson,
        createdAt: foodOrders.createdAt,
      })
      .from(foodOrders)
      .where(foodPaidOrders)
      .orderBy(desc(foodOrders.createdAt))
      .limit(50),
    db
      .select({
        orderCount: sql<number>`count(*)`,
        totalSpent: sql<number>`coalesce(sum(${orders.total}), 0)`,
      })
      .from(orders)
      .where(shelfPaidOrders),
    db
      .select({
        orderCount: sql<number>`count(*)`,
        totalSpent: sql<number>`coalesce(sum(${foodOrders.total}), 0)`,
      })
      .from(foodOrders)
      .where(foodPaidOrders),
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
    return {
      id: `shelf-${order.id}`,
      store: "shelf",
      orderNumber: `BK-${order.publicOrderId}`,
      placedAt: order.createdAt,
      status: order.fulfillmentStatus || order.status,
      paymentStatus: order.paymentStatus,
      customerName:
        `${order.customerFirstName} ${order.customerLastName}`.trim() ||
        "Customer",
      items: shelfItemsByOrder.get(order.id) ?? [],
      subtotal: order.subtotal,
      discount: order.couponDiscount,
      deliveryFee: order.shippingFee,
      amountPaid: order.total,
      amountDue: 0,
      orderTotal: order.total,
      couponCode: order.couponCode,
      deliveryMode: "Home delivery",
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
      customerName: order.customerName.trim() || "Customer",
      items,
      subtotal: order.subtotal,
      discount: order.discount,
      deliveryFee: order.deliveryFee,
      amountPaid: order.total,
      amountDue,
      orderTotal: order.total + amountDue,
      couponCode: order.couponCode,
      deliveryMode:
        order.deliveryMode === "pickup" ? "Self pickup" : "Door delivery",
      mealSlot: `${order.slotMeal} · ${order.slotDate}`,
    };
  });

  const shelfSummary = shelfSummaryRows[0];
  const foodSummary = foodSummaryRows[0];
  const shelfOrderCount = Number(shelfSummary?.orderCount) || 0;
  const foodOrderCount = Number(foodSummary?.orderCount) || 0;
  const shelfTotalSpent = Number(shelfSummary?.totalSpent) || 0;
  const foodTotalSpent = Number(foodSummary?.totalSpent) || 0;
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  const tokenSecret = env.ORDER_TOKEN_SECRET ?? env.RAZORPAY_KEY_SECRET;
  const canViewRewards = Boolean(
    tokenSecret &&
      (await verifyCustomerAccessToken(accessToken, phone, tokenSecret)),
  );
  const rewardWallet = canViewRewards
    ? await getFoodRewardWallet(env.DB as FoodCouponDatabase, phone)
    : null;

  const response: MyOrdersResponse = {
    orders: [...shelfOrders, ...preparedFoodOrders].sort(
      (left, right) => right.placedAt - left.placedAt,
    ),
    rewardWallet,
    summary: {
      totalOrders: shelfOrderCount + foodOrderCount,
      shelfOrders: shelfOrderCount,
      foodOrders: foodOrderCount,
      totalSpent: shelfTotalSpent + foodTotalSpent,
      shelfTotalSpent,
      foodTotalSpent,
    },
  };

  return Response.json(response, {
    headers: { "Cache-Control": "private, no-store" },
  });
};
