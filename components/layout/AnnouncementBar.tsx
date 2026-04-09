const messages = [
  "🚚 Free shipping on Rs.899/-",
  "🎁 Pick a freebie on Rs.1499/-",
  "🌿 100% Natural & Homestyle",
  "🌍 PAN India Delivery",
  "🤗 Guilt Free Snacking",
];

export function AnnouncementBar() {
  return (
    <div className="relative flex h-9 items-center overflow-hidden bg-[#1B4332] text-white">
      <div className="animate-marquee flex gap-8 whitespace-nowrap text-[11px] font-semibold tracking-wide sm:text-xs">
        {messages.concat(messages).map((msg, idx) => (
          <span
            key={`${msg}-${idx}`}
            className="inline-flex items-center gap-2 px-6"
          >
            {msg}
            <span className="text-[#74C69D]">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
