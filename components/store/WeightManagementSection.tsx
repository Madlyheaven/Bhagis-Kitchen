import { Button } from "@/components/ui/button";

const items = [
  {
    emoji: "⚖️",
    name: "30 Days Kit – Slimming",
    subtitle: "100% Natural Slimming Kit",
    priceNow: "Rs. 1,399",
    priceWas: "Rs. 1,475",
    rating: "4.89",
  },
  {
    emoji: "🥤",
    name: "Slimming Nutritional Malt",
    subtitle: "100% Natural Slimming Malt",
    priceNow: "Rs. 379",
    priceWas: "Rs. 429",
    rating: "4.89",
  },
  {
    emoji: "📦",
    name: "15 Days Kit – Slimming",
    subtitle: "100% Natural Slimming Kit",
    priceNow: "Rs. 799",
    priceWas: "Rs. 817",
    rating: "4.83",
  },
  {
    emoji: "🍵",
    name: "Slim-Tox Tea",
    subtitle: "Your Gut Health Specialist!",
    priceNow: "Rs. 279",
    priceWas: "Rs. 329",
    rating: "4.58",
  },
];

export function WeightManagementSection() {
  return (
    <section className="bg-[#FFFDF7] py-12">
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-6 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
            Weight Management
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1A2614] sm:text-4xl">
            Stay Light &amp; Stay <span className="italic">Confident 🌿</span>
          </h2>
        </header>

        <div className="grid gap-8 md:grid-cols-[320px,1fr]">
          <div className="sticky top-24 rounded-2xl bg-gradient-to-br from-[#1B4332] via-[#3A7D3A] to-[#52B788] px-6 py-8 text-center text-white">
            <div className="mb-3 text-5xl">🌿</div>
            <h3 className="font-serif text-2xl font-semibold">
              Natural <span className="italic text-[#D8F3DC]">Slimming</span> Solutions
            </h3>
            <p className="mt-2 text-xs text-white/75">
              Lose weight the right way — with nourishing blends crafted for sustainable,
              everyday results.
            </p>
            <Button
              size="sm"
              className="mt-4 rounded-full bg-[#E07B00] px-5 text-xs font-bold hover:bg-[#c96f00]"
            >
              Explore Range
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <article
                key={item.name}
                className="overflow-hidden rounded-2xl border border-[#D4E8DA] bg-white text-xs shadow-sm"
              >
                <div className="flex h-36 items-center justify-center bg-gradient-to-b from-[#F0FAF3] to-[#D8F3DC] text-5xl">
                  {item.emoji}
                </div>
                <div className="space-y-2 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#40916C]">
                    Weight Management
                  </p>
                  <h3 className="text-[13px] font-bold text-[#1A2614]">{item.name}</h3>
                  <p className="text-[11px] text-[#7A9580]">{item.subtitle}</p>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-[#F5A623]">★★★★★</span>
                    <span className="font-semibold text-[#7A9580]">{item.rating}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[15px] font-extrabold text-[#1A2614]">
                        {item.priceNow}
                      </span>
                      <span className="text-[11px] text-[#7A9580] line-through">
                        {item.priceWas}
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
        </div>
      </div>
    </section>
  );
}

