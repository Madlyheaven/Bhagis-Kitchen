"use client";

import { useState } from "react";
import {
  Anchor,
  Check,
  Compass,
  Copy,
  Gift,
  Map,
  Share2,
  Ship,
  Waves,
} from "lucide-react";
import type { RewardWallet } from "@/features/food-checkout/types";
import {
  FOOD_LOYALTY_COUPON_VALUE,
  FOOD_LOYALTY_MILESTONE_SIZE,
  FOOD_LOYALTY_ORDER_THRESHOLD,
} from "@/lib/food/rewards";

type PirateRewardTrailProps = {
  wallet: RewardWallet;
  showCoupons?: boolean;
};

const mapStops = [
  { left: "10%", top: "78%" },
  { left: "26%", top: "64%" },
  { left: "17%", top: "39%" },
  { left: "38%", top: "23%" },
  { left: "56%", top: "47%" },
  { left: "75%", top: "27%" },
  { left: "88%", top: "58%" },
] as const;

export function PirateRewardTrail({
  wallet,
  showCoupons = true,
}: PirateRewardTrailProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const activeCoupons = wallet.coupons.filter(
    (coupon) => coupon.status === "ACTIVE",
  );
  const completedMilestones = Math.floor(
    wallet.qualifyingOrdersThisMonth / FOOD_LOYALTY_MILESTONE_SIZE,
  );
  const currentStop = Math.min(
    wallet.progressInCurrentMilestone,
    FOOD_LOYALTY_MILESTONE_SIZE - 1,
  );

  const copyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(
        () => setCopiedCode((current) => (current === code ? null : current)),
        1800,
      );
    } catch {
      setCopiedCode(null);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-[#B9832F]/50 bg-[#FFF4CE] p-4 shadow-[0_16px_42px_rgba(87,53,14,0.12)] sm:p-6">
      <div className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_12%_18%,rgba(139,91,30,0.2),transparent_24%),radial-gradient(circle_at_88%_82%,rgba(173,44,44,0.14),transparent_26%)]" />
      <div className="pointer-events-none absolute -right-5 -top-6 rotate-12 text-[#8A5A1F]/10">
        <Map className="h-32 w-32" strokeWidth={1.2} />
      </div>

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#6E4518] bg-[#2C2118] text-[#FFD36A] shadow-md">
              <Anchor className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-[0.22em] text-[#9C2F28]">
                Bhagi&apos;s bounty voyage
              </p>
              <h2 className="mt-1 font-serif text-xl font-black text-[#3E2815] sm:text-2xl">
                Follow the map to Rs.{FOOD_LOYALTY_COUPON_VALUE}
              </h2>
              <p className="mt-1 text-xs font-semibold leading-5 text-[#75522C]">
                Every delivered Rs.{FOOD_LOYALTY_ORDER_THRESHOLD}+ food order
                moves your ship one island closer. Seven stops, one lovely
                treasure chest.
              </p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full border border-[#B9832F]/45 bg-white/55 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#744817] sm:inline-flex">
            {wallet.ordersUntilNextLoyaltyReward} stops to treasure
          </span>
        </div>

        <div className="relative mt-5 h-[285px] overflow-hidden rounded-[22px] border-2 border-[#8A5A1F]/35 bg-[#EED79C] shadow-inner sm:h-[340px]">
          <div className="pointer-events-none absolute inset-0 opacity-45 [background-image:radial-gradient(circle_at_20%_24%,rgba(255,249,220,0.9),transparent_22%),radial-gradient(circle_at_76%_68%,rgba(102,127,75,0.3),transparent_18%),linear-gradient(115deg,transparent_0_48%,rgba(126,82,31,0.08)_49%_51%,transparent_52%)]" />
          <div className="pointer-events-none absolute -left-12 -top-10 h-36 w-44 rotate-[-12deg] rounded-[48%_52%_60%_40%] border-2 border-[#718352]/35 bg-[#A9B875]/35" />
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-44 w-56 rotate-12 rounded-[55%_45%_35%_65%] border-2 border-[#718352]/35 bg-[#A9B875]/30" />

          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d="M10 78 C17 77 23 69 26 64 C29 55 19 47 17 39 C17 29 29 22 38 23 C47 25 49 44 56 47 C65 51 67 30 75 27 C84 24 87 44 88 58"
              fill="none"
              stroke="rgba(255,248,218,0.75)"
              strokeWidth="4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M10 78 C17 77 23 69 26 64 C29 55 19 47 17 39 C17 29 29 22 38 23 C47 25 49 44 56 47 C65 51 67 30 75 27 C84 24 87 44 88 58"
              fill="none"
              stroke="#76502A"
              strokeDasharray="3 4"
              strokeLinecap="round"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <span className="pointer-events-none absolute right-4 top-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#76502A]/30 bg-[#FFF5D0]/55 text-[#76502A]/70 shadow-sm backdrop-blur-[1px]">
            <Compass className="h-9 w-9" strokeWidth={1.2} />
          </span>
          <span className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1 rounded-full bg-[#FFF5D0]/65 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-[#76502A]">
            <Waves className="h-3.5 w-3.5" /> Same month voyage
          </span>

          {mapStops
            .slice(0, FOOD_LOYALTY_MILESTONE_SIZE)
            .map((stop, index) => {
              const reached = index < wallet.progressInCurrentMilestone;
              const isTreasure =
                index === FOOD_LOYALTY_MILESTONE_SIZE - 1;
              const isCurrent = index === currentStop && !isTreasure;

              return (
                <span
                  key={index}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: stop.left, top: stop.top }}
                >
                  {isCurrent ? (
                    <span className="absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#2C2118] px-2 py-1 text-[8px] font-black uppercase tracking-wider text-[#FFD36A] shadow-md">
                      <Ship className="h-3 w-3" aria-hidden="true" /> You
                    </span>
                  ) : null}
                  <span
                    aria-label={`Treasure-map stop ${index + 1}${reached ? " reached" : ""}${isTreasure ? `, Rs.${FOOD_LOYALTY_COUPON_VALUE} reward` : ""}`}
                    className={`flex items-center justify-center rounded-full border-2 font-black shadow-[0_4px_10px_rgba(77,48,17,0.22)] ${
                      isTreasure
                        ? "h-12 w-12 border-[#8F241C] bg-[#FFF8E4] text-[#9C2F28] sm:h-14 sm:w-14"
                        : reached
                          ? "h-9 w-9 border-[#543613] bg-[#D69A35] text-[#2C2118] sm:h-10 sm:w-10"
                          : "h-9 w-9 border-[#8A612E] bg-[#FFF8E4] text-[10px] text-[#6E4518] sm:h-10 sm:w-10"
                    }`}
                  >
                    {isTreasure ? (
                      <Gift className="h-5 w-5 sm:h-6 sm:w-6" />
                    ) : reached ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  {index === 0 ? (
                    <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-[8px] font-black uppercase tracking-wider text-[#6E4518]">
                      Set sail
                    </span>
                  ) : null}
                  {isTreasure ? (
                    <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#9C2F28] px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-white">
                      Rs.{FOOD_LOYALTY_COUPON_VALUE}
                    </span>
                  ) : null}
                </span>
              );
            })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-wider text-[#765126]">
          <span>
            {wallet.progressInCurrentMilestone} of {FOOD_LOYALTY_MILESTONE_SIZE}{" "}
            islands visited
            {completedMilestones > 0
              ? ` on voyage ${completedMilestones + 1}`
              : ""}
          </span>
          <span className="text-right text-[#9C2F28]">
            Treasure: Rs.{FOOD_LOYALTY_COUPON_VALUE}
          </span>
        </div>

        {showCoupons && activeCoupons.length > 0 ? (
          <div className="mt-4 border-t border-dashed border-[#A66D28]/40 pt-4">
            <div className="flex items-center gap-2 text-[#5A3A19]">
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <p className="text-[10px] font-black uppercase tracking-[0.16em]">
                Treasure chest: ready-to-use codes
              </p>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {activeCoupons.slice(0, 4).map((coupon) => {
                const isShareable = coupon.rewardType === "NEXT_ORDER";
                return (
                  <button
                    key={coupon.code}
                    type="button"
                    onClick={() => copyCoupon(coupon.code)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#B9832F]/35 bg-[#FFFDF6]/85 px-3 py-3 text-left transition hover:border-[#9C2F28] hover:shadow-sm"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-xs font-black tracking-wider text-[#3E2815]">
                        {coupon.code}
                      </span>
                      <span className="mt-1 block text-[9px] font-bold uppercase tracking-wide text-[#8A612E]">
                        {coupon.benefit} / Min Rs.{coupon.minSubtotal} /{" "}
                        {isShareable ? "Shareable" : "For your number"}
                      </span>
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5E4B8] text-[#744817]">
                      {copiedCode === coupon.code ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-4 text-[#7A5832]">
              Tap a code to copy it. Next-order coupons can be shared; the first
              successful checkout uses the code. Loyalty treasure stays with
              the mobile number that earned it.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
