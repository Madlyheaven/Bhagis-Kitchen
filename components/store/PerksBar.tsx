const perks = [
  "🪙 Sign Up & Get 50 Bhagi Coins",
  "🚚 Free Shipping on Rs.1999/-",
  "🎁 Pick a Freebie on Rs.2499/-",
  "🌿 100% Natural Ingredients",
  "🔒 Secure Payments",
];

export function PerksBar() {
  return (
    <div className="border-y border-[#D8F3DC] bg-[#F0FAF3] py-3">
      <div className="animate-marquee flex gap-10 whitespace-nowrap text-[11px] font-semibold text-[#1B4332] sm:text-xs">
        {perks.concat(perks).map((perk, idx) => (
          <span key={`${perk}-${idx}`} className="inline-flex items-center gap-2 px-4">
            {perk}
            <span className="text-[#74C69D]">|</span>
          </span>
        ))}
      </div>
    </div>
  );
}

