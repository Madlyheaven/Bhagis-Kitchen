"use client";

import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { Package, UtensilsCrossed } from "lucide-react";
import { type AppMode, useAppMode } from "@/lib/app-mode";
import {
  type StoreTransitionPoint,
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
const SPLASH_COLORS = { green: "#B7E4C7", red: "#FFB300" };
const MODES = ["red", "green"] as const;
const LABELS = { green: "Shelf Collection", red: "Pulavs & Curries" };
const SURFACE_POINTS = [0, 8, 16, 25, 33, 42, 50, 58, 67, 75, 84, 92, 100];

function getLiquidSurface(
  level: number,
  source: boolean,
  progress: number,
  direction: number,
  state: ReturnType<typeof liquidState>,
) {
  const baseline = (1 - level) * 100;
  const impactX = direction > 0 ? 12 : 88;
  const points = SURFACE_POINTS.map((x) => {
    const normalizedX = (x - 50) / 50;
    let offset: number;

    if (source) {
      const ripple =
        Math.sin((x / 100) * Math.PI * 2 + progress * Math.PI * 5) *
        state.sourceWave *
        1.25;
      const tilt = direction * state.sourceWave * 0.8 * normalizedX;
      offset = ripple + tilt;
    } else {
      const distance = Math.abs(x - impactX) / 100;
      const localTime = state.impactTime - distance * 0.24;
      const travellingWave =
        localTime > 0
          ? Math.sin(localTime * Math.PI * 6 - distance * Math.PI * 2.5) *
            Math.exp(-3.4 * localTime) *
            8.5
          : 0;
      const impactMound =
        -state.impactEnergy *
        15 *
        Math.exp(-Math.pow((x - impactX) / 18, 2));
      const tilt =
        direction * state.destinationTilt * 0.7 * normalizedX;
      offset = travellingWave + impactMound + tilt;
    }

    const y = Math.min(104, Math.max(-6, baseline + offset));
    return `${x}% ${y.toFixed(2)}%`;
  });

  return {
    baseline: Math.min(100, Math.max(0, baseline)),
    clipPath: `polygon(${points.join(",")},100% 100%,0 100%)`,
  };
}

type MotionElements = {
  buttons: HTMLButtonElement[];
  liquids: HTMLSpanElement[];
  labels: HTMLSpanElement[];
  surfaces: HTMLSpanElement[];
  drops: HTMLSpanElement[];
  splashes: HTMLSpanElement[][];
};

type InteractionStart = {
  mode: AppMode;
  id: number;
  x: number;
  y: number;
  at: number;
  moved?: boolean;
};

const TAP_MOVEMENT_TOLERANCE = 12;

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
  const pointer = useRef<InteractionStart | null>(null);
  const touch = useRef<InteractionStart | null>(null);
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
      splashes: MODES.map((storeMode) =>
        Array.from(
          root.querySelectorAll<HTMLSpanElement>(
            `[data-impact-splash="${storeMode}"]`,
          ),
        ),
      ),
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
        el.liquids[index].style.removeProperty("clip-path");
        el.labels[index].style.clipPath = active
          ? "inset(0)"
          : "inset(100% 0 0)";
        el.surfaces[index].style.removeProperty("top");
        el.surfaces[index].style.removeProperty("left");
        el.surfaces[index].style.removeProperty("transform");
      });
      el.drops.forEach((drop) => {
        drop.style.opacity = "0";
      });
      el.splashes.flat().forEach((splash) => {
        splash.style.opacity = "0";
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
      const surfaceWave = source
        ? state.sourceWave
        : state.destinationWave;
      const scaleY = source
        ? 1 - Math.abs(surfaceWave) * 0.002
        : state.destinationScaleY;
      const scaleX = source ? 1 : state.destinationScaleX;
      const kick = source ? 0 : state.destinationKick;
      const surface = getLiquidSurface(
        visibleLevel,
        source,
        p,
        direction,
        state,
      );

      button.style.background = "linear-gradient(to bottom,white,#F1F2EF)";
      button.style.transform = `translateY(${(-2 * visibleLevel + kick).toFixed(2)}px) scale(${scaleX.toFixed(4)},${scaleY.toFixed(4)})`;
      el.liquids[index].style.opacity = "1";
      el.liquids[index].style.transform = "translate3d(0,0,0)";
      el.liquids[index].style.clipPath = surface.clipPath;
      el.labels[index].style.clipPath = surface.clipPath;
      const surfaceTilt = source
        ? direction * surfaceWave * 0.7
        : direction * state.destinationTilt;
      el.surfaces[index].style.left = source
        ? direction > 0
          ? "38%"
          : "-2%"
        : direction > 0
          ? "-2%"
          : "38%";
      el.surfaces[index].style.top = `${Math.min(100, Math.max(0, surface.baseline - 1.5)).toFixed(2)}%`;
      el.surfaces[index].style.transform = `translate3d(0,${surfaceWave.toFixed(2)}px,0) rotate(${surfaceTilt.toFixed(2)}deg) scaleX(${(1 + state.impactEnergy * (source ? 0 : 0.12)).toFixed(3)})`;

      el.splashes[index].forEach((splash, splashIndex) => {
        if (source) {
          splash.style.opacity = "0";
          return;
        }
        const delay = splashIndex * 0.045;
        const splashTime = Math.min(
          1,
          Math.max(0, (state.impactTime - delay) / 0.54),
        );
        const splashArc = 4 * splashTime * (1 - splashTime);
        const spread =
          (splashIndex - 1) * (2 + splashTime * 9) -
          direction * (1 - splashTime) * 2;
        splash.style.left = direction > 0 ? "22%" : "78%";
        splash.style.top = `${surface.baseline.toFixed(2)}%`;
        splash.style.background = SPLASH_COLORS[current.to];
        splash.style.opacity = String(
          Math.sin(Math.PI * splashTime) * (0.9 - splashIndex * 0.12),
        );
        splash.style.transform = `translate3d(${spread.toFixed(2)}px,${(-splashArc * (11 + splashIndex * 2.2)).toFixed(2)}px,0) scale(${(0.75 + splashArc * 0.55).toFixed(2)})`;
      });
    });

    el.drops.forEach((drop, index) => {
      const stagger = index * 0.07;
      const travel = Math.min(
        1,
        Math.max(0, (state.flight - stagger) / (1 - stagger)),
      );
      const flight = 4 * travel * (1 - travel);
      const visible = Math.sin(Math.PI * travel);
      const x = direction * (-12 + travel * 24);
      const y = -flight * (7.5 + index * 1.8);
      const rotation = direction * (18 - travel * 36);
      drop.style.background = COLORS[current.from];
      drop.style.opacity = String(Math.max(0, visible));
      drop.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${rotation.toFixed(2)}deg) scale(${(0.76 + flight * 0.38).toFixed(2)},${(1.08 - flight * 0.2).toFixed(2)})`;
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
      el.liquids[index].style.transform = "translate3d(0,0,0)";
      el.liquids[index].style.removeProperty("clip-path");
      el.labels[index].style.clipPath =
        MODES[index] === mode ? "inset(0)" : "inset(100% 0 0)";
      el.surfaces[index].style.removeProperty("top");
      el.surfaces[index].style.removeProperty("left");
      el.surfaces[index].style.removeProperty("transform");
      el.splashes[index].forEach((splash) => {
        splash.style.opacity = "0";
        splash.style.removeProperty("transform");
      });
    });
    el.drops.forEach((drop) => {
      drop.style.opacity = "0";
      drop.style.removeProperty("transform");
    });
  }, [mode, preview, transition]);

  const activate = (
    to: AppMode,
    point: StoreTransitionPoint,
    target?: HTMLButtonElement,
  ) => {
    if (preview || transition || to === mode) return;
    pointer.current = null;
    touch.current = null;
    if (!startTransition(to, point)) return;
    target?.focus({ preventScroll: true });
    onSwitch?.();
  };

  const activateFromClick = (
    to: AppMode,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const point =
      event.detail === 0
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : pointer.current?.mode === to
          ? pointer.current
          : { x: event.clientX, y: event.clientY };

    activate(to, point, event.currentTarget);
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
          className={`relative mx-auto grid h-[52px] w-full grid-cols-[minmax(0,1fr)_14px_minmax(0,1fr)] rounded-[18px] border border-white/90 bg-[#E7E8E5] p-1 shadow-[0_8px_18px_rgba(31,39,33,0.18),0_2px_4px_rgba(31,39,33,0.14),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(28,34,29,0.10)] ${
            !preview && transition ? "z-50" : ""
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
                        const point = {
                          mode: storeMode,
                          id: event.pointerId,
                          x: event.clientX,
                          y: event.clientY,
                          at: performance.now(),
                        };
                        pointer.current = point;
                        warm(storeMode);
                      }
                }
                onPointerUp={
                  preview
                    ? undefined
                    : (event) => {
                        if (event.pointerType === "mouse") return;
                        const start = pointer.current;
                        pointer.current = null;
                        if (
                          !start ||
                          start.mode !== storeMode ||
                          start.id !== event.pointerId ||
                          Math.hypot(
                            event.clientX - start.x,
                            event.clientY - start.y,
                          ) > TAP_MOVEMENT_TOLERANCE
                        ) {
                          return;
                        }

                        // Mobile browsers can suppress `click` when a tap stops
                        // kinetic scrolling. Pointer-up still confirms a real tap
                        // without turning a drag that begins here into a switch.
                        activate(storeMode, {
                          x: start.x,
                          y: start.y,
                          interactionStartedAt: start.at,
                        });
                      }
                }
                onPointerCancel={
                  preview
                    ? undefined
                    : () => {
                        pointer.current = null;
                      }
                }
                onTouchStart={
                  preview
                    ? undefined
                    : (event) => {
                        if (event.touches.length !== 1) {
                          touch.current = null;
                          return;
                        }
                        const contact = event.touches[0];
                        touch.current = {
                          mode: storeMode,
                          id: contact.identifier,
                          x: contact.clientX,
                          y: contact.clientY,
                          at: performance.now(),
                          moved: false,
                        };
                        warm(storeMode);
                      }
                }
                onTouchMove={
                  preview
                    ? undefined
                    : (event) => {
                        const start = touch.current;
                        if (!start || start.mode !== storeMode) return;
                        const contact = Array.from(event.touches).find(
                          (candidate) => candidate.identifier === start.id,
                        );
                        if (
                          !contact ||
                          Math.hypot(
                            contact.clientX - start.x,
                            contact.clientY - start.y,
                          ) > TAP_MOVEMENT_TOLERANCE
                        ) {
                          start.moved = true;
                        }
                      }
                }
                onTouchEnd={
                  preview
                    ? undefined
                    : (event) => {
                        const start = touch.current;
                        touch.current = null;
                        if (
                          !start ||
                          start.mode !== storeMode ||
                          start.moved
                        ) {
                          return;
                        }
                        const contact = Array.from(event.changedTouches).find(
                          (candidate) => candidate.identifier === start.id,
                        );
                        if (
                          !contact ||
                          Math.hypot(
                            contact.clientX - start.x,
                            contact.clientY - start.y,
                          ) > TAP_MOVEMENT_TOLERANCE
                        ) {
                          return;
                        }

                        // Touch-end is the fallback for iOS/Android momentum
                        // scrolling paths that cancel pointer-up and suppress click.
                        activate(storeMode, {
                          x: start.x,
                          y: start.y,
                          interactionStartedAt: start.at,
                        });
                      }
                }
                onTouchCancel={
                  preview
                    ? undefined
                    : () => {
                        touch.current = null;
                      }
                }
                onClick={
                  preview
                    ? undefined
                    : (event) => activateFromClick(storeMode, event)
                }
                className={`relative min-w-0 touch-manipulation overflow-hidden rounded-[14px] border text-[11px] font-extrabold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B4332] sm:text-xs ${
                  index === 0 ? "col-start-1" : "col-start-3"
                } ${active ? ACTIVE[storeMode] : EMPTY}`}
              >
                <span
                  data-liquid
                  aria-hidden="true"
                  style={{
                    background: GRADIENTS[storeMode],
                    clipPath:
                      "polygon(0 100%,100% 100%,100% 100%,0 100%)",
                  }}
                  className="pointer-events-none absolute -inset-px rounded-[14px] opacity-0 [will-change:clip-path]"
                >
                  <span
                    data-liquid-surface
                    className="absolute left-0 top-full z-10 h-3 w-[64%] rounded-[50%] border-t border-white/75 bg-white/15 will-change-transform"
                  />
                </span>
                {[0, 1, 2].map((splashIndex) => (
                  <span
                    key={splashIndex}
                    data-impact-splash={storeMode}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-full z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50 opacity-0 shadow-[inset_1px_1px_1px_rgba(255,255,255,0.75),0_1px_2px_rgba(0,0,0,0.16)] will-change-transform"
                  />
                ))}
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
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[58%_42%_62%_38%] opacity-0 shadow-[inset_1px_1px_1px_rgba(255,255,255,0.7),0_1px_2px_rgba(0,0,0,0.18)] will-change-transform ${index === 0 ? "h-3 w-2.5" : "h-1.5 w-1.5"}`}
              />
            ))}
          </span>
        </nav>
      </div>
    </div>
  );
}
