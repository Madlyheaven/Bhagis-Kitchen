"use client";

import { useAppMode } from "@/lib/app-mode";

const storeMessages = [
  "🎁 Pick a freebie on Rs.1499/-",
  "🌿 100% Natural & Homestyle",
  "🌍 PAN India Delivery",
  "🤗 Guilt Free Snacking",
];

const foodMessages = [
  "🔥 Fresh made daily — order by 11 AM for lunch & 6 PM for dinner",
  "🛵 Same-day delivery within service area",
  "🎉 Free delivery on orders above ₹1299 · within 5 km only",
  "🍜 Pulavs · Curries · Starters · Combos",
  "📲 Order via WhatsApp - 8978298392 · No minimum order",
];

export function AnnouncementBar({
  preview = false,
  belowHero = false,
}: {
  preview?: boolean;
  belowHero?: boolean;
}) {
  const { isRedZone } = useAppMode();
  const messages = isRedZone ? foodMessages : storeMessages;

  // Below the red hero: use dark charcoal so the bar is clearly separate
  const bg =
    isRedZone && belowHero
      ? "bg-[#1C1C1C]"
      : isRedZone
        ? "border-b border-[#C62835] bg-[#E23744]"
        : "bg-[#1B4332]";

  const bulletColor =
    isRedZone && belowHero
      ? "text-[#E23744]"
      : isRedZone
        ? "text-[#FFB300]"
        : "text-[#74C69D]";

  return (
    <div
      data-store-announcement={preview ? "preview" : "live"}
      className={`w-full text-white ${bg}`}
    >
      <div className="site-container relative flex h-9 items-center overflow-hidden">
        <div className="animate-marquee flex gap-8 whitespace-nowrap text-[11px] font-semibold tracking-wide sm:text-xs">
          {messages.concat(messages).map((msg, idx) => (
            <span
              key={`${msg}-${idx}`}
              className="inline-flex items-center gap-2 px-6"
            >
              {msg}
              <span className={bulletColor}>•</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
