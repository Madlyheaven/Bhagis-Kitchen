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
    "Explore current food offers and see how every Bhagi's Kitchen reward works.",
  alternates: { canonical: "/food/rewards" },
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
    title: "3 Brown Chocolates, on us",
    type: "A treat for this order",
    description:
      "Cross the threshold and we will add them automatically. No coupon code, no extra tap, just a sweet little hello.",
  },
  {
    icon: Ticket,
    threshold: `Rs.${FOOD_REWARD_EARNING_THRESHOLD}+`,
    title: `Save up to Rs.${FOOD_REWARD_MAX_DISCOUNT} next time`,
    type: "A perk for your next order",
    description: `Enjoy ${FOOD_REWARD_DISCOUNT_PERCENT}% off, up to Rs.${FOOD_REWARD_MAX_DISCOUNT}. Your coupon is saved after payment and becomes ready once this order is delivered.`,
  },
  {
    icon: Truck,
    threshold: `Rs.${FOOD_FREE_DELIVERY_THRESHOLD}+`,
    title: "Local delivery is on us",
    type: "A perk for this order",
    description: `If your address is within ${FOOD_FREE_DELIVERY_RADIUS_KM} km of our kitchen, the delivery charge disappears automatically. Tiny bill, happy cart.`,
  },
] as const;

const unlockSteps = [
  {
    icon: CheckCircle2,
    title: `Order food worth Rs.${FOOD_REWARD_EARNING_THRESHOLD}+`,
    detail:
      "We use the menu-item subtotal, before delivery charges and coupon discounts.",
  },
  {
    icon: LockKeyhole,
    title: "Your coupon is safely saved",
    detail:
      "It appears as Pending after payment and waits with you while we prepare and deliver the order.",
  },
  {
    icon: ShieldCheck,
    title: "Delivery makes it ready",
    detail:
      "Once our team marks the order as delivered, the coupon activates and its validity period begins.",
  },
  {
    icon: Ticket,
    title: `Enjoy it on Rs.${FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL}+`,
    detail: `Use it once within ${FOOD_REWARD_VALIDITY_DAYS} days for ${FOOD_REWARD_DISCOUNT_PERCENT}% off, up to Rs.${FOOD_REWARD_MAX_DISCOUNT}.`,
  },
] as const;

export default function FoodRewardsPage() {
  return (
    <main className="min-h-screen bg-[#F8F8F8] pb-12">
      <div className="border-b border-[#EEE3E4] bg-white">
        <div className="site-container py-3 sm:py-4">
          <BackButton className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E23744] transition hover:text-[#C62835]" />

          <header className="relative mt-3 overflow-hidden rounded-2xl border border-[#F0D8DA] bg-[radial-gradient(circle_at_top,#FFF3E2_0,transparent_38%),linear-gradient(145deg,#FFFFFF,#FFF7F7)] px-4 py-5 text-center shadow-[0_10px_30px_rgba(102,30,38,0.06)] sm:py-6">
            <div className="pointer-events-none absolute -left-8 -top-12 h-28 w-28 rounded-full bg-[#E23744]/5" />
            <div className="pointer-events-none absolute -bottom-14 -right-7 h-32 w-32 rounded-full bg-[#FFB300]/10" />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F2D3D5] bg-white text-[#E23744] shadow-sm">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-2 text-[9px] font-black uppercase tracking-[0.24em] text-[#E23744]">
                Rewards made simple
              </p>
              <h1 className="mt-1 font-serif text-2xl font-bold leading-tight text-[#261A1B] sm:text-3xl">
                Offers &amp; Rewards
              </h1>
              <p className="mt-1 text-xs font-semibold text-[#8F4A51]">
                Good food, happy little extras. Here is how each one works.
              </p>
            </div>
          </header>
        </div>
      </div>

      <div className="site-container space-y-8 py-6 sm:space-y-10 sm:py-10">
        <section aria-labelledby="threshold-heading">
          <div className="max-w-2xl">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#C62835]">
              Today&apos;s tasty extras
            </p>
            <h2
              id="threshold-heading"
              className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]"
            >
              Your cart has perks
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#696969]">
              We use your food subtotal: the menu-item total before delivery
              charges and coupon discounts. Nice and simple.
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
                      <Icon className="h-5 w-5" aria-hidden="true" />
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
                Your next-order treat
              </p>
              <h2
                id="next-order-heading"
                className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]"
              >
                One happy delivery, then your coupon is ready.
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF0CC] px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-[#805500]">
              <Clock3 className="h-4 w-4" aria-hidden="true" /> Valid for{" "}
              {FOOD_REWARD_VALIDITY_DAYS} days
            </span>
          </div>

          <ol className="mt-7 grid gap-3 lg:grid-cols-4">
            {unlockSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="relative rounded-2xl border border-[#EADBC3] bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF3DF] text-[#9A6700]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-black text-[#C8A36C]">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-black text-[#1C1C1C]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-[#696969]">
                    {step.detail}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="mt-5 rounded-2xl border border-[#F0C8CB] bg-[#FFF5F6] p-4 text-sm leading-6 text-[#6F2A30]">
            <strong className="text-[#A91F2C]">
              A small pause that keeps rewards fair:
            </strong>{" "}
            the coupon becomes usable after the order that earned it is
            delivered. This prevents one cart from earning and spending the
            same reward in a quick loop. If the original order is cancelled,
            its pending coupon simply says goodbye too.
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Condition title="One order, one happy use">
              The code is used only after a successful payment, so a failed
              payment will not waste it.
            </Condition>
            <Condition title="You may pass it on">
              Once active, the Rs.{FOOD_REWARD_MAX_DISCOUNT} code can be shared.
              Whoever completes payment first gets the treat.
            </Condition>
            <Condition title="One coupon at a time">
              Choose your favourite coupon for checkout; reward codes cannot be
              combined on one order.
            </Condition>
          </div>
        </section>

        <section
          aria-labelledby="treasure-heading"
          className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start"
        >
          <PirateRewardTrail wallet={guideWallet} showCoupons={false} />

          <div className="rounded-[26px] border border-[#E9E9EB] bg-white p-5 shadow-[0_14px_40px_rgba(28,28,28,0.05)] sm:p-6">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#C62835]">
              The Rs.{FOOD_LOYALTY_COUPON_VALUE} treasure voyage
            </p>
            <h2
              id="treasure-heading"
              className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]"
            >
              Seven delivered orders, then treasure ahoy.
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-[#555]">
              <Rule>
                Collect {FOOD_LOYALTY_MILESTONE_SIZE} delivered food orders
                during the same calendar month.
              </Rule>
              <Rule>
                Each voyage starts with a food subtotal of Rs.
                {FOOD_LOYALTY_ORDER_THRESHOLD} or more.
              </Rule>
              <Rule>
                Pending orders join the map after delivery; cancelled orders
                sail quietly out of view.
              </Rule>
              <Rule>
                Keep using the same mobile number so every checkpoint lands on
                the same map.
              </Rule>
              <Rule>
                At checkpoint seven, a Rs.{FOOD_LOYALTY_COUPON_VALUE} coupon is
                created for that mobile number. Use it on a food subtotal of
                Rs.{FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL} or more.
              </Rule>
              <Rule>
                Your treasure stays shiny for {FOOD_REWARD_VALIDITY_DAYS} days
                and can be enjoyed once.
              </Rule>
            </ul>
          </div>
        </section>

        <section className="rounded-[28px] bg-[#1C1C1C] px-5 py-7 text-white sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FFB3B9]">
              Ready when you are
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold">
              Pick something delicious. We will keep track of the perks.
            </h2>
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
