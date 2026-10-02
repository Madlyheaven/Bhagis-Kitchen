"use client";

import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { Package, UtensilsCrossed } from "lucide-react";
import { type AppMode, useAppMode } from "@/lib/app-mode";
import {
  useStoreTransition,
  useStoreTransitionProgress,
} from "@/lib/store-transition";
import { liquidState } from "@/lib/store-transition-math";

const EMPTY =
  "border-white/80 bg-gradient-to-b from-white to-[#F1F2EF] text-[#4D554F] shadow-[0_2px_3px_rgba(31,39,33,0.13),inset_0_1px_1px_white]";
const ACTIVE = {
  green:
    "z-10 -translate-y-0.5 border-[#5E9F7D] bg-[#40916c] bg-gradient-to-b from-[#55A781] via-[#40916c] to-[#286B4B] text-white shadow-[0_6px_10px_rgba(27,67,50,0.38),0_2px_3px_rgba(27,67,50,0.28),inset_0_1px_1px_rgba(255,255,255,0.50),inset_0_-2px_2px_rgba(8,37,24,0.35)]",
  red: "z-10 -translate-y-0.5 border-[#F05C67] bg-[#d32f2f] bg-gradient-to-b from-[#F5535B] via-[#d32f2f] to-[#A82020] text-white shadow-[0_6px_10px_rgba(211,47,47,0.38),0_2px_3px_rgba(185,31,43,0.25),inset_0_1px_1px_rgba(255,255,255,0.52),inset_0_-2px_2px_rgba(121,17,25,0.32)]",
};
const GRADIENTS = {
  green: "linear-gradient(to bottom,#55A781,#40916c,#286B4B)",
  red: "linear-gradient(to bottom,#F5535B,#d32f2f,#A82020)",
};
const COLORS = { green: "#40916c", red: "#d32f2f" };
const MODES = ["red", "green"] as const;
const LABELS = { green: "Shelf Collection", red: "Pulavs & Curries" };

type MotionElements = {
  buttons: HTMLButtonElement[];
  liquids: HTMLSpanElement[];
  labels: HTMLSpanElement[];
  surfaces: HTMLSpanElement[];
  drops: HTMLSpanElement[];
};

