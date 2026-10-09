import { Gift, Ticket, Truck, type LucideIcon } from "lucide-react";
import {
  FLAT100_THRESHOLD,
  FLAT50_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/services/shipping-fees";
import {
  FOOD_FREE_CHOCOLATE_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_REWARD_DISCOUNT_PERCENT,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
} from "@/lib/food/rewards";

export type RewardMilestone = {
  threshold: number;
  label: string;
  detail: string;
  icon: LucideIcon;
};

export const SHELF_REWARD_MILESTONES: readonly RewardMilestone[] = [
  {
    threshold: FLAT50_THRESHOLD,
    label: "Rs.50 off",
    detail: "Use FLAT50",
    icon: Gift,
  },
  {
    threshold: FLAT100_THRESHOLD,
    label: "Rs.100 off",
    detail: "Use FLAT100",
    icon: Ticket,
  },
  {
    threshold: FREE_SHIPPING_THRESHOLD,
    label: "Free shipping",
    detail: "Automatic reward",
    icon: Truck,
  },
];

export const FOOD_REWARD_MILESTONES: readonly RewardMilestone[] = [
  {
    threshold: FOOD_FREE_CHOCOLATE_THRESHOLD,
    label: "3 Brown Chocolates",
    detail: "Free reward",
    icon: Gift,
  },
  {
    threshold: FOOD_REWARD_EARNING_THRESHOLD,
    label: `Rs.${FOOD_REWARD_MAX_DISCOUNT} off next order`,
    detail: `${FOOD_REWARD_DISCOUNT_PERCENT}% off, up to Rs.${FOOD_REWARD_MAX_DISCOUNT}`,
    icon: Ticket,
  },
  {
    threshold: FOOD_FREE_DELIVERY_THRESHOLD,
    label: "Free delivery",
    detail: `Within ${FOOD_FREE_DELIVERY_RADIUS_KM} km`,
    icon: Truck,
  },
];

export function calculateRewardProgress(
  subtotal: number,
  rewards: readonly RewardMilestone[],
): number {
  if (subtotal <= 0) return 0;

  const segmentSize = 100 / rewards.length;
  for (let index = 0; index < rewards.length; index += 1) {
    const previousThreshold = index === 0 ? 0 : rewards[index - 1].threshold;
    const threshold = rewards[index].threshold;

    if (subtotal < threshold) {
      const segmentProgress =
        (subtotal - previousThreshold) / (threshold - previousThreshold);
      return Math.max(3, index * segmentSize + segmentProgress * segmentSize);
    }
  }

  return 100;
}

export function getNextRewardMilestone(
  subtotal: number,
  rewards: readonly RewardMilestone[],
) {
  return rewards.find((reward) => subtotal < reward.threshold) ?? null;
}
