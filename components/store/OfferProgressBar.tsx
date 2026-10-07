"use client";

import { useId, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Gift,
  Sparkles,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useFoodCart } from "@/lib/food/cart";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/services/shipping-fees";
import {
  FOOD_FREE_CHOCOLATE_THRESHOLD,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_REWARD_EARNING_THRESHOLD,
} from "@/lib/food/rewards";

const SHELF_REWARDS = [
  {
    threshold: 499,
    label: "Rs.50 off",
    detail: "Use FLAT50",
    icon: Gift,
  },
  {
    threshold: 999,
    label: "Rs.100 off",
    detail: "Use FLAT100",
    icon: Sparkles,
  },
  {
    threshold: FREE_SHIPPING_THRESHOLD,
    label: "Free shipping",
    detail: "Use FREESHIPPING",
    icon: Truck,
  },
] as const;

const FOOD_REWARDS = [
  {
    threshold: FOOD_FREE_CHOCOLATE_THRESHOLD,
    label: "3 chocolates",
    detail: "Added free",
    icon: Gift,
  },
  {
    threshold: FOOD_REWARD_EARNING_THRESHOLD,
    label: "Next-order coupon",
    detail: "50% off, up to Rs.100",
    icon: Sparkles,
  },
  {
    threshold: FOOD_FREE_DELIVERY_THRESHOLD,
    label: "Free delivery",
    detail: "Within 3 km",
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
  /** When true, reward details can be opened and closed. */
  collapsible?: boolean;
  /** Cart drawers retain the compact overlay; pages use an inline disclosure. */
  placement?: "page" | "cart";
}

export function OfferProgressBar({
  className = "",
  store = "shelf",
  collapsible = false,
  placement = "page",
}: OfferProgressBarProps) {
  const [expanded, setExpanded] = useState(false);
  const disclosureId = useId();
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

  const arrowColor = isFood ? "text-[#E23744]" : "text-[#1B4332]";

  if (!isHydrated) return null;

  /* ── Non-collapsible Mode (Standard full view for checkout & pages) ── */
  if (!collapsible) {
    return (
      <section
        className={`overflow-hidden rounded-lg border bg-white ${theme.border} ${theme.shadow} ${className}`}
        aria-label="Offer rewards progress"
      >
        <div className={`border-b px-4 py-3 sm:px-5 ${theme.header}`}>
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
                      className={`mt-1 text-[10px] leading-snug ${theme.muted}`}
                    >
                      {reward.detail}
                    </p>
                    <p
                      className={`text-[10px] font-bold sm:text-[11px] ${theme.threshold}`}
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
  }

  /* ── Collapsible page mode: stays in flow and opens downward ─────────────── */
  if (placement === "page") {
    return (
      <section
        className={`overflow-hidden rounded-2xl border bg-white ${theme.border} ${theme.shadow} ${className}`}
        aria-label="Cart offers"
      >
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className={`group w-full text-left transition-colors ${
            isFood
              ? "bg-gradient-to-br from-[#FFF3F4] via-white to-white hover:bg-[#FFF7F7]"
              : "bg-gradient-to-br from-[#EFF8F2] via-white to-white hover:bg-[#F7FBF8]"
          }`}
          aria-expanded={expanded}
          aria-controls={disclosureId}
        >
          <span className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
            <span className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${theme.icon}`}
              >
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <span className="min-w-0">
                <span
                  className={`block text-[10px] font-black uppercase tracking-[0.2em] ${theme.eyebrow}`}
                >
                  Cart offers
                </span>
                <span
                  className={`mt-0.5 block text-sm font-bold ${theme.title}`}
                >
                  {expanded
                    ? nextReward
                      ? `Add Rs.${amountToNext} more for ${nextReward.label}`
                      : "Every cart reward is unlocked"
                    : "Tap to explore your rewards"}
                </span>
              </span>
            </span>

            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-white shadow-sm transition-transform duration-300 ${theme.border} ${arrowColor} ${
                expanded ? "rotate-180" : "rotate-0"
              }`}
            >
              <ChevronDown className="h-4 w-4" />
            </span>
          </span>

          {!expanded ? (
            <span
              className={`grid border-t ${theme.border}`}
              style={{
                gridTemplateColumns: `repeat(${rewards.length}, minmax(0, 1fr))`,
              }}
              aria-hidden="true"
            >
              {rewards.map((reward, index) => {
                const Icon = reward.icon;
                const unlocked = subtotal >= reward.threshold;
                const active = nextReward?.threshold === reward.threshold;

                return (
                  <span
                    key={reward.threshold}
                    className={`flex min-w-0 items-center justify-center gap-1.5 px-2 py-3 ${
                      index > 0 ? `border-l ${theme.border}` : ""
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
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
                    <span
                      className={`truncate text-[10px] font-bold sm:text-xs ${theme.title}`}
                    >
                      {reward.label}
                    </span>
                  </span>
                );
              })}
            </span>
          ) : null}
        </button>

        <div
          id={disclosureId}
          className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`border-t px-4 pb-5 pt-4 sm:px-6 sm:pb-6 ${theme.border}`}
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-3 ${
                  isFood ? "bg-[#FFF5F6]" : "bg-[#F2F8F4]"
                }`}
              >
                <p className={`text-xs font-bold ${theme.title}`}>
                  {nextReward
                    ? `Add Rs.${amountToNext} more to unlock ${nextReward.label}`
                    : "All rewards unlocked — enjoy every benefit!"}
                </p>
                <p
                  className={`text-[9px] font-black uppercase tracking-[0.14em] ${theme.muted}`}
                >
                  {unlockedCount} of {rewards.length} unlocked
                </p>
              </div>

              <div className="px-10 sm:px-14">
                <div
                  className="relative mt-5 h-36"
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
                    className={`absolute left-0 right-0 top-2 h-2 -translate-y-1/2 overflow-hidden rounded-full ${theme.track}`}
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
                          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white shadow-sm ${
                            unlocked
                              ? theme.unlocked
                              : active
                                ? "border-[#E6B656] text-[#946200]"
                                : theme.locked
                          }`}
                        >
                          {unlocked ? <Check className="h-2.5 w-2.5" /> : null}
                        </span>

                        <div
                          className={`relative mt-3 w-20 rounded-xl border px-1.5 py-2.5 text-center sm:w-28 sm:px-2 ${
                            unlocked
                              ? isFood
                                ? "border-[#F2B8BD] bg-[#FFF4F5]"
                                : "border-[#BFD8C7] bg-[#F1F8F3]"
                              : active
                                ? "border-[#E6B656] bg-[#FFF9EB]"
                                : `${theme.border} bg-white`
                          }`}
                        >
                          {active ? (
                            <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[#F5C451] px-2 py-0.5 text-[7px] font-black uppercase tracking-[0.12em] text-[#614000]">
                              Next
                            </span>
                          ) : null}
                          <span
                            className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full ${
                              unlocked ? theme.unlocked : theme.icon
                            }`}
                          >
                            {unlocked ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Icon className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <p
                            className={`mt-1.5 text-[9px] font-black sm:text-xs ${theme.title}`}
                          >
                            {reward.label}
                          </p>
                          <p
                            className={`mt-0.5 text-[8px] leading-snug sm:text-[10px] ${theme.muted}`}
                          >
                            {reward.detail}
                          </p>
                          <p
                            className={`mt-0.5 text-[8px] font-bold sm:text-[10px] ${theme.threshold}`}
                          >
                            Rs.{reward.threshold}+
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ── Collapsible cart mode: compact overlay for sliding carts ───────────── */
  return (
    <div className={`relative pt-3.5 ${className}`}>
      {/* ── Collapsed Base View ── */}
      <div className="relative">
        {/* Floating bobbing expand arrow on top of the collapsed card */}
        <div
          className={`animate-offer-bob absolute -top-3.5 left-1/2 z-10 transition-opacity duration-200 ${
            expanded ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Expand cart rewards"
          >
            <ChevronUp className={`h-4 w-4 ${arrowColor}`} />
          </button>
        </div>

        {/* Compact collapsed card */}
        <section
          onClick={() => setExpanded(true)}
          className={`cursor-pointer overflow-hidden rounded-xl border bg-white ${theme.border} transition-shadow hover:shadow-sm`}
          aria-label="Offer rewards progress (collapsed)"
        >
          <div className="px-4 py-2.5">
            {/* Subtotal row */}
            <div className="flex items-center gap-2">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${theme.icon}`}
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

            {/* Compact progress bar with milestone icons only */}
            <div className="mt-2 px-3">
              <div
                className="relative h-7"
                role="progressbar"
                aria-label="Cart rewards progress"
                aria-valuemin={0}
                aria-valuemax={finalThreshold}
                aria-valuenow={Math.min(Math.ceil(subtotal), finalThreshold)}
              >
                {/* Track */}
                <div
                  className={`absolute left-0 right-0 top-3 h-1.5 -translate-y-1/2 overflow-hidden rounded-full ${theme.track}`}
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
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-[0_2px_4px_rgba(27,67,50,0.1)] transition-colors ${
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
      </div>

      {/* ── Expanded Deck (Smoothly slides up & hovers over cart items) ── */}
      <div
        className={`absolute bottom-0 left-0 right-0 z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          expanded
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        {/* Floating bobbing collapse arrow on top of the expanded card */}
        <div className="animate-offer-bob absolute -top-3.5 left-1/2 z-40">
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Collapse cart rewards"
          >
            <ChevronDown className={`h-4 w-4 ${arrowColor}`} />
          </button>
        </div>

        {/* Full expanded card with rounded corners and elevated shadow hovering over items */}
        <section
          className={`max-h-[75vh] overflow-y-auto rounded-2xl border bg-white shadow-[0_-12px_36px_rgba(0,0,0,0.18)] ${theme.border}`}
          aria-label="Offer rewards progress (expanded)"
        >
          {/* Header (clickable to collapse) */}
          <div
            onClick={() => setExpanded(false)}
            className={`cursor-pointer border-b px-4 py-3.5 sm:px-5 ${theme.header}`}
          >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${theme.icon}`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.18em] ${theme.eyebrow}`}
                    >
                      Cart rewards
                    </p>
                    <p
                      className={`text-xs font-bold leading-snug sm:text-sm ${theme.title}`}
                    >
                      {nextReward
                        ? `Add Rs.${amountToNext} more to unlock ${nextReward.label}`
                        : "All rewards unlocked for this order"}
                    </p>
                  </div>
                </div>
              </div>

              <div
                className={`flex shrink-0 items-center justify-between gap-2.5 rounded-full border bg-white px-2.5 py-1.5 sm:justify-start ${theme.subtotal}`}
              >
                <span
                  className={`text-[9px] font-bold uppercase tracking-[0.16em] ${theme.muted}`}
                >
                  Subtotal
                </span>
                <span className={`text-xs font-black ${theme.strong}`}>
                  Rs.{Math.ceil(subtotal)}
                </span>
              </div>
            </div>

            <div className="mt-3">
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

          {/* Detailed milestone progress */}
          <div className="px-8 pb-3 pt-4 sm:px-12 sm:pb-4 sm:pt-5">
            <div
              className="relative h-24 sm:h-22"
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
                className={`absolute left-0 right-0 top-3.5 h-2 -translate-y-1/2 overflow-hidden rounded-full ${theme.track}`}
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
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-[0_2px_6px_rgba(27,67,50,0.1)] transition-colors ${
                        unlocked
                          ? theme.unlocked
                          : active
                            ? "border-[#E6B656] bg-[#FFF8E7] text-[#946200]"
                            : theme.locked
                      }`}
                    >
                      {unlocked ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Icon className="h-3.5 w-3.5" />
                      )}
                    </span>

                    <div className="mt-1.5 w-20 text-center sm:w-28">
                      <div className="flex min-h-7 flex-col items-center justify-start gap-0.5 sm:min-h-0 sm:flex-row sm:justify-center">
                        <p
                          className={`text-[11px] font-bold leading-tight sm:text-xs ${theme.title}`}
                        >
                          {reward.label}
                        </p>
                        {active ? (
                          <span className="rounded-full bg-[#FFE8A3] px-1 py-0.2 text-[7px] font-black uppercase tracking-[0.1em] text-[#7A4D00]">
                            Next
                          </span>
                        ) : null}
                      </div>
                      <p className={`text-[9px] leading-tight ${theme.muted}`}>
                        {reward.detail}
                      </p>
                      <p
                        className={`mt-0.5 text-[9px] font-bold sm:text-[10px] ${theme.threshold}`}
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
      </div>
    </div>
  );
}
