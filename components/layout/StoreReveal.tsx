"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  RIPPLE_FADE_MS,
  rippleFront,
  useStoreTransition,
  useStoreTransitionProgress,
} from "@/lib/store-transition";
import { clamp, phase } from "@/lib/store-transition-math";
import { StoreHome } from "./StoreHome";

const RIPPLE_COLORS = {
  green: {
    background:
      "radial-gradient(circle at var(--ripple-x) var(--ripple-y), #FFFFFF 0, #F0FAF3 8%, #F9F5ED 34%)",
    ring: "rgba(64,145,108,0.48)",
  },
  red: {
    background:
      "radial-gradient(circle at var(--ripple-x) var(--ripple-y), #FFFFFF 0, #FFF0F1 8%, #F6F8F5 34%)",
    ring: "rgba(226,55,68,0.44)",
  },
};

export function StoreReveal({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { transition, markEnd } = useStoreTransition();
  const ripple = useRef<HTMLDivElement>(null);
  const rings = useRef<HTMLSpanElement[]>([]);

  useStoreTransitionProgress(
    (frame) => {
      const root = ripple.current;
      if (!root || frame.transition.reducedMotion) return;

      const { width, height, p } = frame;
      const x = frame.transition.x;
      const y = frame.transition.y;
      const radius = Math.max(
        Math.hypot(x, y),
        Math.hypot(width - x, y),
        Math.hypot(x, height - y),
        Math.hypot(width - x, height - y),
      );
      const front = rippleFront(p);

      root.style.clipPath =
        p >= 1
          ? "none"
          : `circle(${(radius * front).toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)`;

      rings.current.forEach((ring, index) => {
        if (!ring) return;
        const local = phase(p, index * 0.055, 0.42 + index * 0.055);
        const eased = rippleFront(local);
        ring.style.opacity = String(
          clamp(Math.sin(local * Math.PI) * (0.5 - index * 0.1)),
        );
        ring.style.transform = `translate3d(-50%,-50%,0) scale(${(
          0.25 + eased * (2.25 + index * 0.32)
        ).toFixed(3)})`;
      });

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
          <div
            ref={ripple}
            data-store-ripple
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[35] will-change-[clip-path,opacity]"
            style={{
              background: colors.background,
              clipPath: `circle(0 at ${transition.x}px ${transition.y}px)`,
            }}
          >
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                ref={(node) => {
                  if (node) rings.current[index] = node;
                }}
                className="absolute h-16 w-16 rounded-full border opacity-0 will-change-transform"
                style={{
                  left: transition.x,
                  top: transition.y,
                  borderColor: colors.ring,
                  boxShadow: `0 0 12px ${colors.ring}`,
                  transform: "translate3d(-50%,-50%,0) scale(.25)",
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
