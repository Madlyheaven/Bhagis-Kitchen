const DEFAULT_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "91XXXXXXXXXX";

export function buildWhatsAppOrderUrl(orderId?: string, number = DEFAULT_NUMBER) {
  const baseMessage = orderId
    ? `Hi! I need help with my order ${orderId}`
    : "Hi! I need help with my order";

  return `https://wa.me/${number}?text=${encodeURIComponent(baseMessage)}`;
}

