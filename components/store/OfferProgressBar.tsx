"use client";

import { useMemo, useState, useEffect } from "react";
import { useCart } from "@/components/store/CartProvider";
import {
  DISCOUNT_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
  FREEBIE_THRESHOLD,
} from "@/lib/services/shipping-fees";

// ─── Milestone definitions ───────────────────────────────────────────────────
const MILESTONES = [
  {
    threshold: DISCOUNT_THRESHOLD,
    emoji: "🏷️",
    label: "10% OFF",
    sublabel: "(max ₹100)",
    color: "bg-amber-500",
  },
  {
    threshold: FREE_SHIPPING_THRESHOLD,
    emoji: "🚚",
    label: "Free Shipping",
    sublabel: "",
    color: "bg-emerald-500",
  },
  {
    threshold: FREEBIE_THRESHOLD,
    emoji: "🎁",
    label: "Free Gift",
    sublabel: "",
    color: "bg-rose-500",
  },
];

function getProgressState(subtotal: number) {
  if (subtotal >= FREEBIE_THRESHOLD) {
    return {
      message: "🎉 All offers unlocked! You're a VIP.",
      percent: 100,
      nextThreshold: null,
      unlockedCount: 3,
    };
  }
  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    const remaining = FREEBIE_THRESHOLD - subtotal;
    const percent =
      ((subtotal - FREE_SHIPPING_THRESHOLD) /
        (FREEBIE_THRESHOLD - FREE_SHIPPING_THRESHOLD)) *
        100 +
      66.67;
    return {
      message: `Add ₹${Math.ceil(remaining)} more to unlock a 🎁 Free Gift!`,
      percent: Math.min(percent, 99),
      nextThreshold: FREEBIE_THRESHOLD,
      unlockedCount: 2,
    };
  }
  if (subtotal >= DISCOUNT_THRESHOLD) {
    const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
    const percent =
      ((subtotal - DISCOUNT_THRESHOLD) /
        (FREE_SHIPPING_THRESHOLD - DISCOUNT_THRESHOLD)) *
        100 +
      33.33;
    return {
      message: `Add ₹${Math.ceil(remaining)} more to unlock 🚚 Free Shipping!`,
      percent: Math.min(percent, 66),
      nextThreshold: FREE_SHIPPING_THRESHOLD,
      unlockedCount: 1,
    };
  }
  // Below first threshold
  const remaining = DISCOUNT_THRESHOLD - subtotal;
  const percent = (subtotal / DISCOUNT_THRESHOLD) * 33.33;
  return {
    message: `Add ₹${Math.ceil(remaining)} more to unlock 🏷️ 10% OFF!`,
    percent: Math.max(percent, 2),
    nextThreshold: DISCOUNT_THRESHOLD,
    unlockedCount: 0,
  };
}

interface OfferProgressBarProps {
  className?: string;
}

export function OfferProgressBar({ className = "" }: OfferProgressBarProps) {
  const { subtotal } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const state = useMemo(() => getProgressState(subtotal), [subtotal]);

  // Don't render until after hydration or if cart is empty
  if (!mounted || subtotal <= 0) return null;

  return (
    <div
      className={`w-full rounded-2xl border border-[#E8E8E8] bg-white px-4 py-3 shadow-sm ${className}`}
    >
      {/* Message */}
      <p className="mb-2 text-xs font-semibold text-[#282C3F]">{state.message}</p>

      {/* Progress bar */}
      <div className="relative mb-3 h-2 w-full overflow-hidden rounded-full bg-[#F0F0F0]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-rose-400 transition-all duration-500"
          style={{ width: `${state.percent}%` }}
        />
      </div>

      {/* Milestone dots */}
      <div className="flex items-start justify-between">
        {MILESTONES.map((m, i) => {
          const unlocked = subtotal >= m.threshold;
          return (
            <div key={m.threshold} className="flex flex-col items-center gap-1" style={{ width: "33%" }}>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs transition ${
                  unlocked
                    ? "bg-[#1B4332] text-white"
                    : "bg-[#F0F0F0] text-[#AAAAAA]"
                }`}
              >
                {unlocked ? "✓" : m.emoji}
              </span>
              <span
                className={`text-center text-[10px] font-bold leading-tight ${
                  unlocked ? "text-[#1B4332]" : "text-[#AAAAAA]"
                }`}
              >
                {m.label}
                {m.sublabel && (
                  <span className="block font-normal">{m.sublabel}</span>
                )}
              </span>
              <span className="text-[9px] text-[#AAAAAA]">₹{m.threshold}+</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
