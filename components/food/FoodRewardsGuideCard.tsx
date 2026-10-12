import Link from "next/link";
import { ArrowRight, Gift, ShieldCheck, Ticket } from "lucide-react";

export function FoodRewardsGuideCard() {
  return (
    <section
      aria-labelledby="food-rewards-guide-title"
      className="bg-[#F8F8F8] py-4 sm:py-5"
    >
      <div className="site-container">
        <div className="relative overflow-hidden rounded-[24px] border border-[#F6B3A5]/70 bg-gradient-to-br from-[#7D1825] via-[#C62835] to-[#F26A3D] px-5 py-5 text-white shadow-[0_16px_40px_rgba(125,24,37,0.2)] sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_30%,rgba(255,255,255,0.2),transparent_28%),radial-gradient(circle_at_88%_75%,rgba(255,190,92,0.22),transparent_30%)]" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,.8)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.8)_1px,transparent_1px)] [background-size:32px_32px]" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-black/15 text-[#FFE29A] shadow-inner backdrop-blur-sm sm:h-14 sm:w-14">
                <Gift aria-hidden="true" className="h-6 w-6 sm:h-7 sm:w-7" />
              </span>

              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#FFE29A] sm:text-[11px]">
                  <Ticket aria-hidden="true" className="h-3.5 w-3.5" />
                  Offers · Rewards · Redemption
                </p>
                <h2
                  id="food-rewards-guide-title"
                  className="mt-1 font-serif text-2xl font-semibold leading-tight sm:text-3xl"
                >
                  Explore All Our Current Offers
                </h2>
                <p className="mt-1.5 max-w-2xl text-xs font-medium leading-relaxed text-white/80 sm:text-sm">
                  See every reward threshold, when coupons unlock, and the rules
                  for redeeming them before you order.
                </p>
              </div>
            </div>

            <Link
              href="/food/rewards"
              className="group inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-white px-5 text-xs font-black text-[#8E1D29] shadow-[0_10px_28px_rgba(66,9,17,0.22)] transition hover:-translate-y-0.5 hover:bg-[#FFF7ED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0 sm:px-6 sm:text-sm"
            >
              View Offers &amp; Rules
              <ArrowRight
                aria-hidden="true"
                className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div className="relative mt-4 flex flex-wrap gap-2 border-t border-white/15 pt-3 text-[10px] font-bold text-white/75 sm:ml-[4.5rem] sm:mt-3 sm:pt-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/10 px-2.5 py-1">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[#FFE29A]" />
              Clear eligibility rules
            </span>
            <span className="rounded-full bg-black/10 px-2.5 py-1">
              Coupon unlock timings
            </span>
            <span className="rounded-full bg-black/10 px-2.5 py-1">
              Pirate reward map
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
