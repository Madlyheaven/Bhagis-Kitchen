import Link from "next/link";
import type { RewardWallet } from "@/features/food-checkout/types";

type RewardWalletPanelProps = {
  wallet: RewardWallet | null;
  onSelectCoupon: (code: string) => void;
};

export function RewardWalletPanel({
  wallet,
  onSelectCoupon,
}: RewardWalletPanelProps) {
  if (!wallet) return null;

  return (
    <div className="mt-4 rounded-2xl border border-[#F0D7A4] bg-gradient-to-br from-[#FFF9E8] to-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#9A6700]">
            My reward trail
          </p>
          <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
            {wallet.progressInCurrentMilestone} of 7 delivered orders toward Rs.500
          </p>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#9A6700] shadow-sm">
          {wallet.ordersUntilNextLoyaltyReward} to go
        </span>
      </div>
      <div className="relative mt-4 flex items-center justify-between before:absolute before:left-3 before:right-3 before:top-3 before:h-0.5 before:bg-[#F0D7A4]">
        {Array.from({ length: 7 }, (_, index) => {
          const reached = index < wallet.progressInCurrentMilestone;
          return (
            <span
              key={index}
              className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border text-[9px] font-black ${reached ? "border-[#E23744] bg-[#E23744] text-white" : "border-[#E8D39E] bg-white text-[#9A6700]"}`}
              aria-label={`Reward checkpoint ${index + 1}${reached ? " completed" : ""}`}
            >
              {index + 1}
            </span>
          );
        })}
      </div>
      {wallet.coupons.length ? (
        <div className="mt-4 space-y-2 border-t border-[#F0E2BF] pt-3">
          {wallet.coupons.map((coupon) => (
            <button
              key={coupon.code}
              type="button"
              disabled={coupon.status !== "ACTIVE"}
              onClick={() => onSelectCoupon(coupon.code)}
              className="flex w-full items-center justify-between rounded-xl bg-white px-3 py-2 text-left shadow-sm disabled:cursor-not-allowed disabled:opacity-65"
            >
              <span>
                <span className="block font-mono text-xs font-black tracking-wider text-[#1C1C1C]">
                  {coupon.code}
                </span>
                <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-wider text-[#9A6700]">
                  {coupon.benefit} · Min Rs.{coupon.minSubtotal}
                </span>
              </span>
              <span
                className={`rounded-full px-2 py-1 text-[9px] font-black ${coupon.status === "ACTIVE" ? "bg-[#E8F6EC] text-[#18864B]" : "bg-[#FFF1D6] text-[#9A6700]"}`}
              >
                {coupon.status === "ACTIVE"
                  ? "Select"
                  : coupon.status === "PENDING"
                    ? "After delivery"
                    : coupon.status.toLowerCase()}
              </span>
            </button>
          ))}
        </div>
      ) : null}
      <Link
        href="/food/rewards"
        className="mt-3 inline-flex text-[10px] font-black uppercase tracking-[0.14em] text-[#9A6700] underline decoration-[#D6B267] underline-offset-4"
      >
        See how every reward works
      </Link>
    </div>
  );
}
