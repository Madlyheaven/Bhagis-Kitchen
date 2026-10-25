export interface FoodOrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variantLabel?: string;
}

export interface FoodOrder {
  id: number;
  publicOrderId: number;
  customerName: string;
  customerPhone: string;
  slotDate: string;
  slotMeal: string;
  deliveryMode: string;
  deliveryLat?: number | null;
  deliveryLon?: number | null;
  deliveryFee: number;
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  earnedCouponCode?: string | null;
  total: number;
  paymentOption: string;
  paymentStatus: string;
  overCapacity?: boolean;
  fulfillmentStatus: string;
  createdAt: number;
  items: FoodOrderItem[];
}

export type FoodOrderTab = "all" | "today" | "upcoming" | "done" | "cancelled";

export const FOOD_ORDERS_PAGE_SIZE = 20;

export const FOOD_ORDER_TABS: Array<{
  key: Exclude<FoodOrderTab, "today">;
  label: string;
  icon: string;
}> = [
  { key: "all", label: "All Orders", icon: "🍜" },
  { key: "upcoming", label: "Upcoming", icon: "🕐" },
  { key: "done", label: "Done", icon: "✅" },
  { key: "cancelled", label: "Cancelled", icon: "✕" },
];

export function formatFoodOrderDate(epoch: number): string {
  if (!epoch) return "—";
  return new Date(epoch * 1000).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatFoodOrderSlot(date: string, meal: string): string {
  const parsedDate = new Date(`${date}T00:00:00`);
  const dateLabel = Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
  const emoji = meal === "dinner" ? "🌙" : "☀️";
  const mealLabel = meal.charAt(0).toUpperCase() + meal.slice(1);
  return `${emoji} ${mealLabel} — ${dateLabel}`;
}

export function isFoodOrderToday(slotDate: string): boolean {
  return slotDate === indiaDateToday();
}

export function isFutureFoodOrder(slotDate: string): boolean {
  return slotDate > indiaDateToday();
}

function indiaDateToday(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function getFoodOrderSlotCategory(
  order: FoodOrder,
): "today" | "upcoming" | "past" {
  if (
    order.fulfillmentStatus === "done" ||
    order.fulfillmentStatus === "cancelled"
  ) {
    return "past";
  }
  if (isFoodOrderToday(order.slotDate)) return "today";
  if (isFutureFoodOrder(order.slotDate)) return "upcoming";
  return "past";
}

export function getFoodOrderStatusColor(status: string): string {
  switch (status) {
    case "upcoming":
      return "#F59E0B";
    case "done":
      return "#34D399";
    case "cancelled":
      return "#FB7185";
    default:
      return "#94A3B8";
  }
}
