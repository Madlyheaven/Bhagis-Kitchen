import {
  sqliteTable,
  integer,
  text,
  real,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// Helper: current unix timestamp as default
const nowSql = sql`(unixepoch())`;

// 1. users
export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email").notNull().unique(),
    phone: text("phone"),
    passwordHash: text("password_hash"),
    role: text("role").notNull().default("customer"), // "customer" | "admin"
    emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
    isBlocked: integer("is_blocked", { mode: "boolean" }).notNull().default(false),
    lastLoginAt: integer("last_login_at"), // unix epoch
    createdAt: integer("created_at").notNull().default(nowSql),
    updatedAt: integer("updated_at").notNull().default(nowSql),
  },
  (t) => [
    index("users_email_idx").on(t.email),
    index("users_phone_idx").on(t.phone),
  ]
);

// 2. sessions (Lucia)
export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(), // unix epoch
});

// 3. categories
export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  imageKey: text("image_key"), // R2 object key
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull().default(nowSql),
});

// 4. products
export const products = sqliteTable(
  "products",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    price: real("price").notNull(),
    comparePrice: real("compare_price"), // original MRP for strikethrough
    stock: integer("stock").notNull().default(0),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    // Stored as JSON string: ["spicy","festive","gift-ready"]
    tags: text("tags").notNull().default("[]"),
    weightGrams: integer("weight_grams"), // for shipping rate calculation
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    // Average rating cached here; recomputed on review insert/update
    avgRating: real("avg_rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    createdAt: integer("created_at").notNull().default(nowSql),
    updatedAt: integer("updated_at").notNull().default(nowSql),
  },
  (t) => [
    index("products_slug_idx").on(t.slug),
    index("products_category_idx").on(t.categoryId),
    index("products_featured_idx").on(t.isFeatured),
  ]
);

// 5. product_images  (replaces the images[] array column on products)
export const productImages = sqliteTable(
  "product_images",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    r2Key: text("r2_key").notNull(),  // e.g. "products/42/hero.webp"
    altText: text("alt_text"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [index("product_images_product_idx").on(t.productId)]
);

// 6. addresses  (saved addresses per user)
export const addresses = sqliteTable(
  "addresses",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Home"), // "Home" | "Work" | "Other"
    firstName: text("first_name").notNull(),
    lastName: text("last_name"),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    landmark: text("landmark"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    country: text("country").notNull().default("India"),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at").notNull().default(nowSql),
    updatedAt: integer("updated_at").notNull().default(nowSql),
  },
  (t) => [index("addresses_user_idx").on(t.userId)]
);

// 7. coupons
export const coupons = sqliteTable("coupons", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  description: text("description"),
  discountType: text("discount_type").notNull(), // "percentage" | "flat" | "free_shipping"
  discountValue: real("discount_value").notNull(),
  minOrder: real("min_order"),
  maxDiscount: real("max_discount"), // cap for percentage coupons
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  expiresAt: integer("expires_at"), // unix epoch
  createdAt: integer("created_at").notNull().default(nowSql),
});

