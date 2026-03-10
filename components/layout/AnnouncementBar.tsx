const messages = [
  "🪙 Sign up and get 50 Bhagi Coins",
  "🚚 Free shipping on Rs.1999/-",
  "🎁 Pick a freebie on Rs.2499/-",
  "🌿 100% Natural & Homestyle",
];

export function AnnouncementBar() {
  return (
    <div className="relative flex h-9 items-center overflow-hidden bg-[#1B4332] text-white">
      <div className="animate-marquee flex gap-8 whitespace-nowrap text-[11px] font-semibold tracking-wide sm:text-xs">
        {messages.concat(messages).map((msg, idx) => (
          <span key={`${msg}-${idx}`} className="inline-flex items-center gap-2 px-6">
            {msg}
            <span className="text-[#74C69D]">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}

