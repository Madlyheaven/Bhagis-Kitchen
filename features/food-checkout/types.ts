import type { SlotSelection } from "@/components/food/SlotPicker";
import type { FoodCartItem } from "@/lib/food/cart";
import type { FoodOrderPaymentSummary } from "@/lib/food/razorpay-checkout";

export type FoodPaymentOption = "food_only" | "full";

export type RewardWallet = {
  qualifyingDeliveredThisMonth: number;
  progressInCurrentMilestone: number;
  ordersUntilNextLoyaltyReward: number;
  coupons: Array<{
    code: string;
    rewardType: string;
    status: "PENDING" | "ACTIVE" | "REDEEMED" | "REVOKED" | "EXPIRED";
    expiresAt: number | null;
    minSubtotal: number;
    benefit: string;
  }>;
};

export type FoodOrderConfirmation = FoodOrderPaymentSummary & {
  ownerWhatsAppUrl: string;
  customerName: string;
  customerPhone: string;
  confirmedAt: string;
  slot: SlotSelection;
  deliveryMode: "pickup" | "rapido";
  deliveryCoordinates: { lat: number; lon: number } | null;
  distanceKm: number | null;
  items: FoodCartItem[];
  couponCode: string | null;
  freeChocolates: boolean;
};

export const FOOD_REWARD_WALLET_STORAGE = {
  token: "bhagis_food_reward_wallet_token",
  phone: "bhagis_food_reward_wallet_phone",
} as const;
