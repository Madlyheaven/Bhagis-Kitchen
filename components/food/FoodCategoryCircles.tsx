"use client";

import Link from "next/link";
import { foodCategories, categoryEmoji, type DishCategory } from "@/data/food-menu";

const categoryLinks: Record<DishCategory, { href: string; desc: string; color: string }> = {
  "Starters & Fry Items": {
    href: "/food/category/starters-fry-items",
    desc: "Crispy fries & ghee roasts",
    color: "from-[#FF6B35] to-[#C41E2E]",
  },
  Pulavs: {
    href: "/food/category/pulavs",
    desc: "Fragrant rice dishes",
    color: "from-[#8B1A1A] to-[#E07B00]",
  },
  "Curries & Gravies": {
    href: "/food/category/curries-gravies",
    desc: "Bold slow-cooked curries",
    color: "from-[#7A0000] to-[#E23744]",
  },
  Combos: {
    href: "/food/category/combos",
    desc: "Best value meal combos",
    color: "from-[#5C0A0A] to-[#C41E2E]",
  },
};

export function FoodCategoryCircles() {
  return (
    <section className="bg-[#0A0000] py-14">
      <div className="site-container">
        <header className="mb-10 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#FF9999]">
            Browse by Category
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">
            What&apos;s on your{" "}
            <span className="italic text-[#E23744]">mind?</span>
          </h2>
          <p className="mt-2 text-xs text-white/50 sm:text-sm">
            Order before 11 AM for lunch · 6 PM for dinner delivery.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {foodCategories.map((cat) => {
            const meta = categoryLinks[cat];
            return (
              <Link
                key={cat}
                href={meta.href}
                className="group flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-[#1A0000] p-5 text-center transition-all hover:border-[#E23744]/40 hover:shadow-[0_8px_30px_rgba(226,55,68,0.15)]"
              >
                <span
                  className={`flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br ${meta.color} text-3xl shadow-lg transition-transform group-hover:scale-110`}
                >
                  {categoryEmoji[cat]}
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{cat}</p>
                  <p className="mt-0.5 text-[10px] text-white/50">{meta.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
