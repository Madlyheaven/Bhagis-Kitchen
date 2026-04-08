import Link from "next/link";

const categories = [
  { emoji: "SL", label: "Slimming", href: "/products?q=slim" },
  { emoji: "K", label: "Kids Special", href: "/products?q=kids" },
  { emoji: "HS", label: "Healthy Snacks", href: "/products?q=snacks" },
  { emoji: "KP", label: "Kaaram Podi's", href: "/products?q=podi" },
  { emoji: "BS", label: "Bones Strength", href: "/products?q=bones" },
  { emoji: "HC", label: "Hair Care", href: "/products?q=hair" },
  { emoji: "SC", label: "Skin Care", href: "/products?q=skin" },
  { emoji: "DC", label: "Diabetic Care", href: "/products?q=diabetic" },
  { emoji: "PC", label: "Pregnancy Care", href: "/products?q=pregnancy" },
  { emoji: "IM", label: "Immunity", href: "/products?q=immunity" },
  { emoji: "TB", label: "Tea Blends", href: "/products?q=tea" },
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
            Feel Good. Look Good. <span className="italic text-[#2D6A4F]">Live Good.</span>
          </h2>
          <p className="mt-2 text-xs text-[#7A9580] sm:text-sm">
            Smart nutrition, natural care, and pure indulgence.
          </p>
        </header>

        <div className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6 md:grid-cols-11">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              href={cat.href}
              className="flex flex-col items-center gap-2 text-center font-semibold text-[#1A2614]"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D4E8DA] bg-[#F9F5ED] text-xs transition-transform hover:scale-105 hover:border-[#2D6A4F] sm:h-[70px] sm:w-[70px] sm:text-sm lg:h-20 lg:w-20">
                {cat.emoji}
              </span>
              <span className="max-w-[72px] text-[10px] leading-tight sm:text-xs">{cat.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