// 8. orders
export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    publicOrderId: integer("public_order_id").notNull().unique(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    // "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded"
    status: text("status").notNull().default("pending"),

    // `upcoming` | `dispatched` | `done` | `cancelled`
    fulfillmentStatus: text("fulfillment_status").notNull().default("upcoming"),

    // Customer snapshot (denormalised â€” never changes even if user edits profile)
    customerFirstName: text("customer_first_name").notNull().default(""),
    customerLastName: text("customer_last_name").notNull().default(""),
    customerPhone: text("customer_phone").notNull().default(""),
    customerEmail: text("customer_email"),

    // â”€â”€ Shipping address snapshot â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    shippingLine1: text("shipping_line1").notNull().default(""),
    shippingLine2: text("shipping_line2"),
    shippingLandmark: text("shipping_landmark"),
    shippingCity: text("shipping_city").notNull().default(""),
    shippingState: text("shipping_state").notNull().default(""),
    shippingPincode: text("shipping_pincode").notNull().default(""),
    shippingCountry: text("shipping_country").notNull().default("India"),

    // â”€â”€ Financials â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    subtotal: real("subtotal").notNull().default(0),
    shippingFee: real("shipping_fee").notNull().default(0),
    couponCode: text("coupon_code"),
    couponDiscount: real("coupon_discount").notNull().default(0),
    total: real("total").notNull(),
    idempotencyKey: text("idempotency_key"),
    normalizedPhone: text("normalized_phone"),
    subtotalPaise: integer("subtotal_paise"),
    shippingFeePaise: integer("shipping_fee_paise"),
    couponDiscountPaise: integer("coupon_discount_paise"),
    totalPaise: integer("total_paise"),
    promotionSnapshotJson: text("promotion_snapshot_json").notNull().default("{}"),

    // â”€â”€ Payment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    razorpaySignature: text("razorpay_signature"),
    // "pending" | "paid" | "failed" | "refunded"
    paymentStatus: text("payment_status").notNull().default("pending"),
    paymentMethod: text("payment_method"), // "razorpay" | "cod"

    // â”€â”€ Delivery / logistics â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    delhiveryWaybill: text("delhivery_waybill"),
    delhiveryTrackingUrl: text("delhivery_tracking_url"),
    estimatedDeliveryAt: integer("estimated_delivery_at"), // unix epoch
    deliveredAt: integer("delivered_at"), // unix epoch

    // â”€â”€ Misc â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    notes: text("notes"), // internal admin notes
    cancelReason: text("cancel_reason"),

    createdAt: integer("created_at").notNull().default(nowSql),
    updatedAt: integer("updated_at").notNull().default(nowSql),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_status_idx").on(t.status),
    index("orders_payment_status_idx").on(t.paymentStatus),
    index("orders_razorpay_order_idx").on(t.razorpayOrderId),
    index("orders_created_at_idx").on(t.createdAt),
    uniqueIndex("orders_idempotency_key_unique").on(t.idempotencyKey),
    index("orders_normalized_phone_idx").on(t.normalizedPhone, t.fulfillmentStatus),
  ]
);

// 9. order_items
export const orderItems = sqliteTable(
  "order_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    // Denormalised â€” frozen at time of order
    productName: text("product_name").notNull().default(""),
    productSlug: text("product_slug"),
    imageKey: text("image_key"), // R2 key of product image at time of order
    quantity: integer("quantity").notNull(),
    unitPrice: real("unit_price").notNull(), // price per unit at time of order
    totalPrice: real("total_price").notNull(), // unitPrice Ã— quantity
  },
  (t) => [index("order_items_order_idx").on(t.orderId)]
);

// 10. order_status_history  (full audit trail)
export const orderStatusHistory = sqliteTable(
  "order_status_history",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    changedBy: text("changed_by"), // "system" | "admin:{userId}" | "user:{userId}"
    note: text("note"),
    createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [index("order_status_history_order_idx").on(t.orderId)]
);

// 11. reviews
export const reviews = sqliteTable(
  "reviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderId: integer("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    rating: integer("rating").notNull(), // 1â€“5
    title: text("title"),
    comment: text("comment"),
    // JSON array of R2 keys: ["reviews/1/img1.webp","reviews/1/img2.webp"]
    imageKeys: text("image_keys").notNull().default("[]"),
    isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(false),
    isVerifiedPurchase: integer("is_verified_purchase", { mode: "boolean" }).notNull().default(false),
    helpfulCount: integer("helpful_count").notNull().default(0),
    createdAt: integer("created_at").notNull().default(nowSql),
    updatedAt: integer("updated_at").notNull().default(nowSql),
  },
  (t) => [
    index("reviews_product_idx").on(t.productId),
    index("reviews_user_idx").on(t.userId),
    index("reviews_approved_idx").on(t.isApproved),
    uniqueIndex("reviews_user_product_unique").on(t.userId, t.productId),
  ]
);

// 12. cart
export const cart = sqliteTable(
  "cart",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    addedAt: integer("added_at").notNull().default(nowSql),
  },
  (t) => [
    uniqueIndex("cart_user_product_unique").on(t.userId, t.productId),
  ]
);

// 13. wishlists
export const wishlists = sqliteTable(
  "wishlists",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    addedAt: integer("added_at").notNull().default(nowSql),
  },
  (t) => [
    uniqueIndex("wishlists_user_product_unique").on(t.userId, t.productId),
  ]
);

// 14. reels  (your mp4 videos stored in R2)
export const reels = sqliteTable("reels", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description"),
  // R2 object keys
  videoKey: text("video_key").notNull(),   // "reels/1/video.mp4"
  thumbnailKey: text("thumbnail_key"),      // "reels/1/thumb.webp"
  // Optional link to a product this reel is promoting
  linkedProductId: integer("linked_product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  durationSeconds: integer("duration_seconds"),
  sortOrder: integer("sort_order").notNull().default(0),
  viewCount: integer("view_count").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull().default(nowSql),
  updatedAt: integer("updated_at").notNull().default(nowSql),
});