export function StoreSwitch({
  preview = false,
  onSwitch,
}: {
  preview?: boolean;
  onSwitch?: () => void;
}) {
  const { mode } = useAppMode();
  const { transition, startTransition, warm, markEnd } = useStoreTransition();
  const finalMode =
    !preview &&
    transition &&
    (transition.phase === "committing" || transition.phase === "settling")
      ? transition.to
      : mode;
  const nav = useRef<HTMLElement>(null);
  const pointer = useRef<{ mode: AppMode; x: number; y: number } | null>(null);
  const elements = useRef<MotionElements | null>(null);

  useLayoutEffect(() => {
    if (preview || !nav.current) return;
    const root = nav.current;
    elements.current = {
      buttons: Array.from(root.querySelectorAll("[data-store-button]")),
      liquids: Array.from(root.querySelectorAll("[data-liquid]")),
      labels: Array.from(root.querySelectorAll("[data-white-label]")),
      surfaces: Array.from(root.querySelectorAll("[data-liquid-surface]")),
      drops: Array.from(root.querySelectorAll("[data-transfer-drop]")),
    };
    return () => {
      elements.current = null;
    };
  }, [preview]);

  useStoreTransitionProgress((frame) => {
    const el = elements.current;
    if (!el) return;

    const { p, transition: current } = frame;
    if (current.reducedMotion || p >= 1) {
      el.buttons.forEach((button, index) => {
        const active = MODES[index] === current.to;
        button.style.background = active
          ? GRADIENTS[MODES[index]]
          : "linear-gradient(to bottom,white,#F1F2EF)";
        button.style.transform = active ? "translateY(-2px)" : "none";
        el.liquids[index].style.opacity = "0";
        el.labels[index].style.clipPath = active
          ? "inset(0)"
          : "inset(100% 0 0)";
      });
      el.drops.forEach((drop) => {
        drop.style.opacity = "0";
      });
      markEnd("liquid", frame.now);
      return;
    }

    const state = liquidState(p);
    const sourceIndex = MODES.indexOf(current.from);
    const destinationIndex = MODES.indexOf(current.to);
    const direction = destinationIndex > sourceIndex ? 1 : -1;

    el.buttons.forEach((button, index) => {
      const source = MODES[index] === current.from;
      const level = source ? state.source : state.destination;
      const visibleLevel = Math.min(1, Math.max(0, level));
      const translate = (1 - visibleLevel) * 108;
      const surfaceWave = source
        ? state.sourceWave
        : state.destinationWave;
      const scaleY = source
        ? 1 - Math.abs(surfaceWave) * 0.002
        : state.destinationScale;

      button.style.background = "linear-gradient(to bottom,white,#F1F2EF)";
      button.style.transform = `translateY(${-2 * visibleLevel}px) scaleY(${scaleY.toFixed(4)})`;
      el.liquids[index].style.opacity = "1";
      el.liquids[index].style.transform =
        `translate3d(0,${translate.toFixed(2)}%,0)`;
      el.labels[index].style.clipPath = `inset(${translate.toFixed(2)}% 0 0)`;
      el.surfaces[index].style.transform = `translate3d(0,${surfaceWave.toFixed(2)}px,0) rotate(${(direction * surfaceWave * 0.55).toFixed(2)}deg)`;
    });

    el.drops.forEach((drop, index) => {
      const stagger = index * 0.07;
      const travel = Math.min(1, Math.max(0, (state.flow - stagger) / 0.72));
      const flight = 4 * travel * (1 - travel);
      const visible = state.stream * flight;
      const x = direction * (-10 + travel * 20);
      const y = -flight * (3.5 + index * 1.2);
      drop.style.background =
        travel < 0.7 ? COLORS[current.from] : COLORS[current.to];
      drop.style.opacity = String(Math.max(0, visible));
      drop.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(
        0.72 + flight * 0.3
      ).toFixed(2)})`;
    });
  }, !preview);

  useLayoutEffect(() => {
    if (preview || transition) return;
    const el = elements.current;
    if (!el) return;
    el.buttons.forEach((button, index) => {
      button.style.removeProperty("background");
      button.style.removeProperty("transform");
      el.liquids[index].style.opacity = "0";
      el.liquids[index].style.transform = "translate3d(0,108%,0)";
      el.labels[index].style.clipPath =
        MODES[index] === mode ? "inset(0)" : "inset(100% 0 0)";
      el.surfaces[index].style.removeProperty("transform");
    });
    el.drops.forEach((drop) => {
      drop.style.opacity = "0";
      drop.style.removeProperty("transform");
    });
  }, [mode, preview, transition]);

  const activate = (to: AppMode, event: MouseEvent<HTMLButtonElement>) => {
    if (preview || transition || to === mode) return;
    event.currentTarget.focus({ preventScroll: true });
    const rect = event.currentTarget.getBoundingClientRect();
    const point =
      event.detail === 0
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : pointer.current?.mode === to
          ? pointer.current
          : { x: event.clientX, y: event.clientY };
    pointer.current = null;
    if (startTransition(to, point)) onSwitch?.();
  };

  return (
    <div
      data-store-switch-slot={preview ? "preview" : "live"}
      className="relative h-[69px]"
    >
      <div className="relative border-b border-black/[0.06] bg-gradient-to-b from-white via-[#FAFAF8] to-[#F3F2EE] px-3 py-2">
        <nav
          ref={nav}
          aria-label="Choose a Bhagi's Kitchen store"
          aria-busy={!preview && Boolean(transition)}
          className={`relative mx-auto grid h-[52px] w-full grid-cols-[minmax(0,1fr)_14px_minmax(0,1fr)] rounded-[18px] border p-1 ${
            !preview && transition
              ? "z-50 border-transparent bg-transparent shadow-none"
              : "border-white/90 bg-[#E7E8E5] shadow-[0_8px_18px_rgba(31,39,33,0.18),0_2px_4px_rgba(31,39,33,0.14),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(28,34,29,0.10)]"
          }`}
        >
          {MODES.map((storeMode, index) => {
            const active = finalMode === storeMode;
            const Icon = storeMode === "green" ? Package : UtensilsCrossed;
            const label = (
              <>
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
                <span>{LABELS[storeMode]}</span>
              </>
            );

            return (
              <button
                key={storeMode}
                data-store-button={storeMode}
                data-tank={storeMode}
                type="button"
                aria-current={active ? "page" : undefined}
                aria-disabled={preview || Boolean(transition)}
                tabIndex={preview ? -1 : 0}
                onPointerEnter={preview ? undefined : () => warm(storeMode)}
                onFocus={preview ? undefined : () => warm(storeMode)}
                onPointerDown={
                  preview
                    ? undefined
                    : (event) => {
                        pointer.current = {
                          mode: storeMode,
                          x: event.clientX,
                          y: event.clientY,
                        };
                        warm(storeMode);
                      }
                }
                onPointerCancel={
                  preview
                    ? undefined
                    : () => {
                        pointer.current = null;
                      }
                }
                onClick={
                  preview ? undefined : (event) => activate(storeMode, event)
                }
                className={`relative min-w-0 overflow-hidden rounded-[14px] border text-[11px] font-extrabold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B4332] sm:text-xs ${
                  index === 0 ? "col-start-1" : "col-start-3"
                } ${active ? ACTIVE[storeMode] : EMPTY}`}
              >
                <span
                  data-liquid
                  aria-hidden="true"
                  style={{
                    background: GRADIENTS[storeMode],
                    transform: "translate3d(0,108%,0)",
                  }}
                  className="pointer-events-none absolute -inset-x-px -top-px h-[108%] rounded-[14px] opacity-0 will-change-transform"
                >
                  <span
                    data-liquid-surface
                    className="absolute -top-1 left-[-8%] h-3 w-[116%] rounded-[50%] border-t border-white/55 bg-white/10"
                  />
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1.5 top-1 h-[42%] rounded-[10px] bg-gradient-to-b from-white/55 to-white/5 opacity-60"
                />
                <span className="relative flex h-full items-center justify-center gap-1 px-1 text-[#4D554F]">
                  {label}
                </span>
                <span
                  data-white-label
                  aria-hidden="true"
                  style={{ clipPath: active ? "inset(0)" : "inset(100% 0 0)" }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1 px-1 text-white"
                >
                  {label}
                </span>
              </button>
            );
          })}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2"
          >
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                data-transfer-drop
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-[55%_45%_60%_40%] opacity-0 shadow-[inset_1px_1px_1px_rgba(255,255,255,0.55)] will-change-transform"
              />
            ))}
          </span>
        </nav>
      </div>
    </div>
  );
}
