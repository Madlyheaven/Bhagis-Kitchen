import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Gift,
  LockKeyhole,
  ShieldCheck,
  Ticket,
  Truck,
} from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { PirateRewardTrail } from "@/features/rewards/components/PirateRewardTrail";
import type { FoodRewardWallet } from "@/lib/food/reward-coupons";
import {
  FOOD_FREE_CHOCOLATE_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_LOYALTY_COUPON_VALUE,
  FOOD_LOYALTY_MILESTONE_SIZE,
  FOOD_LOYALTY_ORDER_THRESHOLD,
  FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL,
  FOOD_REWARD_DISCOUNT_PERCENT,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
  FOOD_REWARD_VALIDITY_DAYS,
} from "@/lib/food/rewards";

export const metadata: Metadata = {
  title: "Food Rewards & Coupons | Bhagi's Kitchen",
  description:
    "Clear earning, activation, and redemption rules for Bhagi's Kitchen food rewards.",
};

const guideWallet: FoodRewardWallet = {
  qualifyingOrdersThisMonth: 0,
  progressInCurrentMilestone: 0,
  ordersUntilNextLoyaltyReward: FOOD_LOYALTY_MILESTONE_SIZE,
  coupons: [],
};

const rewards = [
  {
    icon: Gift,
    threshold: `Rs.${FOOD_FREE_CHOCOLATE_THRESHOLD}+`,
    title: "3 Brown Chocolates",
    type: "Same-order reward",
    description:
      "Added automatically to the qualifying food order. No code and no separate redemption step.",
  },
  {
    icon: Ticket,
    threshold: `Rs.${FOOD_REWARD_EARNING_THRESHOLD}+`,
    title: `Up to Rs.${FOOD_REWARD_MAX_DISCOUNT} off next order`,
    type: "Delivery-locked coupon",
    description: `${FOOD_REWARD_DISCOUNT_PERCENT}% off, capped at Rs.${FOOD_REWARD_MAX_DISCOUNT}. The code is created after payment and unlocks only after delivery.`,
  },
  {
    icon: Truck,
    threshold: `Rs.${FOOD_FREE_DELIVERY_THRESHOLD}+`,
    title: "Free local delivery",
    type: "Same-order reward",
    description: `Applied automatically for eligible delivery addresses within ${FOOD_FREE_DELIVERY_RADIUS_KM} km of our kitchen.`,
  },
] as const;

const unlockSteps = [
  {
    icon: CheckCircle2,
    title: `Place and pay for Rs.${FOOD_REWARD_EARNING_THRESHOLD}+`,
    detail: "The threshold uses the food subtotal, excluding the delivery fee.",
  },
  {
    icon: LockKeyhole,
    title: "Code created as Pending",
    detail: "You can see the code, but it cannot be applied to another checkout yet.",
  },
  {
    icon: ShieldCheck,
    title: "Order delivered and marked Done",
    detail: "Our admin completion step activates the code and starts its validity period.",
  },
  {
    icon: Ticket,
    title: `Redeem once on Rs.${FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL}+`,
    detail: `${FOOD_REWARD_DISCOUNT_PERCENT}% off up to Rs.${FOOD_REWARD_MAX_DISCOUNT}, valid for ${FOOD_REWARD_VALIDITY_DAYS} days after activation.`,
  },
] as const;