// 15. notifications  (per-user notification log)
export const notifications = sqliteTable(
  "notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "order_update" | "promo" | "review_approved" | "account"
    title: text("title").notNull(),
    body: text("body"),
    // JSON payload for deep-linking: {"orderId": 42}
    metadata: text("metadata").notNull().default("{}"),
    channel: text("channel").notNull().default("email"), // "email" | "whatsapp" | "push"
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    sentAt: integer("sent_at").notNull().default(nowSql),
    readAt: integer("read_at"),
  },
  (t) => [
    index("notifications_user_idx").on(t.userId),
    index("notifications_read_idx").on(t.isRead),
  ]
);

// 16. contact_submissions
export const contactSubmissions = sqliteTable("contact_submissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  subject: text("subject"),
  message: text("message").notNull(),
  isResolved: integer("is_resolved", { mode: "boolean" }).notNull().default(false),
  resolvedBy: integer("resolved_by").references(() => users.id, {
    onDelete: "set null",
  }),
  resolvedAt: integer("resolved_at"),
  createdAt: integer("created_at").notNull().default(nowSql),
});

// 17. admin_logs  (audit trail for admin actions)
export const adminLogs = sqliteTable(
  "admin_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    adminId: integer("admin_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    action: text("action").notNull(), // e.g. "UPDATE_PRODUCT_PRICE", "APPROVE_REVIEW"
    entityType: text("entity_type"), // "product" | "order" | "user" | "review"
    entityId: integer("entity_id"),
    // JSON snapshot of before/after values
    before: text("before"),
    after: text("after"),
    ipAddress: text("ip_address"),
    createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [
    index("admin_logs_admin_idx").on(t.adminId),
    index("admin_logs_entity_idx").on(t.entityType, t.entityId),
  ]
);

// 18. coupon_usages  (track which user used which coupon on which order)
export const couponUsages = sqliteTable(
  "coupon_usages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    couponId: integer("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    discountApplied: real("discount_applied").notNull(),
    usedAt: integer("used_at").notNull().default(nowSql),
  },
  (t) => [
    index("coupon_usages_coupon_idx").on(t.couponId),
    index("coupon_usages_user_idx").on(t.userId),
  ]
);


// ─────────────────────────────────────────────────────────────────────────────
// 19. food_orders  (Pulavs & Curries section — Razorpay payments)
// Kept separate from `orders` which is Delhivery/pickle-focused.
// ─────────────────────────────────────────────────────────────────────────────
export const foodOrders = sqliteTable(
  "food_orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    publicOrderId: integer("public_order_id").notNull().unique(),

    // ── Customer ──────────────────────────────────────────────────────────────
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),

    // ── Slot ─────────────────────────────────────────────────────────────────
    slotDate: text("slot_date").notNull(),   // "YYYY-MM-DD"
    slotMeal: text("slot_meal").notNull(),   // "lunch" | "dinner"

    // ── Delivery ──────────────────────────────────────────────────────────────
    deliveryMode: text("delivery_mode").notNull(), // "pickup" | "rapido"
    deliveryLat: real("delivery_lat"),             // null for pickup
    deliveryLon: real("delivery_lon"),             // null for pickup
    deliveryDistanceKm: real("delivery_distance_km"),
    deliveryFee: real("delivery_fee").notNull().default(0),

    // ── Items (JSON snapshot of cart at time of order) ────────────────────────
    itemsJson: text("items_json").notNull(),

    // ── Financials ────────────────────────────────────────────────────────────
    subtotal: real("subtotal").notNull(),
    discount: real("discount").notNull().default(0),
    couponCode: text("coupon_code"),
    earnedCouponCode: text("earned_coupon_code"),
    total: real("total").notNull(), // amount actually charged via Razorpay
    idempotencyKey: text("idempotency_key"),
    normalizedPhone: text("normalized_phone"),
    subtotalPaise: integer("subtotal_paise"),
    deliveryFeePaise: integer("delivery_fee_paise"),
    discountPaise: integer("discount_paise"),
    totalPaise: integer("total_paise"),
    promotionSnapshotJson: text("promotion_snapshot_json").notNull().default("{}"),

    // ── Payment option ────────────────────────────────────────────────────────
    // "food_only" = pay food now, delivery fee paid cash on arrival
    // "full"      = pay food + delivery together now
    paymentOption: text("payment_option").notNull().default("full"),

    // ── Razorpay ──────────────────────────────────────────────────────────────
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    razorpaySignature: text("razorpay_signature"),
    // "pending" | "paid" | "failed"
    paymentStatus: text("payment_status").notNull().default("pending"),

    // Owner-only warning when this payment arrived after meal capacity filled.
    overCapacity: integer("over_capacity", { mode: "boolean" }).notNull().default(false),

    // `upcoming` | `done` | `cancelled`
    fulfillmentStatus: text("fulfillment_status").notNull().default("upcoming"),

        createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [
    index("food_orders_payment_status_idx").on(t.paymentStatus),
    index("food_orders_slot_idx").on(t.slotDate, t.slotMeal),
    index("food_orders_razorpay_idx").on(t.razorpayOrderId),
    index("food_orders_created_at_idx").on(t.createdAt),
    uniqueIndex("food_orders_idempotency_key_unique").on(t.idempotencyKey),
    index("food_orders_normalized_phone_idx").on(t.normalizedPhone, t.fulfillmentStatus),
  ]
);

