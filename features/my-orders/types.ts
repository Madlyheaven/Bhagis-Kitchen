export type OrderStore = "shelf" | "food";

export type CustomerOrderItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  detail?: string | null;
  imageUrl?: string | null;
  isReward?: boolean;
};

export type CustomerOrder = {
  id: string;
  store: OrderStore;
  orderNumber: string;
  placedAt: number;
  status: string;
  paymentStatus: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  items: CustomerOrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  originalDeliveryFee?: number | null;
  amountPaid: number;
  amountDue: number;
  orderTotal: number;
  couponCode?: string | null;
  paymentId?: string | null;
  deliveryAddress?: string | null;
  deliveryMode?: string | null;
  mealSlot?: string | null;
  distanceKm?: number | null;
  waybill?: string | null;
  trackingUrl?: string | null;
  estimatedDeliveryAt?: number | null;
  deliveredAt?: number | null;
  earnedCouponCode?: string | null;
};

export type MyOrdersResponse = {
  orders: CustomerOrder[];
};
