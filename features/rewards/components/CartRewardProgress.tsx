import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import type { RewardMilestone } from "@/features/rewards/progress";

export type RewardProgressTheme = {
  border: string;
  shadow: string;
  header: string;
  icon: string;
  eyebrow: string;
  title: string;
  subtotal: string;
  muted: string;
  strong: string;
  track: string;
  fill: string;
  unlocked: string;
  locked: string;
  threshold: string;
};

type CartRewardProgressProps = {
  className: string;
  expanded: boolean;
  rewards: readonly RewardMilestone[];
  subtotal: number;
  nextReward: RewardMilestone | null;
  amountToNext: number;
  fill: number;
  finalThreshold: number;
  unlockedCount: number;
  theme: RewardProgressTheme;
  arrowColor: string;
  onExpand: () => void;
  onCollapse: () => void;
};

export function CartRewardProgress({
  className,
  expanded,
  rewards,
  subtotal,
  nextReward,
  amountToNext,
  fill,
  finalThreshold,
  unlockedCount,
  theme,
  arrowColor,
  onExpand,
  onCollapse,
}: CartRewardProgressProps) {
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
            onClick={() => onExpand()}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Expand cart rewards"
          >
            <ChevronUp className={`h-4 w-4 ${arrowColor}`} />
          </button>
        </div>

        {/* Compact collapsed card */}
        <section
          onClick={() => onExpand()}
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
                        <Icon
                          className={`h-3 w-3 ${
                            unlocked
                              ? "drop-shadow-[0_0_4px_rgba(255,255,255,0.95)]"
                              : ""
                          }`}
                        />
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
            onClick={() => onCollapse()}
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
            onClick={() => onCollapse()}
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
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          unlocked
                            ? "drop-shadow-[0_0_4px_rgba(255,255,255,0.95)]"
                            : ""
                        }`}
                      />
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
