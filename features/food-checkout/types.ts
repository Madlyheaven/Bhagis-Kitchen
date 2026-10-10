import type { SlotSelection } from "@/components/food/SlotPicker";
import type { FoodCartItem } from "@/lib/food/cart";
import type { FoodOrderPaymentSummary } from "@/lib/food/razorpay-checkout";
import type { FoodRewardWallet } from "@/lib/food/reward-coupons";

export type FoodPaymentOption = "food_only" | "full";

export type RewardWallet = FoodRewardWallet;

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
