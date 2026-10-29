import Link from "next/link";
import {
  SHOW_HAIR_OILS,
  SHOW_MIXTURES,
  SHOW_NON_VEG_PICKLES,
} from "@/lib/feature-flags";
import { SHELF_CATEGORIES } from "@/lib/shelf-categories";

const categories = SHELF_CATEGORIES.filter((category) => {
  if (category.title === "Non Veg Pickles") return SHOW_NON_VEG_PICKLES;
  if (category.title === "Hair Oils") return SHOW_HAIR_OILS;
  if (category.title === "Mixtures") return SHOW_MIXTURES;
  return true;
});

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

        <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-x-2 gap-y-3 sm:gap-x-4 sm:gap-y-4">
          {categories.map((cat) => (
            <Link
              key={cat.title}
              href={`/products?q=${encodeURIComponent(cat.query)}`}
              className="flex w-20 flex-col items-center gap-1.5 text-center font-semibold text-[#1A2614] sm:w-24 lg:w-28"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#D4E8DA] bg-[#F9F5ED] text-xs transition-transform hover:scale-105 hover:border-[#2D6A4F] sm:h-16 sm:w-16 sm:text-sm lg:h-20 lg:w-20">
                {cat.badge}
              </span>
              <span className="w-full text-[9px] leading-tight sm:text-[10px]">
                {cat.title}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
