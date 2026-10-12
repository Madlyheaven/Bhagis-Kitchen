"use client";

import { useState } from "react";
import {
  Anchor,
  Check,
  Coins,
  Copy,
  Flag,
  Map,
  Share2,
} from "lucide-react";
import type { RewardWallet } from "@/features/food-checkout/types";
import {
  FOOD_LOYALTY_COUPON_VALUE,
  FOOD_LOYALTY_MILESTONE_SIZE,
} from "@/lib/food/rewards";

type PirateRewardTrailProps = {
  wallet: RewardWallet;
  showCoupons?: boolean;
};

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
    <section className="relative overflow-hidden rounded-[26px] border border-[#B9832F]/45 bg-[#FFF4CE] p-4 shadow-[0_16px_42px_rgba(87,53,14,0.12)] sm:p-6">
      <div className="pointer-events-none absolute inset-0 opacity-45 [background-image:radial-gradient(circle_at_12%_18%,rgba(139,91,30,0.18),transparent_24%),radial-gradient(circle_at_88%_82%,rgba(173,44,44,0.13),transparent_26%)]" />
      <div className="pointer-events-none absolute -right-5 -top-6 rotate-12 text-[#8A5A1F]/10">
        <Map className="h-32 w-32" strokeWidth={1.2} />
      </div>

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#6E4518] bg-[#2C2118] text-[#FFD36A] shadow-md">
              <Anchor className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-[0.22em] text-[#9C2F28]">
                Captain&apos;s reward map
              </p>
              <h2 className="mt-1 font-serif text-xl font-black text-[#3E2815] sm:text-2xl">
                Sail toward the Rs.{FOOD_LOYALTY_COUPON_VALUE} treasure
              </h2>
              <p className="mt-1 text-xs font-semibold leading-5 text-[#75522C]">
                This trail belongs to your mobile number. Only delivered
                qualifying orders count; cancelled or pending orders do not.
              </p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full border border-[#B9832F]/45 bg-white/55 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#744817] sm:inline-flex">
            {wallet.ordersUntilNextLoyaltyReward} to treasure
          </span>
        </div>

        <div className="mt-5 rounded-2xl border border-[#B9832F]/35 bg-white/45 px-3 py-4 sm:px-5">
          <div className="relative grid grid-cols-7 items-center gap-1 before:absolute before:left-[7%] before:right-[7%] before:top-1/2 before:border-t-2 before:border-dashed before:border-[#A66D28]/45">
            {Array.from(
              { length: FOOD_LOYALTY_MILESTONE_SIZE },
              (_, index) => {
                const reached = index < wallet.progressInCurrentMilestone;
                const isTreasure =
                  index === FOOD_LOYALTY_MILESTONE_SIZE - 1;
                return (
                  <span
                    key={index}
                    className={`relative z-10 mx-auto flex h-8 w-8 items-center justify-center rounded-full border-2 text-[10px] font-black shadow-sm sm:h-10 sm:w-10 ${
                      reached
                        ? "border-[#6D4317] bg-[#D69A35] text-[#2C2118]"
                        : isTreasure
                          ? "border-[#9C2F28] bg-[#FFF8E4] text-[#9C2F28]"
                          : "border-[#C69A59] bg-[#FFF8E4] text-[#8A612E]"
                    }`}
                    aria-label={`Treasure checkpoint ${index + 1}${reached ? " reached" : ""}`}
                  >
                    {isTreasure ? (
                      <Flag className="h-4 w-4" />
                    ) : reached ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                );
              },
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-wider text-[#765126]">
            <span>
              {wallet.progressInCurrentMilestone} of {FOOD_LOYALTY_MILESTONE_SIZE}
              {completedMilestones > 0
                ? ` on map ${completedMilestones + 1}`
                : " checkpoints"}
            </span>
            <span className="inline-flex items-center gap-1 text-[#9C2F28]">
              <Coins className="h-3.5 w-3.5" />
              X = Rs.{FOOD_LOYALTY_COUPON_VALUE}
            </span>
          </div>
        </div>

        {showCoupons && activeCoupons.length > 0 ? (
          <div className="mt-4 border-t border-dashed border-[#A66D28]/40 pt-4">
            <div className="flex items-center gap-2 text-[#5A3A19]">
              <Share2 className="h-4 w-4" />
              <p className="text-[10px] font-black uppercase tracking-[0.16em]">
                Unused treasure codes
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
                        {coupon.benefit} · Min Rs.{coupon.minSubtotal} ·{" "}
                        {isShareable ? "Shareable" : "Captain only"}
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
              Shareable codes work once for whoever redeems them first. Loyalty
              treasure remains tied to this mobile number.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
