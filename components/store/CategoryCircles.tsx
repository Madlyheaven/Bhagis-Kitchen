import Link from "next/link";

const categories = [
  { emoji: "GS", label: "Guilt Free Sweets", href: "/products?q=sweets" },
  { emoji: "DF", label: "Dry Fruit Snacks", href: "/products?q=dry fruit" },
  { emoji: "CH", label: "Chocolates", href: "/products?q=chocolate" },
  { emoji: "VP", label: "Veg Pickles", href: "/products?q=veg pickle" },
  { emoji: "NV", label: "Non Veg Pickles", href: "/products?q=non veg pickle" },
  { emoji: "SP", label: "Spices & Powders", href: "/products?q=spices" },
  { emoji: "HO", label: "Hair Oils", href: "/products?q=hair" },
  { emoji: "MM", label: "Malts & Mixes", href: "/products?q=malt" },
  // { emoji: "CP", label: "Combo Packs", href: "/products?q=combo" }, // Archived: not currently offered
];

export function CategoryCircles() {
  return (
    <section className="bg-[#FFFDF7] py-12">
      <div className="site-container">
        <header className="mb-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
            Our Range
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1A2614] sm:text-4xl">
            Feel Good. Look Good.{" "}
            <span className="italic text-[#2D6A4F]">Live Good.</span>
          </h2>
          <p className="mt-2 text-xs text-[#7A9580] sm:text-sm">
            Smart nutrition, natural care, and pure indulgence.
          </p>
        </header>

        <div className="flex flex-wrap justify-center gap-x-6 gap-y-6 px-2 py-2 sm:gap-x-8 sm:gap-y-8">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              href={cat.href}
              className="flex flex-col items-center gap-2 text-center font-semibold text-[#1A2614]"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D4E8DA] bg-[#F9F5ED] text-xs transition-transform hover:scale-105 hover:border-[#2D6A4F] sm:h-[70px] sm:w-[70px] sm:text-sm lg:h-20 lg:w-20">
                {cat.emoji}
              </span>
              <span className="max-w-[72px] text-[10px] leading-tight sm:text-xs">
                {cat.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
