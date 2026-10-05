"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  RIPPLE_FADE_MS,
  rippleFront,
  useStoreTransition,
  useStoreTransitionProgress,
} from "@/lib/store-transition";
import { phase } from "@/lib/store-transition-math";
import { StoreHome } from "./StoreHome";

const RIPPLE_COLORS = {
  green: ["#D8F3DC", "#74C69D", "#40916C", "#1B4332"],
  red: ["#FFB300", "#FF9800", "#F5535B", "#E23744"],
};

const RIPPLE_START = 0.44;
const SCROLL_RIPPLE_START = 0.5;

export function StoreReveal({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { transition, markEnd } = useStoreTransition();
  const ripple = useRef<HTMLDivElement>(null);
  const blurVeil = useRef<HTMLDivElement>(null);
  const fronts = useRef<HTMLSpanElement[]>([]);

  useStoreTransitionProgress(
    (frame) => {
      const root = ripple.current;
      if (!root || frame.transition.reducedMotion) return;

      const { width, height, p } = frame;
      const x = frame.transition.x;
      const y = frame.transition.y;
      const revealStart = frame.transition.startedDuringScroll
        ? SCROLL_RIPPLE_START
        : RIPPLE_START;
      const radius = Math.max(
        Math.hypot(x, y),
        Math.hypot(width - x, y),
        Math.hypot(x, height - y),
        Math.hypot(width - x, height - y),
      );
      fronts.current.forEach((front, index) => {
        if (!front) return;
        const local = phase(
          p,
          revealStart + index * 0.035,
          0.86 + index * 0.035,
        );
        const frontRadius = radius * rippleFront(local);
        front.style.clipPath =
          p >= 1
            ? "none"
            : `circle(${frontRadius.toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)`;
      });

      if (blurVeil.current && frame.transition.startedDuringScroll) {
        const blurIn = rippleFront(phase(p, 0.32, 0.42));
        const blurOut = 1 - rippleFront(phase(p, 0.5, 0.68));
        blurVeil.current.style.opacity = String(0.82 * blurIn * blurOut);
      }

      if (p >= 1) markEnd("ripple", frame.now);
    },
    Boolean(transition && !transition.reducedMotion),
  );

  useLayoutEffect(() => {
    const root = ripple.current;
    if (!root || !transition) return;

    root.style.setProperty("--ripple-x", `${transition.x}px`);
    root.style.setProperty("--ripple-y", `${transition.y}px`);
    root.style.opacity = transition.phase === "settling" ? "0" : "1";
    root.style.transition =
      transition.phase === "settling"
        ? `opacity ${RIPPLE_FADE_MS}ms ease-out`
        : "none";
  }, [transition]);

  const colors = transition ? RIPPLE_COLORS[transition.to] : null;

  return (
    <>
      {pathname === "/" ? <StoreHome /> : children}

      {transition && !transition.reducedMotion && colors && (
        <>
          {transition.startedDuringScroll && (
            <div
              ref={blurVeil}
              data-store-scroll-blur
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-[44] bg-white/[0.04] opacity-0 will-change-[opacity]"
              style={{
                backdropFilter: "blur(5px) saturate(0.92)",
                WebkitBackdropFilter: "blur(5px) saturate(0.92)",
                willChange: "opacity, backdrop-filter",
              }}
            />
          )}
          <div
            ref={ripple}
            data-store-ripple
            data-started-during-scroll={
              transition.startedDuringScroll ? "true" : "false"
            }
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[45] will-change-[opacity]"
          >
            {colors.map((color, index) => (
              <span
                key={color}
                ref={(node) => {
                  if (node) fronts.current[index] = node;
                }}
                className="absolute inset-0 will-change-[clip-path]"
                style={{
                  backgroundColor: color,
                  clipPath: `circle(0 at ${transition.x}px ${transition.y}px)`,
                }}
              />
            ))}
          </div>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-[60] cursor-wait"
          />
        </>
      )}
    </>
  );
}
