import type { RewardWallet } from "@/features/food-checkout/types";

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
  items: CustomerOrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  amountPaid: number;
  amountDue: number;
  orderTotal: number;
  couponCode?: string | null;
  deliveryMode?: string | null;
  mealSlot?: string | null;
  estimatedDeliveryAt?: number | null;
  deliveredAt?: number | null;
};

export type MyOrdersResponse = {
  orders: CustomerOrder[];
  rewardWallet: RewardWallet | null;
  summary: {
    totalOrders: number;
    shelfOrders: number;
    foodOrders: number;
    totalSpent: number;
    shelfTotalSpent: number;
    foodTotalSpent: number;
  };
};
