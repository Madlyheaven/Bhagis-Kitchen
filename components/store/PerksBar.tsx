const perks = [
  "🚚 Automatic free-shipping reward on orders of Rs.1299+",
  "🌿 100% Natural Ingredients",
  "🙅‍♀️ No Added Preservatives Or Artificial Colors",
  "🤗 Guilt Free Snacking",
];

export function PerksBar() {
  return (
    <div className="border-y border-[#D8F3DC] bg-[#F0FAF3] py-3 overflow-hidden">
      <div className="animate-marquee w-max flex gap-10 whitespace-nowrap text-[11px] font-semibold text-[#1B4332] sm:text-xs">
        {perks.concat(perks).map((perk, idx) => (
          <span
            key={`${perk}-${idx}`}
            className="inline-flex items-center gap-2 px-4"
          >
            {perk}
            <span className="text-[#74C69D]">|</span>
          </span>
        ))}
      </div>
    </div>
  );
}
