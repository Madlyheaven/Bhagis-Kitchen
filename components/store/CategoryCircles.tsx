import Link from "next/link";
import { SHOW_HAIR_OILS, SHOW_NON_VEG_PICKLES } from "@/lib/feature-flags";

const allCategories = [
  {
    emoji: "SF",
    label: "Sugar Free Sweets",
    href: "/products?q=Sugar%20Free",
    flag: true,
  },
  {
    emoji: "DF",
    label: "Dry Fruit Snacks",
    href: "/products?q=Dry%20Fruit%20Snacks",
    flag: true,
  },
  {
    emoji: "CH",
    label: "Chocolates",
    href: "/products?q=Chocolates",
    flag: true,
  },
  {
    emoji: "NV",
    label: "Non Veg Pickles",
    href: "/products?q=Non%20Veg%20Pickles",
    flag: SHOW_NON_VEG_PICKLES,
  },
  {
    emoji: "HO",
    label: "Hair Oils",
    href: "/products?q=Hair%20Oils",
    flag: SHOW_HAIR_OILS,
  },
];

const categories = allCategories.filter((c) => c.flag);

export function CategoryCircles() {
  return (
    <section className="bg-[#F9F5ED] py-6">
      <div className="site-container">
        <header className="mb-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
            Our Range
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1A2614] sm:text-3xl">
            Feel Good. Look Good.{" "}
            <span className="italic text-[#2D6A4F]">Live Good.</span>
          </h2>
          <p className="mt-1 text-xs text-[#7A9580]">
            Smart nutrition, natural care, and pure indulgence.
          </p>
        </header>

        <div className="grid grid-cols-4 gap-x-2 gap-y-3 px-1 sm:gap-x-4 sm:gap-y-4">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              href={cat.href}
              className="flex flex-col items-center gap-1.5 text-center font-semibold text-[#1A2614]"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#D4E8DA] bg-[#F9F5ED] text-xs transition-transform hover:scale-105 hover:border-[#2D6A4F] sm:h-16 sm:w-16 sm:text-sm lg:h-20 lg:w-20">
                {cat.emoji}
              </span>
              <span className="w-full text-[9px] leading-tight sm:text-[10px]">
                {cat.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
