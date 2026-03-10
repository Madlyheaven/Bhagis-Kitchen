const categories = [
  { emoji: "⚖️", label: "Slimming" },
  { emoji: "👶", label: "Kids Special" },
  { emoji: "🥜", label: "Healthy Snacks" },
  { emoji: "🌶️", label: "Kaaram Podi's" },
  { emoji: "🦴", label: "Bones Strength" },
  { emoji: "💆", label: "Hair Care" },
  { emoji: "✨", label: "Skin Care" },
  { emoji: "🩺", label: "Diabetic Care" },
  { emoji: "🤰", label: "Pregnancy Care" },
  { emoji: "🛡️", label: "Immunity" },
  { emoji: "🍵", label: "Tea Blends" },
];

export function CategoryCircles() {
  return (
    <section className="bg-[#FFFDF7] py-12">
      <div className="mx-auto max-w-6xl px-4">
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

        <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-11">
          {categories.map((cat) => (
            <button
              key={cat.label}
              type="button"
              className="flex flex-col items-center gap-2 text-center text-xs font-semibold text-[#1A2614]"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#D4E8DA] bg-[#F9F5ED] text-3xl transition-transform hover:scale-105 hover:border-[#2D6A4F]">
                {cat.emoji}
              </span>
              <span className="max-w-[80px] leading-tight">{cat.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

