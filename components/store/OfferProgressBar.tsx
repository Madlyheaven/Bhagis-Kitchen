"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useFoodCart } from "@/lib/food/cart";
import {
  calculateRewardProgress,
  FOOD_REWARD_MILESTONES,
  getNextRewardMilestone,
  SHELF_REWARD_MILESTONES,
} from "@/features/rewards/progress";
import { CartRewardProgress } from "@/features/rewards/components/CartRewardProgress";

interface OfferProgressBarProps {
  className?: string;
  subtotalOverride?: number;
  store?: "shelf" | "food";
  /** When true, reward details can be opened and closed. */
  collapsible?: boolean;
  /** Cart drawers retain the compact overlay; pages use an inline disclosure. */
  placement?: "page" | "cart";
}

export function OfferProgressBar({
  className = "",
  subtotalOverride,
  store = "shelf",
  collapsible = false,
  placement = "page",
}: OfferProgressBarProps) {
  const [expanded, setExpanded] = useState(false);
  const disclosureId = useId();
  const shelfCart = useCart();
  const foodCart = useFoodCart();
  const isFood = store === "food";
  const rewards = isFood
    ? FOOD_REWARD_MILESTONES
    : SHELF_REWARD_MILESTONES;
  const subtotal = subtotalOverride ?? (isFood ? foodCart.totalPrice : shelfCart.subtotal);
  const isHydrated = isFood || shelfCart.isHydrated;
  const finalThreshold = rewards[rewards.length - 1].threshold;

  const fill = useMemo(
    () => calculateRewardProgress(subtotal, rewards),
    [rewards, subtotal],
  );
  const nextReward = useMemo(
    () => getNextRewardMilestone(subtotal, rewards),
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
        icon: "bg-[#FFF1F2] text-[#C62835]",
        eyebrow: "text-[#C62835]",
        title: "text-[#1C1C1C]",
        subtotal: "border-[#E9E9EB]",
        muted: "text-[#696969]",
        strong: "text-[#1C1C1C]",
        track: "bg-[#F5F5F6]",
        fill: "bg-[#D32F2F]",
        unlocked:
          "border-[#FF7A84] bg-[#D32F2F] text-white shadow-[0_0_0_3px_rgba(226,55,68,0.14),0_0_14px_rgba(226,55,68,0.72),inset_0_1px_1px_rgba(255,255,255,0.48)]",
        locked: "border-[#E9E9EB] bg-white text-[#9A9A9A]",
        threshold: "text-[#C62835]",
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
        unlocked:
          "border-[#62B98B] bg-[#1B4332] text-white shadow-[0_0_0_3px_rgba(64,145,108,0.16),0_0_14px_rgba(64,145,108,0.72),inset_0_1px_1px_rgba(255,255,255,0.48)]",
        locked: "border-[#DDE7E0] bg-white text-[#8AA08E]",
        threshold: "text-[#40916C]",
      };

  const arrowColor = isFood ? "text-[#C62835]" : "text-[#1B4332]";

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
                    <Icon
                      className={`h-4 w-4 ${
                        unlocked
                          ? "drop-shadow-[0_0_4px_rgba(255,255,255,0.95)]"
                          : ""
                      }`}
                    />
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
                      <Icon
                        className={`h-3 w-3 ${
                          unlocked
                            ? "drop-shadow-[0_0_4px_rgba(255,255,255,0.95)]"
                            : ""
                        }`}
                      />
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
                  className="relative mt-5 h-24 sm:h-28"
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
                    className={`absolute left-0 right-0 top-3 h-2 -translate-y-1/2 overflow-hidden rounded-full ${theme.track}`}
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
                          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-sm ${
                            unlocked
                              ? theme.unlocked
                              : active
                                ? "border-[#E6B656] bg-[#FFF8E7] text-[#946200]"
                                : theme.locked
                          }`}
                        >
                          <Icon
                            className={`h-3 w-3 ${
                              unlocked
                                ? "drop-shadow-[0_0_4px_rgba(255,255,255,0.95)]"
                                : ""
                            }`}
                          />
                        </span>

                        <div className="relative mt-2 w-[4.75rem] text-center sm:w-28">
                          <div className="mb-1 flex h-4 items-center justify-center">
                            {active ? (
                              <span className="inline-flex rounded-full bg-[#FFE8A3] px-2 py-0.5 text-[7px] font-black uppercase tracking-[0.12em] text-[#614000]">
                                Next
                              </span>
                            ) : null}
                          </div>
                          <p
                            className={`text-[9px] font-black leading-tight sm:text-xs ${theme.title}`}
                          >
                            {reward.label}
                          </p>
                          <p
                            className={`mt-0.5 text-[8px] leading-tight sm:text-[10px] ${theme.muted}`}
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

  return (
    <CartRewardProgress
      className={className}
      expanded={expanded}
      rewards={rewards}
      subtotal={subtotal}
      nextReward={nextReward}
      amountToNext={amountToNext}
      fill={fill}
      finalThreshold={finalThreshold}
      unlockedCount={unlockedCount}
      theme={theme}
      arrowColor={arrowColor}
      onExpand={() => setExpanded(true)}
      onCollapse={() => setExpanded(false)}
    />
  );
}
