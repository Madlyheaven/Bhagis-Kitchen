"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Gift,
  Sparkles,
  Tag,
  TicketPercent,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useFoodCart } from "@/lib/food/cart";
import {
  DISCOUNT_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
  FREEBIE_THRESHOLD,
} from "@/lib/services/shipping-fees";
import {
  FOOD_COUPON_THRESHOLD,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_LADDU_THRESHOLD,
  FOOD_REWARD_COUPON_CODE,
} from "@/lib/food/rewards";

const SHELF_REWARDS = [
  {
    threshold: DISCOUNT_THRESHOLD,
    label: "10% off",
    detail: "Up to Rs.100",
    icon: Tag,
  },
  {
    threshold: FREE_SHIPPING_THRESHOLD,
    label: "Free shipping",
    detail: "Use FREESHIPPING",
    icon: Truck,
  },
  {
    threshold: FREEBIE_THRESHOLD,
    label: "Free gift",
    detail: "With your order",
    icon: Gift,
  },
] as const;

const FOOD_REWARDS = [
  {
    threshold: FOOD_COUPON_THRESHOLD,
    label: "50% off",
    detail: `${FOOD_REWARD_COUPON_CODE} - up to Rs.50`,
    icon: TicketPercent,
  },
  {
    threshold: FOOD_FREE_LADDU_THRESHOLD,
    label: "Free laddu",
    detail: "Dry fruit laddu",
    icon: Gift,
  },
  {
    threshold: FOOD_FREE_DELIVERY_THRESHOLD,
    label: "Free delivery",
    detail: "Within 5 km",
    icon: Truck,
  },
] as const;

type Reward = (typeof SHELF_REWARDS)[number] | (typeof FOOD_REWARDS)[number];