export default function FoodRewardsPage() {
  return (
    <main className="min-h-screen bg-[#F8F8F8] pb-16">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#3D120D] via-[#8F241C] to-[#D66B1D] text-white">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_18%_20%,white,transparent_22%),radial-gradient(circle_at_82%_75%,#FFD36A,transparent_28%)]" />
        <div className="site-container relative py-10 sm:py-14">
          <BackButton className="mb-7 inline-flex text-xs font-black uppercase tracking-[0.14em] text-white/80 transition hover:text-white" />
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#FFD98A]">
            Pulavs &amp; Curries reward guide
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold leading-tight sm:text-5xl">
            Every reward, without the confusing fine print.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
            See exactly what unlocks at each food subtotal, when a coupon becomes
            usable, and what counts toward the Rs.{FOOD_LOYALTY_COUPON_VALUE} treasure.
          </p>
          <div className="mt-7 flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-[0.12em]">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
              No hidden activation
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
              One code per redemption
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
              Server verified
            </span>
          </div>
        </div>
      </section>

      <div className="site-container space-y-10 py-10 sm:py-14">
        <section aria-labelledby="threshold-heading">
          <div className="max-w-2xl">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#C62835]">
              Current-order thresholds
            </p>
            <h2 id="threshold-heading" className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]">
              What your cart unlocks
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#696969]">
              “Food subtotal” means the menu-item total before delivery charges
              and before any coupon discount.
            </p>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {rewards.map((reward) => {
              const Icon = reward.icon;
              return (
                <article
                  key={reward.title}
                  className="rounded-3xl border border-[#E9E9EB] bg-white p-5 shadow-[0_14px_40px_rgba(28,28,28,0.05)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1F2] text-[#C62835]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-[#1C1C1C] px-3 py-1.5 text-xs font-black text-white">
                      {reward.threshold}
                    </span>
                  </div>
                  <p className="mt-5 text-[9px] font-black uppercase tracking-[0.16em] text-[#C62835]">
                    {reward.type}
                  </p>
                  <h3 className="mt-1 text-lg font-black text-[#1C1C1C]">
                    {reward.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#696969]">
                    {reward.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="next-order-heading"
          className="rounded-[30px] border border-[#E6CFB2] bg-[#FFFDF8] p-5 sm:p-8"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#9A6700]">
                The Rs.{FOOD_REWARD_MAX_DISCOUNT} next-order coupon
              </p>
              <h2 id="next-order-heading" className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]">
                Paid first. Delivered next. Unlocked after that.
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF0CC] px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-[#805500]">
              <Clock3 className="h-4 w-4" /> {FOOD_REWARD_VALIDITY_DAYS} days after activation
            </span>
          </div>

          <ol className="mt-7 grid gap-3 lg:grid-cols-4">
            {unlockSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="relative rounded-2xl border border-[#EADBC3] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF3DF] text-[#9A6700]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-black text-[#C8A36C]">0{index + 1}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-black text-[#1C1C1C]">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-5 text-[#696969]">{step.detail}</p>
                </li>
              );
            })}
          </ol>

          <div className="mt-5 rounded-2xl border border-[#F0C8CB] bg-[#FFF5F6] p-4 text-sm leading-6 text-[#6F2A30]">
            <strong className="text-[#A91F2C]">Why the delivery lock matters:</strong>{" "}
            if you earn a code on a Rs.{FOOD_REWARD_EARNING_THRESHOLD} order,
            you cannot immediately use it on a second checkout. The source order
            must first be delivered and marked done by our team. If that source
            order is cancelled, its pending reward is revoked.
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Condition title="One successful use">
              The code is consumed only by a successfully paid order. It cannot be used twice.
            </Condition>
            <Condition title="Shareable after activation">
              The Rs.{FOOD_REWARD_MAX_DISCOUNT} code may be shared; the first successful redemption wins.
            </Condition>
            <Condition title="One coupon per order">
              Reward codes do not stack with another coupon on the same checkout.
            </Condition>
          </div>
        </section>

        <section aria-labelledby="treasure-heading" className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <PirateRewardTrail wallet={guideWallet} showCoupons={false} />

          <div className="rounded-[26px] border border-[#E9E9EB] bg-white p-5 shadow-[0_14px_40px_rgba(28,28,28,0.05)] sm:p-6">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#C62835]">
              Rs.{FOOD_LOYALTY_COUPON_VALUE} loyalty treasure
            </p>
            <h2 id="treasure-heading" className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]">
              Seven delivered orders. One clear reward.
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-[#555]">
              <Rule>
                Complete {FOOD_LOYALTY_MILESTONE_SIZE} delivered food orders in the same calendar month.
              </Rule>
              <Rule>
                Each order needs a food subtotal of at least Rs.{FOOD_LOYALTY_ORDER_THRESHOLD}.
              </Rule>
              <Rule>
                Paid-but-pending and cancelled orders do not add a checkpoint.
              </Rule>
              <Rule>
                Use the same mobile number so every delivered order reaches the same map.
              </Rule>
              <Rule>
                The Rs.{FOOD_LOYALTY_COUPON_VALUE} code is tied to that mobile number and needs a food subtotal of Rs.{FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL}+.
              </Rule>
              <Rule>
                It is valid for one successful redemption within {FOOD_REWARD_VALIDITY_DAYS} days.
              </Rule>
            </ul>
          </div>
        </section>

        <section className="rounded-[28px] bg-[#1C1C1C] px-5 py-7 text-white sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FFB3B9]">
              Ready to start?
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold">Build your cart with the rules already clear.</h2>
          </div>
          <Link
            href="/food/all"
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#E23744] px-6 text-sm font-black transition hover:bg-[#C62835] sm:mt-0"
          >
            Browse the food menu <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </main>
  );
}

function Rule({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#25A65A]" />
      <span>{children}</span>
    </li>
  );
}

function Condition({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#EADBC3] bg-white p-4">
      <h3 className="text-xs font-black text-[#1C1C1C]">{title}</h3>
      <p className="mt-1.5 text-xs leading-5 text-[#696969]">{children}</p>
    </div>
  );
}
