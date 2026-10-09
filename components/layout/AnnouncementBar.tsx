"use client";

import { useAppMode } from "@/lib/app-mode";
import {
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
} from "@/lib/food/rewards";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/services/shipping-fees";

const storeMessages = [
  `🚚 Free shipping unlocks automatically on Shelf orders of Rs.${FREE_SHIPPING_THRESHOLD}+`,
  "🌿 100% Natural & Homestyle",
  "🌍 PAN India Delivery",
  "🤗 Guilt Free Snacking",
];

const foodMessages = [
  "🔥 Fresh made daily — order by 10 AM for lunch &  5 PM for dinner",
  "🛵 Same-day delivery within service area",
  `🎉 Free delivery on food orders of Rs.${FOOD_FREE_DELIVERY_THRESHOLD}+ · within ${FOOD_FREE_DELIVERY_RADIUS_KM} km`,
  "🍜 Pulavs · Curries · Starters · Combos",
  "📲 Order via WhatsApp - 8978298392 · No minimum order",
];

export function AnnouncementBar({
  preview = false,
  belowHero = false,
  bgColor,
  bulletColor: bulletColorProp,
}: {
  preview?: boolean;
  belowHero?: boolean;
  bgColor?: string;       // hex override — used by HeroSlider to sync with active slide
  bulletColor?: string;   // hex override
}) {
  const { isRedZone } = useAppMode();
  const messages = isRedZone ? foodMessages : storeMessages;

  // Below the red hero: use warm dark brown (not pitch black) so it's gentle on the eye
  const bgClass =
    isRedZone && belowHero
      ? "bg-[#4A3728]"
      : isRedZone
        ? "border-b border-[#C62835] bg-[#E23744]"
        : "bg-[#2D6A4F]";

  const defaultBulletColor =
    isRedZone && belowHero
      ? "#F4A87C"
      : isRedZone
        ? "#FFB300"
        : "#74C69D";

  const resolvedBullet = bulletColorProp ?? defaultBulletColor;

  return (
    <div
      data-store-announcement={preview ? "preview" : "live"}
      className={`w-full text-white transition-colors duration-700 ${bgColor ? "" : bgClass}`}
      style={bgColor ? { backgroundColor: bgColor } : undefined}
    >
      <div className="site-container relative flex h-9 items-center overflow-hidden">
        <div className="animate-marquee flex gap-8 whitespace-nowrap text-[11px] font-semibold tracking-wide sm:text-xs">
          {messages.concat(messages).map((msg, idx) => (
            <span
              key={`${msg}-${idx}`}
              className="inline-flex items-center gap-2 px-6"
            >
              {msg}
              <span style={{ color: resolvedBullet }}>•</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
