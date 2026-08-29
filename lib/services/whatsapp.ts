const DEFAULT_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";

export function buildWhatsAppOrderUrl(orderId?: string, number = DEFAULT_NUMBER) {
  const baseMessage = orderId
    ? `Hi! I need help with my order ${orderId}`
    : "Hi! I need help with my order";

  return `https://wa.me/${number}?text=${encodeURIComponent(baseMessage)}`;
}

export function buildWhatsAppCheckoutUrl(details: any, cartText: string, number = DEFAULT_NUMBER) {
  const text = `Hi! I would like to place an order.\n\n*Customer Details*\nName: ${details.name}\nMobile: ${details.mobile}\nAddress:\n${details.addressLine1}\n${details.addressLine2 ? details.addressLine2 + '\n' : ''}${details.state}, ${details.pincode}\nCountry: India\n\n*Order Details*\n${cartText}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}


