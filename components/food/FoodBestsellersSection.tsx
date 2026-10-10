"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { foodMenu } from "@/data/food-menu";
import { ProductRatingBadge } from "@/features/reviews/components/ProductRatingBadge";

const featured = foodMenu
  .filter((d) => d.isMustTry || d.isChefSpecial || d.isPopular)
  .slice(0, 8);

export function FoodBestsellersSection() {
  const router = useRouter();

  return (
    <section className="bg-[#F8F8F8] py-4 sm:py-5">
      <div className="site-container">
        {/* Header */}
        <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#E9E9EB] pb-4 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E23744]">
              Most loved dishes
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1C1C1C] sm:text-3xl">
              Our <span className="italic text-[#E23744]">Best Sellers</span> ❤️‍🔥
            </h2>
            <p className="mt-2 max-w-md text-xs text-[#696969] sm:text-sm">
              Most loved dishes — tried, tested and ordered again by our happy
              customers.
            </p>
          </div>
          <span className="inline-flex self-start rounded-full bg-[#F3E8DF] px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#9B4B2D] md:self-auto">
            Fan Favourites
          </span>
        </div>

        {/* Cards */}
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 hide-scrollbar">
          {featured.map((dish, idx) => (
            <motion.article
              key={dish.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, duration: 0.35 }}
              viewport={{ once: true }}
              onClick={() => router.push(`/food/${dish.id}`)}
              className="group relative flex-shrink-0 snap-start overflow-hidden rounded-lg border border-[#E9E9EB] bg-white text-xs shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#F0B4B9] hover:shadow-[0_12px_30px_rgba(28,54,40,0.1)] w-[65%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] cursor-pointer"
            >
              <div className="absolute left-3 top-3 z-10 space-y-1 text-[9px] font-extrabold uppercase">
                {dish.isChefSpecial && (
                  <span className="inline-flex rounded-full bg-[#E23744] px-2 py-0.5 text-white">
                    👨‍🍳 Chef&apos;s Special
                  </span>
                )}
                {dish.isMustTry && !dish.isChefSpecial && (
                  <span className="inline-flex rounded-full bg-[#FF6B35] px-2 py-0.5 text-white">
                    ★ Must Try
                  </span>
                )}
                {dish.isPopular && !dish.isMustTry && !dish.isChefSpecial && (
                  <span className="inline-flex rounded-full bg-[#E07B00] px-2 py-0.5 text-white">
                    🔥 Popular
                  </span>
                )}
              </div>

              <div
                className={`flex aspect-[4/3] items-center justify-center bg-gradient-to-b ${dish.gradient} text-5xl font-black`}
              >
                {dish.emoji}
              </div>

              <div className="space-y-1.5 px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D32F2F]">
                  {dish.category}
                </p>
                <h3 className="text-[13px] font-bold text-[#1C1C1C] transition group-hover:text-[#E23744]">
                  {dish.name}
                </h3>
                <p className="text-[11px] text-[#696969] line-clamp-2">
                  {dish.description}
                </p>
                <ProductRatingBadge zone="food" productId={dish.id} />
              </div>

              <div className="px-4 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-extrabold text-[#1C1C1C]">
                    ₹ {dish.price}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/food/${dish.id}`);
                    }}
                    className="rounded-md bg-[#E23744] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white hover:bg-[#C62835] transition-colors"
                  >
                    Order
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="mt-4 text-center">
          <button
            onClick={() => router.push("/food/all")}
            className="inline-flex items-center rounded-full border border-[#F0B4B9] px-6 py-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#E23744] hover:bg-[#E23744] hover:text-white transition-all"
          >
            View Full Menu →
          </button>
        </div>
      </div>
    </section>
  );
}
