import type { DeliverySelection } from "@/components/food/DeliveryPicker";
import type { SlotSelection } from "@/components/food/SlotPicker";
import type { FoodCartItem } from "@/lib/food/cart";
import { FOOD_PICKUP_MAPS_URL } from "@/lib/food/order-config";
import { formatIndianAmount } from "@/lib/formatters/currency";
import type { FoodPaymentOption } from "./types";

type FoodCheckoutWhatsAppParams = {
  whatsappNumber: string;
  items: FoodCartItem[];
  selectedSlot: SlotSelection | null;
  deliverySelection: DeliverySelection;
  customerName: string;
  customerPhone: string;
  deliveryFee: number;
  couponCode: string | null;
  couponDiscount: number;
  orderTotal: number;
  paymentOption: FoodPaymentOption;
  freeChocolates: boolean;
  freeDelivery: boolean;
};

export function buildFoodCheckoutWhatsAppUrl({
  whatsappNumber,
  items,
  selectedSlot,
  deliverySelection,
  customerName,
  customerPhone,
  deliveryFee,
  couponCode,
  couponDiscount,
  orderTotal,
  paymentOption,
  freeChocolates,
  freeDelivery,
}: FoodCheckoutWhatsAppParams) {
  const itemLines = items.map(
    ({ dish, variantLabel, addOns, customization, quantity, itemPrice }) => {
      const name = variantLabel
        ? `${dish.name} (${variantLabel})`
        : dish.name;
      const details = [
        addOns?.length
          ? `Add-ons: ${addOns.map((addOn) => addOn.name).join(", ")}`
          : "",
        customization ? `Note: ${customization}` : "",
      ].filter(Boolean);

      return `- ${name} x ${quantity} = Rs.${formatIndianAmount(itemPrice * quantity)}${
        details.length ? `\n  ${details.join("\n  ")}` : ""
      }`;
    },
  );
  const slotLine = selectedSlot
    ? `${selectedSlot.meal === "lunch" ? "Lunch" : "Dinner"} - ${selectedSlot.dateLabel}`
    : "Not selected - please confirm via chat";
  const deliveryText =
    deliverySelection.mode === "pickup"
      ? `Self pickup - ${FOOD_PICKUP_MAPS_URL}`
      : deliverySelection.mode === "delivery"
        ? `Door delivery (${deliverySelection.distanceKm ?? "pending"} km), estimated fee Rs.${formatIndianAmount(deliveryFee)}`
        : "Not selected";
  const customerLines = customerName.trim()
    ? [
        `Name: ${customerName.trim()}`,
        customerPhone ? `Phone: ${customerPhone}` : "",
      ]
    : [];

  const message = [
    "Hi! I would like to place a Pulavs & Curries order.",
    "",
    ...customerLines,
    `Slot: ${slotLine}`,
    `Mode: ${deliveryText}`,
    "",
    "My order:",
    ...itemLines,
    ...(couponDiscount > 0
      ? [`Coupon ${couponCode}: -Rs.${formatIndianAmount(couponDiscount)}`]
      : []),
    ...(freeChocolates ? ["Reward: 3 free Brown Chocolates"] : []),
    ...(freeDelivery ? ["Reward: Free delivery within 3 km"] : []),
    "",
    `Estimated order total: Rs.${formatIndianAmount(orderTotal)}`,
    ...(deliverySelection.mode === "delivery" && paymentOption === "food_only"
      ? [
          `Estimated amount payable to rider: Rs.${formatIndianAmount(deliveryFee)}`,
        ]
      : []),
    "Please confirm availability and delivery time. Thank you!",
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
