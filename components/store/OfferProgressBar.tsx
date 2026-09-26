"use client";

import { useState, useEffect, useMemo } from "react";
import { useCart } from "@/components/store/CartProvider";
import {
  DISCOUNT_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
  FREEBIE_THRESHOLD,
} from "@/lib/services/shipping-fees";

// ── Milestones ───────────────────────────────────────────────────────────────
// Each occupies exactly 1/3 of the bar.
const MILESTONES = [
  { threshold: DISCOUNT_THRESHOLD,       emoji: "🏷️", label: "10% OFF",      sub: "max ₹100", pct: 33.33 },
  { threshold: FREE_SHIPPING_THRESHOLD,  emoji: "🚚", label: "Free Shipping", sub: "",          pct: 66.67 },
  { threshold: FREEBIE_THRESHOLD,        emoji: "🎁", label: "Free Gift",     sub: "",          pct: 100   },
] as const;

// ── Bar fill (0-100) ─────────────────────────────────────────────────────────
function calcFill(s: number): number {
  if (s >= FREEBIE_THRESHOLD)        return 100;
  if (s >= FREE_SHIPPING_THRESHOLD)  return 66.67 + ((s - FREE_SHIPPING_THRESHOLD) / (FREEBIE_THRESHOLD - FREE_SHIPPING_THRESHOLD)) * 33.33;
  if (s >= DISCOUNT_THRESHOLD)       return 33.33 + ((s - DISCOUNT_THRESHOLD) / (FREE_SHIPPING_THRESHOLD - DISCOUNT_THRESHOLD)) * 33.33;
  if (s > 0)                         return Math.max(1, (s / DISCOUNT_THRESHOLD) * 33.33);
  return 0;
}

// ── Dynamic message ──────────────────────────────────────────────────────────
function getMsg(s: number): { text: string; done: boolean } {
  if (s >= FREEBIE_THRESHOLD)
    return { text: "🎉 All offers unlocked — you're a VIP!", done: true };
  if (s >= FREE_SHIPPING_THRESHOLD)
    return { text: `Add ₹${Math.ceil(FREEBIE_THRESHOLD - s)} more to unlock 🎁 Free Gift`, done: false };
  if (s >= DISCOUNT_THRESHOLD)
    return { text: `Add ₹${Math.ceil(FREE_SHIPPING_THRESHOLD - s)} more to unlock 🚚 Free Shipping`, done: false };
  if (s > 0)
    return { text: `Add ₹${Math.ceil(DISCOUNT_THRESHOLD - s)} more to unlock 🏷️ 10% OFF`, done: false };
  return { text: "Add items and unlock offers — 10% OFF · Free Shipping · Free Gift", done: false };
}

// ── Component ────────────────────────────────────────────────────────────────
interface OfferProgressBarProps {
  className?: string;
}

export function OfferProgressBar({ className = "" }: OfferProgressBarProps) {
  const { subtotal } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const fill    = useMemo(() => calcFill(subtotal), [subtotal]);
  const { text: msg, done } = useMemo(() => getMsg(subtotal), [subtotal]);

  if (!mounted) return null; // prevent SSR hydration mismatch

  return (
    <div className={`rounded-2xl border border-[#EBEBEB] bg-white px-4 pt-3 pb-4 shadow-sm ${className}`}>

      {/* Message — single line, never repeated */}
      <p className={`mb-3 text-[11px] font-bold leading-snug ${done ? "text-[#1B4332]" : "text-[#282C3F]"}`}>
        {msg}
      </p>

      {/* ── Track + milestone markers ── */}
      <div className="relative">

        {/* Track */}
        <div className="relative h-3 w-full overflow-visible rounded-full bg-[#F0F0F0]">
          {/* Gradient fill */}
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${fill}%`,
              background: "linear-gradient(to right, #F59E0B, #10B981, #EF4444)",
            }}
          />

          {/* Divider ticks at 33.33% and 66.67% — always visible */}
          <div className="absolute inset-y-0 w-px bg-white/60" style={{ left: "33.33%" }} />
          <div className="absolute inset-y-0 w-px bg-white/60" style={{ left: "66.67%" }} />
        </div>

        {/* Milestone dot + label — positioned at the correct % */}
        <div className="relative mt-2" style={{ height: "3.5rem" }}>
          {MILESTONES.map((m) => {
            const unlocked  = subtotal >= m.threshold;
            // Right-align the last milestone so it doesn't overflow
            const isLast    = m.pct === 100;
            const leftStyle = isLast ? undefined : { left: `${m.pct}%` };
            const rightStyle = isLast ? { right: "0%" } : undefined;
            const alignClass = isLast
              ? "items-end"
              : m.pct === 33.33
              ? "items-start"
              : "items-center";
            const translateClass = isLast
              ? ""
              : m.pct === 33.33
              ? "-translate-x-[30%]"
              : "-translate-x-1/2";

            return (
              <div
                key={m.threshold}
                className={`absolute top-0 flex flex-col ${alignClass} ${translateClass}`}
                style={leftStyle ?? rightStyle}
              >
                {/* Circle marker */}
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold shadow transition-all duration-300 ${
                    unlocked
                      ? "bg-[#1B4332] text-white scale-110"
                      : "bg-[#EBEBEB] text-[#AAAAAA]"
                  }`}
                >
                  {unlocked ? "✓" : m.emoji}
                </div>
                {/* Label */}
                <span
                  className={`mt-0.5 text-center text-[10px] font-bold leading-tight ${
                    unlocked ? "text-[#1B4332]" : "text-[#AAAAAA]"
                  }`}
                >
                  {m.label}
                  {m.sub && (
                    <span className="block text-[9px] font-normal">{m.sub}</span>
                  )}
                </span>
                <span className="text-[9px] text-[#CCCCCC]">₹{m.threshold}+</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