function calcFill(subtotal: number, rewards: readonly Reward[]): number {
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

function getNextReward(subtotal: number, rewards: readonly Reward[]) {
  return rewards.find((reward) => subtotal < reward.threshold) ?? null;
}

interface OfferProgressBarProps {
  className?: string;
  store?: "shelf" | "food";
  /** When true the bar starts collapsed — only subtotal + mini progress bar visible */
  collapsible?: boolean;
}

export function OfferProgressBar({
  className = "",
  store = "shelf",
  collapsible = false,
}: OfferProgressBarProps) {
  const [expanded, setExpanded] = useState(false);
  const shelfCart = useCart();
  const foodCart = useFoodCart();
  const isFood = store === "food";
  const rewards = isFood ? FOOD_REWARDS : SHELF_REWARDS;
  const subtotal = isFood ? foodCart.totalPrice : shelfCart.subtotal;
  const isHydrated = isFood || shelfCart.isHydrated;
  const finalThreshold = rewards[rewards.length - 1].threshold;

  const fill = useMemo(() => calcFill(subtotal, rewards), [rewards, subtotal]);
  const nextReward = useMemo(
    () => getNextReward(subtotal, rewards),
    [rewards, subtotal],
  );
  const unlockedCount = rewards.filter(
    (reward) => subtotal >= reward.threshold,
  ).length;
  const amountToNext = nextReward
    ? Math.max(0, Math.ceil(nextReward.threshold - subtotal))
    : 0;
  const theme = isFood
    ? {
        border: "border-[#E9E9EB]",
        shadow: "shadow-[0_10px_30px_rgba(28,28,28,0.07)]",
        header: "border-[#E9E9EB] bg-[#F8F8F8]",
        icon: "bg-[#FFF1F2] text-[#E23744]",
        eyebrow: "text-[#E23744]",
        title: "text-[#1C1C1C]",
        subtotal: "border-[#E9E9EB]",
        muted: "text-[#696969]",
        strong: "text-[#1C1C1C]",
        track: "bg-[#F5F5F6]",
        fill: "bg-[#E23744]",
        unlocked: "border-[#E23744] bg-[#E23744] text-white",
        locked: "border-[#E9E9EB] bg-white text-[#9A9A9A]",
        threshold: "text-[#E23744]",
      }
    : {
        border: "border-[#DDE7E0]",
        shadow: "shadow-[0_10px_30px_rgba(28,54,40,0.07)]",
        header: "border-[#E8EEE9] bg-[#F8FBF9]",
        icon: "bg-[#E6F3EA] text-[#1B4332]",
        eyebrow: "text-[#40916C]",
        title: "text-[#1A2614]",
        subtotal: "border-[#D4E8DA]",
        muted: "text-[#7A9580]",
        strong: "text-[#1B4332]",
        track: "bg-[#E8EFEA]",
        fill: "bg-[#1B4332]",
        unlocked: "border-[#1B4332] bg-[#1B4332] text-white",
        locked: "border-[#DDE7E0] bg-white text-[#8AA08E]",
        threshold: "text-[#40916C]",
      };

  if (!isHydrated) return null;

  /* ── Collapsed view (only for collapsible mode) ── */
  if (collapsible && !expanded) {
    return (
      <section
        className={`overflow-hidden rounded-lg border bg-white ${theme.border} ${className}`}
        aria-label="Offer rewards progress"
      >
        <div className="px-4 py-3">
          {/* Subtotal row + toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${theme.icon}`}
              >
                <Sparkles className="h-3 w-3" />
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.16em] ${theme.muted}`}
              >
                Subtotal
              </span>
              <span className={`text-sm font-black ${theme.strong}`}>
                Rs.{Math.ceil(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${theme.border} hover:bg-gray-50`}
              aria-label="Show full cart rewards"
            >
              <ChevronUp className={`h-4 w-4 ${theme.muted}`} />
            </button>
          </div>

          {/* Compact progress bar with milestone icons only */}
          <div className="mt-2.5 px-4">
            <div
              className="relative h-8"
              role="progressbar"
              aria-label="Cart rewards progress"
              aria-valuemin={0}
              aria-valuemax={finalThreshold}
              aria-valuenow={Math.min(Math.ceil(subtotal), finalThreshold)}
            >
              {/* Track */}
              <div
                className={`absolute left-0 right-0 top-3 h-2 -translate-y-1/2 overflow-hidden rounded-full ${theme.track}`}
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ease-out ${theme.fill}`}
                  style={{ width: `${fill}%` }}
                />
              </div>

              {/* Milestone icon markers */}
              {rewards.map((reward, index) => {
                const Icon = reward.icon;
                const unlocked = subtotal >= reward.threshold;
                const active = nextReward?.threshold === reward.threshold;
                const position = ((index + 1) / rewards.length) * 100;

                return (
                  <div
                    key={reward.threshold}
                    className="absolute top-0 z-10 -translate-x-1/2"
                    style={{ left: `${position}%` }}
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-[0_2px_6px_rgba(27,67,50,0.1)] transition-colors ${
                        unlocked
                          ? theme.unlocked
                          : active
                            ? "border-[#E6B656] bg-[#FFF8E7] text-[#946200]"
                            : theme.locked
                      }`}
                    >
                      {unlocked ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Icon className="h-3 w-3" />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ── Expanded / full view ── */
  const sectionEl = (
    <section
      className={
        collapsible
          ? `overflow-hidden rounded-xl border bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.12)] ${theme.border}`
          : `overflow-hidden rounded-lg border bg-white ${theme.border} ${theme.shadow} ${className}`
      }
      aria-label="Offer rewards progress"
    >
      <div className={`border-b px-4 py-4 sm:px-5 ${theme.header}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${theme.icon}`}
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-[0.18em] ${theme.eyebrow}`}
                >
                  Cart rewards
                </p>
                <p
                  className={`text-sm font-bold leading-snug sm:text-base ${theme.title}`}
                >
                  {nextReward
                    ? `Add Rs.${amountToNext} more to unlock ${nextReward.label}`
                    : "All rewards unlocked for this order"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`flex shrink-0 items-center justify-between gap-3 rounded-full border bg-white px-3 py-2 sm:justify-start ${theme.subtotal}`}
            >
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.16em] ${theme.muted}`}
              >
                Subtotal
              </span>
              <span className={`text-sm font-black ${theme.strong}`}>
                Rs.{Math.ceil(subtotal)}
              </span>
            </div>

            {/* Collapse button — only shown in collapsible mode */}
            {collapsible && (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${theme.border} hover:bg-gray-50`}
                aria-label="Collapse cart rewards"
              >
                <ChevronDown className={`h-4 w-4 ${theme.muted}`} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div
            className={`flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.14em] ${theme.muted}`}
          >
            <span>
              {unlockedCount} of {rewards.length} rewards unlocked
            </span>
            <span className={`shrink-0 ${theme.strong}`}>
              {nextReward
                ? `Rs.${Math.ceil(subtotal)} / Rs.${nextReward.threshold}`
                : "Complete"}
            </span>
          </div>
        </div>
      </div>

      <div className="px-10 pb-3 pt-4 sm:px-16 sm:pb-4 sm:pt-5">
        <div
          className="relative h-28 sm:h-24"
          role="progressbar"
          aria-label="Cart rewards progress"
          aria-valuemin={0}
          aria-valuemax={finalThreshold}
          aria-valuenow={Math.min(Math.ceil(subtotal), finalThreshold)}
          aria-valuetext={
            nextReward
              ? `Add Rs.${amountToNext} more to unlock ${nextReward.label}`
              : "All cart rewards unlocked"
          }
        >
          <div
            className={`absolute left-0 right-0 top-4 h-2 -translate-y-1/2 overflow-hidden rounded-full ${theme.track}`}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-500 ease-out ${theme.fill}`}
              style={{ width: `${fill}%` }}
            />
          </div>

          {rewards.map((reward, index) => {
            const Icon = reward.icon;
            const unlocked = subtotal >= reward.threshold;
            const active = nextReward?.threshold === reward.threshold;
            const position = ((index + 1) / rewards.length) * 100;

            return (
              <div
                key={reward.threshold}
                className="absolute top-0 z-10 flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${position}%` }}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-[0_2px_6px_rgba(27,67,50,0.1)] transition-colors ${
                    unlocked
                      ? theme.unlocked
                      : active
                        ? "border-[#E6B656] bg-[#FFF8E7] text-[#946200]"
                        : theme.locked
                  }`}
                >
                  {unlocked ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </span>

                <div className="mt-2 w-20 text-center sm:w-36">
                  <div className="flex min-h-8 flex-col items-center justify-start gap-1 sm:min-h-0 sm:flex-row sm:justify-center">
                    <p
                      className={`text-xs font-bold leading-tight sm:text-sm ${theme.title}`}
                    >
                      {reward.label}
                    </p>
                    {active ? (
                      <span className="rounded-full bg-[#FFE8A3] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-[0.1em] text-[#7A4D00] sm:text-[9px]">
                        Next
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`mt-1 hidden text-xs leading-snug sm:block ${theme.muted}`}
                  >
                    {reward.detail}
                  </p>
                  <p
                    className={`mt-1 text-[10px] font-bold sm:text-[11px] ${theme.threshold}`}
                  >
                    Rs.{reward.threshold}+
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );

  /* When NOT collapsible, return the section directly */
  if (!collapsible) return sectionEl;

  /* When collapsible + expanded, float upward from the footer */
  return (
    <div className={`relative ${className}`}>
      <div className="absolute bottom-0 left-0 right-0 z-20">{sectionEl}</div>
    </div>
  );
}
