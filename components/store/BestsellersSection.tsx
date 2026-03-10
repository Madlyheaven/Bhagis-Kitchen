import { Button } from "@/components/ui/button";

const bestsellers = [
  {
    emoji: "⚖️",
    category: "Weight Management",
    name: "30 Days Kit – Slimming",
    subtitle: "100% Natural Slimming Kit for Healthy Weight Loss",
    rating: "4.89",
    priceNow: "Rs. 1,399",
    priceWas: "Rs. 1,475",
    badge: "Best Seller",
  },
  {
    emoji: "🌾",
    category: "Food & Health",
    name: "Sprouted Sathu Maavu – Health Mix",
    subtitle: "The Desi Protein",
    rating: "4.86",
    priceNow: "Rs. 489",
    priceWas: "Rs. 549",
    badge: "Best Seller",
  },
  {
    emoji: "🦴",
    category: "Bones Strength",
    name: "Veg Goat Leg Soup Mix",
    subtitle: "Bones & Joints Health Partner",
    rating: "4.94",
    priceNow: "Rs. 299",
    priceWas: "Rs. 349",
    badge: "Best Seller",
  },
  {
    emoji: "💪",
    category: "Food & Health",
    name: "Weight Gain Porridge Mix",
    subtitle: "Wholesome Calories, Natural Strength",
    rating: "4.88",
    priceNow: "Rs. 479",
    priceWas: "Rs. 529",
    badge: "Best Seller",
  },
];

export function BestsellersSection() {
  return (
    <section className="bg-[#F9F5ED] py-12">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] px-6 py-8 text-white md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
              Worth Taking a Look <span className="italic">👀</span>
            </h2>
            <p className="mt-2 max-w-md text-xs text-white/75 sm:text-sm">
              Our most loved products — tried, tested and trusted by happy Bhagi&apos;s
              Kitchen customers.
            </p>
          </div>
          <span className="inline-flex rounded-full bg-[#E07B00] px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em]">
            Best Sellers
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {bestsellers.map((product) => (
            <article
              key={product.name}
              className="group relative overflow-hidden rounded-2xl border border-[#D4E8DA] bg-white text-xs shadow-[0_4px_20px_rgba(27,67,50,0.04)] transition hover:-translate-y-1 hover:border-[#74C69D] hover:shadow-[0_16px_40px_rgba(27,67,50,0.16)]"
            >
              <div className="absolute left-3 top-3 space-y-1 text-[9px] font-extrabold uppercase">
                <span className="inline-flex rounded-full bg-[#E07B00] px-2 py-0.5 text-white">
                  {product.badge}
                </span>
              </div>
              <button
                type="button"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#D4E8DA] bg-white text-sm"
              >
                ♡
              </button>
              <div className="flex h-40 items-center justify-center bg-gradient-to-b from-[#F0FAF3] to-[#D8F3DC] text-5xl">
                {product.emoji}
              </div>
              <div className="space-y-2 px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#40916C]">
                  {product.category}
                </p>
                <h3 className="text-[13px] font-bold text-[#1A2614]">
                  {product.name}
                </h3>
                <p className="text-[11px] text-[#7A9580]">{product.subtitle}</p>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-[#F5A623]">★★★★★</span>
                  <span className="font-semibold text-[#7A9580]">{product.rating}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[15px] font-extrabold text-[#1A2614]">
                      {product.priceNow}
                    </span>
                    <span className="text-[11px] text-[#7A9580] line-through">
                      {product.priceWas}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    className="rounded-lg bg-[#1B4332] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] hover:bg-[#2D6A4F]"
                  >
                    Add to Cart
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Button
            variant="outline"
            className="rounded-full border-[#2D6A4F] px-6 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-white"
          >
            View All Products →
          </Button>
        </div>
      </div>
    </section>
  );
}