// ─────────────────────────────────────────────────────────────────────────────
export const foodKitchenHolds = sqliteTable("food_meal_kitchen_holds", {
  slotDate: text("slot_date").notNull(),
  slotMeal: text("slot_meal").notNull(),
  firstAt: integer("first_at").notNull(),
  secondAt: integer("second_at"),
  thirdAt: integer("third_at"),
}, (t) => [primaryKey({ columns: [t.slotDate, t.slotMeal] })]);

export const foodSlotReservations = sqliteTable(
  "food_slot_reservations",
  {
    checkoutKey: text("checkout_key").primaryKey(),
    slotDate: text("slot_date").notNull(),
    slotMeal: text("slot_meal").notNull(),
    // Retained independently from food_orders so housekeeping cannot reopen
    // capacity while a gateway order is still payable.
    orderId: integer("order_id").unique(),
    expiresAt: integer("expires_at"),
    createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [index("food_slot_reservations_date_meal_idx").on(t.slotDate, t.slotMeal)],
);

// 17. customer_stories  (general testimonials — no auth / product FK required)
// ─────────────────────────────────────────────────────────────────────────────
// One-time reward issued after a customer's first paid Pulavs & Curries order.
export const foodRewardCoupons = sqliteTable(
  "food_reward_coupons",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull().unique(),
    customerPhone: text("customer_phone").notNull().unique(),
    sourceOrderId: integer("source_order_id")
      .notNull()
      .unique()
      .references(() => foodOrders.id, { onDelete: "cascade" }),
    reservationToken: text("reservation_token"),
    reservedOrderId: integer("reserved_order_id").references(() => foodOrders.id, {
      onDelete: "set null",
    }),
    reservedAt: integer("reserved_at"),
    redeemedOrderId: integer("redeemed_order_id")
      .unique()
      .references(() => foodOrders.id, { onDelete: "set null" }),
    redeemedAt: integer("redeemed_at"),
    createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [
    index("food_reward_coupons_phone_idx").on(t.customerPhone),
    index("food_reward_coupons_reservation_idx").on(t.reservedOrderId),
    index("food_reward_coupons_redeemed_idx").on(t.redeemedOrderId),
  ],
);

// Central promotion ledger. Dynamic food rewards live here; public Shelf
// coupons remain configuration-driven but every applied discount is persisted
// on its order. Monetary values in this table are integer paise.
export const promotionCoupons = sqliteTable(
  "promotion_coupons",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull().unique(),
    store: text("store").notNull(),
    rewardType: text("reward_type").notNull(),
    customerPhone: text("customer_phone"),
    sourceOrderId: integer("source_order_id"),
    milestoneKey: text("milestone_key"),
    discountType: text("discount_type").notNull(),
    discountValuePaise: integer("discount_value_paise").notNull(),
    maxDiscountPaise: integer("max_discount_paise"),
    minSubtotalPaise: integer("min_subtotal_paise").notNull().default(0),
    status: text("status").notNull().default("PENDING"),
    reservationToken: text("reservation_token"),
    reservedOrderId: integer("reserved_order_id"),
    reservedAt: integer("reserved_at"),
    redeemedOrderId: integer("redeemed_order_id"),
    redeemedAt: integer("redeemed_at"),
    createdAt: integer("created_at").notNull().default(nowSql),
    validFrom: integer("valid_from"),
    expiresAt: integer("expires_at"),
    metadata: text("metadata").notNull().default("{}"),
  },
  (t) => [
    index("promotion_coupons_phone_idx").on(t.customerPhone, t.status),
    index("promotion_coupons_reservation_idx").on(t.reservationToken),
    index("promotion_coupons_source_idx").on(t.sourceOrderId),
    uniqueIndex("promotion_coupons_milestone_unique").on(t.milestoneKey),
  ],
);

