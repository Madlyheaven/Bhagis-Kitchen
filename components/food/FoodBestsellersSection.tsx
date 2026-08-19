"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { foodMenu } from "@/data/food-menu";

const featured = foodMenu.filter((d) => d.isMustTry || d.isChefSpecial || d.isPopular).slice(0, 8);

export function FoodBestsellersSection() {
  const router = useRouter();

  return (
    <section className="bg-[#0D0000] py-12">
      <div className="site-container">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-br from-[#E23744] via-[#C41E2E] to-[#8B0000] px-5 py-6 text-white sm:px-6 sm:py-8 md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
              Our Best Sellers ❤️‍🔥
            </h2>
            <p className="mt-2 max-w-md text-xs text-white/75 sm:text-sm">
              Most loved dishes — tried, tested and ordered again by our happy customers.
            </p>
          </div>
          <span className="inline-flex self-start rounded-full bg-white/20 px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] md:self-auto">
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
              className="group relative flex-shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#1A0000] text-xs shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-[#E23744]/50 hover:shadow-[0_12px_40px_rgba(226,55,68,0.2)] w-[calc(100%-2rem)] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] cursor-pointer"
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

              <div className={`flex aspect-square items-center justify-center bg-gradient-to-b ${dish.gradient} text-5xl font-black`}>
                {dish.emoji}
              </div>

              <div className="space-y-1.5 px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FF9999]">
                  {dish.category}
                </p>
                <h3 className="text-[13px] font-bold text-white transition group-hover:text-[#FF9999]">
                  {dish.name}
                </h3>
                <p className="text-[11px] text-white/50 line-clamp-2">{dish.description}</p>
              </div>

              <div className="px-4 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-extrabold text-white">
                    ₹ {dish.price}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); router.push(`/food/${dish.id}`); }}
                    className="rounded-lg bg-[#E23744] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white hover:bg-[#C41E2E] transition-colors"
                  >
                    Order
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={() => router.push("/food/category/starters-fry-items")}
            className="rounded-full border border-[#E23744]/50 px-6 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#E23744] hover:bg-[#E23744] hover:text-white transition-all"
          >
            View Full Menu →
          </button>
        </div>
      </div>
    </section>
  );
}
