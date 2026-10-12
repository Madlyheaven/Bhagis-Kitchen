"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  foodCategories,
  categoryEmoji,
  type DishCategory,
} from "@/data/food-menu";

const categoryLinks: Record<DishCategory, { href: string; color: string }> = {
  "Starters & Fry Items": {
    href: "/food/category/starters-fry-items",
    color: "from-[#E23744] to-[#FF6F3C]",
  },
  Pulavs: {
    href: "/food/category/pulavs",
    color: "from-[#FF9800] to-[#FFB300]",
  },
  "Curries & Gravies": {
    href: "/food/category/curries-gravies",
    color: "from-[#D32F2F] to-[#FF9800]",
  },
  Combos: {
    href: "/food/category/combos",
    color: "from-[#1C1C1C] to-[#E23744]",
  },
};

const categoryGrid = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1, delayChildren: 0.08 },
  },
};

const categoryItem = {
  hidden: { opacity: 0, y: 28, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function FoodCategoryCircles() {
  return (
    <section className="bg-[#F8F8F8] py-6">
      <div className="site-container">
        <header className="mb-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C62835]">
            Browse by Category
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1C1C] sm:text-3xl">
            What&apos;s on your{" "}
            <span className="italic text-[#C62835]">mind?</span>
          </h2>
          <p className="mt-1 text-xs text-[#696969]">
            Order before 10 AM for lunch · 5 PM for dinner delivery.
          </p>
        </header>

        <motion.div
          variants={categoryGrid}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="grid grid-cols-4 gap-2 sm:gap-4"
        >
          {foodCategories.map((cat) => {
            const meta = categoryLinks[cat];
            return (
              <motion.div
                key={cat}
                variants={categoryItem}
                whileHover={{ y: -4 }}
                className="h-full"
              >
                <Link
                  href={meta.href}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E9E9EB] bg-white text-center transition-all hover:border-[#F0B4B9] hover:shadow-[0_10px_26px_rgba(226,55,68,0.1)]"
                >
                  <motion.span
                    whileHover={{ scale: 1.06 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className={`flex aspect-square w-full items-center justify-center bg-gradient-to-br ${meta.color} text-3xl sm:text-4xl`}
                  >
                    {categoryEmoji[cat]}
                  </motion.span>
                  <p className="px-1 py-2 text-[10px] font-bold leading-tight text-[#1C1C1C] sm:text-xs">
                    {cat}
                  </p>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