export const promotionAuditLog = sqliteTable(
  "promotion_audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    store: text("store").notNull(),
    couponId: integer("coupon_id").references(() => promotionCoupons.id, {
      onDelete: "set null",
    }),
    orderId: integer("order_id"),
    customerPhone: text("customer_phone"),
    action: text("action").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    reason: text("reason"),
    actor: text("actor").notNull().default("system"),
    metadata: text("metadata").notNull().default("{}"),
    createdAt: integer("created_at").notNull().default(nowSql),
  },
  (t) => [
    index("promotion_audit_coupon_idx").on(t.couponId),
    index("promotion_audit_order_idx").on(t.store, t.orderId),
  ],
);

export const checkoutIdempotency = sqliteTable(
  "checkout_idempotency",
  {
    idempotencyKey: text("idempotency_key").primaryKey(),
    store: text("store").notNull(),
    requestHash: text("request_hash").notNull(),
    status: text("status").notNull().default("PROCESSING"),
    orderId: integer("order_id"),
    responseJson: text("response_json"),
    createdAt: integer("created_at").notNull().default(nowSql),
    updatedAt: integer("updated_at").notNull().default(nowSql),
  },
  (t) => [index("checkout_idempotency_created_idx").on(t.createdAt)],
);

export const shelfFirstBuyClaims = sqliteTable(
  "shelf_firstbuy_claims",
  {
    normalizedPhone: text("normalized_phone").primaryKey(),
    reservationToken: text("reservation_token").notNull().unique(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    orderId: integer("order_id").unique(),
    status: text("status").notNull().default("RESERVED"),
    reservedAt: integer("reserved_at").notNull().default(nowSql),
    expiresAt: integer("expires_at").notNull(),
    consumedAt: integer("consumed_at"),
    releasedAt: integer("released_at"),
    releaseReason: text("release_reason"),
  },
  (t) => [index("shelf_firstbuy_status_idx").on(t.status, t.expiresAt)],
);

export const promotionReviewFlags = sqliteTable(
  "promotion_review_flags",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    store: text("store").notNull(),
    orderId: integer("order_id").notNull(),
    couponId: integer("coupon_id").references(() => promotionCoupons.id, {
      onDelete: "set null",
    }),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("OPEN"),
    metadata: text("metadata").notNull().default("{}"),
    createdAt: integer("created_at").notNull().default(nowSql),
    resolvedAt: integer("resolved_at"),
  },
  (t) => [
    uniqueIndex("promotion_review_unique").on(t.store, t.orderId, t.couponId, t.reason),
  ],
);

export const customerStories = sqliteTable(
  "customer_stories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    location: text("location").notNull(),
    text: text("text").notNull(),
    rating: integer("rating").notNull(), // 1–5, explicitly chosen by submitter
    isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at").notNull().default(nowSql),
    // Added via migration 0004 — 'shelf' = Shelf Collection, 'food' = Pulavs & Curries
    zone: text("zone", { enum: ["shelf", "food"] }).notNull().default("shelf"),
    // Optional slug/menu ID. Null keeps homepage testimonials product-agnostic.
    productId: text("product_id"),
  },
  (t) => [
    index("customer_stories_approved_idx").on(t.isApproved),
    index("customer_stories_created_at_idx").on(t.createdAt),
    index("customer_stories_zone_idx").on(t.zone),
    index("customer_stories_product_idx").on(t.productId),
  ]
);

// Shared by both storefronts so a six-digit customer-facing order number can
// never be issued twice, even when orders live in different tables.
export const orderNumberRegistry = sqliteTable("order_number_registry", {
  orderNumber: integer("order_number").primaryKey(),
  store: text("store").notNull(), // "shelf" | "food"
  createdAt: integer("created_at").notNull().default(nowSql),
});

// ─────────────────────────────────────────────────────────────────────────────
// 21. order_lifetime_counts  (cumulative stats preserved after 3-month purge)
// ─────────────────────────────────────────────────────────────────────────────
export const orderLifetimeCounts = sqliteTable(
  "order_lifetime_counts",
  {
    id:           integer("id").primaryKey({ autoIncrement: true }),
    store:        text("store").notNull(),        // "shelf" | "food"
    period:       text("period").notNull(),        // "YYYY-MM"
    count:        integer("count").notNull().default(0),
    totalRevenue: real("total_revenue").notNull().default(0),
    purgedAt:     integer("purged_at").notNull().default(nowSql),
  },
  (t) => [
    uniqueIndex("order_lifetime_counts_store_period_unique").on(t.store, t.period),
  ]
);
