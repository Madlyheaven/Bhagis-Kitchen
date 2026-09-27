// ─── Bhagi's Kitchen — WhatsApp Order Notification Helper ────────────────────
// Builds pre-filled wa.me links so the owner gets notified instantly
// after every paid order (food + shelf life store).

import {
  FOOD_DELIVERY_ESTIMATE_NOTICE,
  FOOD_PICKUP_MAPS_URL,
  FOOD_PICKUP_READY_NOTICE,
} from "./order-config";

const OWNER_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";

export interface FoodOrderNotifyParams {
  orderId: number;
  customerName: string;
  customerPhone: string;
  slot: { meal: "lunch" | "dinner"; dateLabel: string };
  deliveryMode: "pickup" | "rapido";
  coordinates: { lat: number; lon: number } | null;
  items: Array<{ name: string; quantity: number; itemPrice: number }>;
  subtotal: number;
  deliveryFee: number;
  paymentOption: "food_only" | "full"; // food_only = delivery COD
  amountPaid: number;
}

export function buildFoodOrderWhatsAppUrl(p: FoodOrderNotifyParams): string {
  const mealEmoji = p.slot.meal === "lunch" ? "🌞" : "🌙";
  const mealLabel = p.slot.meal === "lunch" ? "Lunch" : "Dinner";

  const locationLine =
    p.deliveryMode === "rapido" && p.coordinates
      ? `📍 Location: https://maps.google.com/?q=${p.coordinates.lat},${p.coordinates.lon}`
      : `📍 Delivery: Self Pickup`;

  const itemLines = p.items
    .map((i) => `  • ${i.name} × ${i.quantity} = ₹${i.itemPrice * i.quantity}`)
    .join("\n");

  const deliveryFeeLine =
    p.deliveryMode === "rapido"
      ? p.paymentOption === "full"
        ? `🚚 Delivery Fee: ₹${p.deliveryFee} ✅ PAID`
        : `🚚 Delivery Fee: ₹${p.deliveryFee} 💵 Cash on delivery`
      : `🚚 Delivery: Self Pickup (Free)`;

  const estimatedDeliveryFeeLine = deliveryFeeLine.replace(
    "Delivery Fee",
    "Est. Delivery Fee",
  );
  const paymentGuidanceLines =
    p.deliveryMode === "pickup"
      ? [FOOD_PICKUP_READY_NOTICE, `Pickup point: ${FOOD_PICKUP_MAPS_URL}`]
      : p.paymentOption === "full"
        ? [FOOD_DELIVERY_ESTIMATE_NOTICE, "Remaining to pay: Rs.0"]
        : [
            `Estimated amount payable to rider: Rs.${p.deliveryFee}`,
            "The final rider charge may vary.",
          ];

  const msg = [
    `🆕 *New Food Order #${p.orderId}*`,
    `━━━━━━━━━━━━━━━━━`,
    `👤 Name: ${p.customerName}`,
    `📞 Mobile: ${p.customerPhone}`,
    locationLine,
    `${mealEmoji} Slot: ${mealLabel} — ${p.slot.dateLabel}`,
    `━━━━━━━━━━━━━━━━━`,
    `🛒 *Order:*`,
    itemLines,
    `━━━━━━━━━━━━━━━━━`,
    `💰 Subtotal: ₹${p.subtotal}`,
    estimatedDeliveryFeeLine,
    `✅ *Amount Paid via Razorpay: ₹${p.amountPaid}*`,
    `━━━━━━━━━━━━━━━━━`,
    ...paymentGuidanceLines,
    `Order ID: #${p.orderId}`,
  ].join("\n");

  return `https://wa.me/${OWNER_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export interface StoreOrderNotifyParams {
  orderId: number;
  orderRef: string; // e.g. "BHG202608001"
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode: string;
  items: Array<{ productName: string; quantity: number; unitPrice: number; totalPrice: number }>;
  subtotal: number;
  shippingFee: number;
  total: number;
  razorpayPaymentId?: string | null;
}

export function buildStoreOrderWhatsAppUrl(p: StoreOrderNotifyParams): string {
  const addressParts = [p.addressLine1, p.addressLine2, p.city, p.state, p.pincode]
    .filter(Boolean)
    .join(", ");

  const itemLines = p.items
    .map((i) => `  • ${i.productName} × ${i.quantity} — ₹${i.totalPrice}`)
    .join("\n");

  const msg = [
    `🆕 *New Shelf Life Order ${p.orderRef}*`,
    `━━━━━━━━━━━━━━━━━`,
    `👤 Name: ${p.customerFirstName} ${p.customerLastName}`,
    `📞 Mobile: ${p.customerPhone}`,
    `📦 Address: ${addressParts}`,
    `━━━━━━━━━━━━━━━━━`,
    `🛒 *Items:*`,
    itemLines,
    `━━━━━━━━━━━━━━━━━`,
    `💰 Subtotal: ₹${p.subtotal}`,
    `🚚 Shipping: ₹${p.shippingFee}`,
    `✅ *Total Paid: ₹${p.total}*`,
    `━━━━━━━━━━━━━━━━━`,
    p.razorpayPaymentId ? `Razorpay Payment ID: ${p.razorpayPaymentId}` : "",
  ]
    .filter((l) => l !== "")
    .join("\n");

  return `https://wa.me/${OWNER_NUMBER}?text=${encodeURIComponent(msg)}`;
}
