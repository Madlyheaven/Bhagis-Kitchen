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
          disable_web_page_preview: true,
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
        `    \u{1F37D} ${i.productName} x${i.quantity}  \u2014  Rs.${Math.round(i.unitPrice * i.quantity)}`
    )
    .join("\n");

  const lines = [
    `\u{1F389} <b>New Order at Bhagi's Kitchen!</b>`,
    `<code>\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501</code>`,
    ``,
    `\u{1F4E6} <b>Order #BK-${o.orderId}</b>`,
    ``,
    `\u{1F464} <b>${name}</b>`,
    `\u{1F4F1} +91 ${o.customerPhone}`,
    `\u{1F4CD} ${address}`,
    ``,
    `<code>\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 ITEMS \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500</code>`,
    itemLines,
    `<code>\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500</code>`,
    ``,
    `\u{1F4B0} Subtotal   : <b>Rs.${Math.round(o.subtotal)}</b>`,
  ];

  if (o.shippingFee > 0) {
    lines.push(`\u{1F69A} Shipping   : <b>Rs.${Math.round(o.shippingFee)}</b>`);
  }
  if (o.couponDiscount > 0) {
    lines.push(`\u{1F3DF} Discount   : <b>-Rs.${Math.round(o.couponDiscount)}</b>`);
  }

  lines.push(`\u2705 <b>Total Paid  : Rs.${Math.round(o.total)}</b>`);
  lines.push(``);
  lines.push(`<code>\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501</code>`);
  lines.push(`\u{1F49B} Someone just trusted Bhagi's Kitchen with their taste buds!`);
  lines.push(`Pack this order with love \u2014 make them a regular. \u{1F64F}`);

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
      ? `\u{1F4CD} <a href="https://www.google.com/maps?q=${o.deliveryLat},${o.deliveryLon}">View Delivery Location</a> (Rapido)`
      : `\u{1F3E0} Self Pickup`;

  const mealEmoji = o.slotMeal === "dinner" ? "\u{1F319}" : "\u2600\uFE0F";
  const mealLabel = o.slotMeal.charAt(0).toUpperCase() + o.slotMeal.slice(1);

  const itemLines = o.items
    .map((i) => {
      const variant = i.variantLabel ? ` (${i.variantLabel})` : "";
      return `    \u{1F37D} ${i.name}${variant} x${i.quantity}  \u2014  Rs.${Math.round(i.price * i.quantity)}`;
    })
    .join("\n");

  const lines = [
    `\u{1F372} <b>New Ready to Eat Order!</b>`,
    `<code>\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501</code>`,
    ``,
    `\u{1F4E6} <b>Order #BKF-${o.orderId}</b>`,
    ``,
    `\u{1F464} <b>${o.customerName}</b>`,
    `\u{1F4F1} +91 ${o.customerPhone}`,
    `${mealEmoji} <b>${mealLabel}</b> on ${o.slotDate}`,
    locationLine,
    ``,
    `<code>\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 ITEMS \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500</code>`,
    itemLines,
    `<code>\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500</code>`,
    ``,
    `\u{1F4B0} Subtotal   : <b>Rs.${Math.round(o.subtotal)}</b>`,
  ];

  if (o.deliveryMode === "rapido") {
    if (o.paymentOption === "full") {
      lines.push(`\u{1F6F5} Rapido     : <b>Rs.${Math.round(o.deliveryFee)}</b>`);
      lines.push(`\u2705 <b>Total Paid  : Rs.${Math.round(o.total)}</b>`);
    } else {
      lines.push(`\u2705 <b>Food Paid   : Rs.${Math.round(o.total)}</b>`);
      lines.push(`\u26A0\uFE0F Delivery Rs.${Math.round(o.deliveryFee)} \u2014 collected by Rapido on arrival`);
    }
  } else {
    lines.push(`\u2705 <b>Total Paid  : Rs.${Math.round(o.total)}</b>`);
  }

  lines.push(``);
  lines.push(`<code>\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501</code>`);
  lines.push(`\u{1F49B} Fresh order in! Cook it with your signature love, Bhagi! \u{1F64F}`);

  return lines.join("\n");
}
