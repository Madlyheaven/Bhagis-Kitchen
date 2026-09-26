"use client";

import { useMemo } from "react";
import { Check, Gift, Sparkles, Tag, Truck } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import {
  DISCOUNT_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
  FREEBIE_THRESHOLD,
} from "@/lib/services/shipping-fees";

const REWARDS = [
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

function calcFill(subtotal: number): number {
  if (subtotal >= FREEBIE_THRESHOLD) return 100;
  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    return (
      66.67 +
      ((subtotal - FREE_SHIPPING_THRESHOLD) /
        (FREEBIE_THRESHOLD - FREE_SHIPPING_THRESHOLD)) *
        33.33
    );
  }
  if (subtotal >= DISCOUNT_THRESHOLD) {
    return (
      33.33 +
      ((subtotal - DISCOUNT_THRESHOLD) /
        (FREE_SHIPPING_THRESHOLD - DISCOUNT_THRESHOLD)) *
        33.33
    );
  }
  if (subtotal > 0) {
    return Math.max(3, (subtotal / DISCOUNT_THRESHOLD) * 33.33);
  }
  return 0;
}

function getNextReward(subtotal: number) {
  return REWARDS.find((reward) => subtotal < reward.threshold) ?? null;
}

interface OfferProgressBarProps {
  className?: string;
}

export function OfferProgressBar({ className = "" }: OfferProgressBarProps) {
  const { subtotal, isHydrated } = useCart();

  const fill = useMemo(() => calcFill(subtotal), [subtotal]);
  const nextReward = useMemo(() => getNextReward(subtotal), [subtotal]);
  const unlockedCount = REWARDS.filter((reward) => subtotal >= reward.threshold).length;
  const amountToNext = nextReward
    ? Math.max(0, Math.ceil(nextReward.threshold - subtotal))
    : 0;

  if (!isHydrated) return null;

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-[#D4E8DA] bg-white shadow-[0_12px_28px_rgba(27,67,50,0.08)] ${className}`}
      aria-label="Offer rewards progress"
    >
      <div className="border-b border-[#EEF4EF] bg-[#F7FBF8] px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6F3EA] text-[#1B4332]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#40916C]">
                  Cart rewards
                </p>
                <p className="text-sm font-bold leading-snug text-[#1A2614] sm:text-base">
                  {nextReward
                    ? `Add Rs.${amountToNext} more to unlock ${nextReward.label}`
                    : "All rewards unlocked for this order"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 rounded-full border border-[#D4E8DA] bg-white px-3 py-2 sm:justify-start">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7A9580]">
              Subtotal
            </span>
            <span className="text-sm font-black text-[#1B4332]">Rs.{Math.ceil(subtotal)}</span>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A9580]">
            <span>
              {unlockedCount} of {REWARDS.length} rewards unlocked
            </span>
            <span className="shrink-0 text-[#1B4332]">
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
          aria-valuemax={FREEBIE_THRESHOLD}
          aria-valuenow={Math.min(Math.ceil(subtotal), FREEBIE_THRESHOLD)}
          aria-valuetext={
            nextReward
              ? `Add Rs.${amountToNext} more to unlock ${nextReward.label}`
              : "All cart rewards unlocked"
          }
        >
          <div className="absolute left-0 right-0 top-4 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-[#E8EFEA]">
            <div
              className="h-full rounded-full bg-[#1B4332] transition-[width] duration-500 ease-out"
              style={{ width: `${fill}%` }}
            />
          </div>

          {REWARDS.map((reward, index) => {
            const Icon = reward.icon;
            const unlocked = subtotal >= reward.threshold;
            const active = nextReward?.threshold === reward.threshold;
            const position = ((index + 1) / REWARDS.length) * 100;

            return (
              <div
                key={reward.threshold}
                className="absolute top-0 z-10 flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${position}%` }}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-[0_2px_6px_rgba(27,67,50,0.1)] transition-colors ${
                    unlocked
                      ? "border-[#1B4332] bg-[#1B4332] text-white"
                      : active
                        ? "border-[#E6B656] bg-[#FFF8E7] text-[#946200]"
                        : "border-[#DDE7E0] bg-white text-[#8AA08E]"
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
                    <p className="text-xs font-bold leading-tight text-[#1A2614] sm:text-sm">
                      {reward.label}
                    </p>
                    {active ? (
                      <span className="rounded-full bg-[#FFE8A3] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-[0.1em] text-[#7A4D00] sm:text-[9px]">
                        Next
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 hidden text-xs leading-snug text-[#6D7F70] sm:block">
                    {reward.detail}
                  </p>
                  <p className="mt-1 text-[10px] font-bold text-[#40916C] sm:text-[11px]">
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
}
