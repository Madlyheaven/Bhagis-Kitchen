// ─── Owner notification via Telegram ─────────────────────────────────────────
// Sends an instant Telegram message to the owner when a new order is paid.
// Never throws — a notification failure must never affect order processing.
//
// Required Cloudflare secrets:
//   TELEGRAM_BOT_TOKEN  — from BotFather
//   TELEGRAM_CHAT_ID    — your personal Telegram chat ID

export async function notifyOwnerTelegram(
  message: string,
  env: Record<string, string | undefined>
): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn("[notify] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set — skipping");
    return;
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
          disable_web_page_preview: false,
        }),
      }
    );

    if (!res.ok) {
      const body = await res.text();
      console.error("[notify] Telegram API error:", res.status, body);
    }
  } catch (err) {
    // Do NOT rethrow — notification failure must never block order processing
    console.error("[notify] Telegram notification failed:", err);
  }
}

// ─── Shelf Life (store) order message ────────────────────────────────────────

export interface ShelfLifeNotification {
  orderId: number;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  shippingLine1: string;
  shippingLine2: string | null | undefined;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  subtotal: number;
  shippingFee: number;
  couponDiscount: number;
  total: number;
  items: { productName: string; quantity: number; unitPrice: number }[];
}

export function buildShelfLifeMessage(o: ShelfLifeNotification): string {
  const name = `${o.customerFirstName} ${o.customerLastName}`.trim();
  const address = [
    o.shippingLine1,
    o.shippingLine2,
    o.shippingCity,
    o.shippingState,
    o.shippingPincode,
  ]
    .filter(Boolean)
    .join(", ");

  const itemLines = o.items
    .map(
      (i) =>
        `  • ${i.productName} \u00d7${i.quantity} \u2014 \u20b9${Math.round(i.unitPrice * i.quantity)}`
    )
    .join("\n");

  const lines = [
    `\u{1F6CD}\uFE0F <b>New Shelf Life Order #BK-${o.orderId}</b>`,
    ``,
    `\u{1F464} ${name}`,
    `\u{1F4DE} +91 ${o.customerPhone}`,
    `\u{1F3E0} ${address}`,
    ``,
    `<b>Items:</b>`,
    itemLines,
    ``,
    `\u{1F4B0} Subtotal: \u20b9${Math.round(o.subtotal)}`,
  ];

  if (o.shippingFee > 0) lines.push(`\u{1F69A} Shipping: \u20b9${Math.round(o.shippingFee)}`);
  if (o.couponDiscount > 0) lines.push(`\u{1F3DF}\uFE0F Discount: -\u20b9${Math.round(o.couponDiscount)}`);
  lines.push(`<b>\u2705 Total Paid: \u20b9${Math.round(o.total)}</b>`);

  return lines.join("\n");
}

// ─── Ready to Eat (food) order message ───────────────────────────────────────

export interface ReadyToEatNotification {
  orderId: number;
  customerName: string;
  customerPhone: string;
  deliveryMode: string;   // "pickup" | "rapido"
  deliveryLat: number | null | undefined;
  deliveryLon: number | null | undefined;
  slotDate: string;       // "YYYY-MM-DD"
  slotMeal: string;       // "lunch" | "dinner"
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentOption: string;  // "food_only" | "full"
  items: { name: string; quantity: number; price: number; variantLabel?: string }[];
}

export function buildReadyToEatMessage(o: ReadyToEatNotification): string {
  const locationLine =
    o.deliveryMode === "rapido" && o.deliveryLat && o.deliveryLon
      ? `\u{1F4CD} <a href="https://www.google.com/maps?q=${o.deliveryLat},${o.deliveryLon}">View on Maps</a> (Rapido)`
      : `\u{1F3E0} Self Pickup`;

  const mealLabel =
    o.slotMeal.charAt(0).toUpperCase() + o.slotMeal.slice(1);

  const itemLines = o.items
    .map((i) => {
      const variant = i.variantLabel ? ` (${i.variantLabel})` : "";
      return `  \u2022 ${i.name}${variant} \u00d7${i.quantity} \u2014 \u20b9${Math.round(i.price * i.quantity)}`;
    })
    .join("\n");

  const lines = [
    `\u{1F37D}\uFE0F <b>New Ready to Eat Order #BKF-${o.orderId}</b>`,
    ``,
    `\u{1F464} ${o.customerName}`,
    `\u{1F4DE} +91 ${o.customerPhone}`,
    `\u{1F550} Slot: ${mealLabel} on ${o.slotDate}`,
    locationLine,
    ``,
    `<b>Items:</b>`,
    itemLines,
    ``,
    `\u{1F4B0} Subtotal: \u20b9${Math.round(o.subtotal)}`,
  ];

  if (o.deliveryMode === "rapido") {
    if (o.paymentOption === "full") {
      lines.push(`\u{1F6F5} Rapido Delivery: \u20b9${Math.round(o.deliveryFee)}`);
      lines.push(`<b>\u2705 Total Paid: \u20b9${Math.round(o.total)}</b>`);
    } else {
      lines.push(`<b>\u2705 Food Paid: \u20b9${Math.round(o.total)}</b>`);
      lines.push(`\u26A0\uFE0F Delivery fee \u20b9${Math.round(o.deliveryFee)} collected by Rapido on arrival`);
    }
  } else {
    lines.push(`<b>\u2705 Total Paid: \u20b9${Math.round(o.total)}</b>`);
  }

  return lines.join("\n");
}
