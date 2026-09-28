"use client";

import { useId, useLayoutEffect, useRef, type MouseEvent } from "react";
import { Package, UtensilsCrossed } from "lucide-react";
import { type AppMode, useAppMode } from "@/lib/app-mode";
import {
  rippleFront,
  useStoreTransition,
  useStoreTransitionProgress,
} from "@/lib/store-transition";
import {
  clamp,
  liquidColor,
  liquidState,
  phase,
  wavePath,
} from "@/lib/store-transition-math";

const EMPTY =
  "border-white/80 bg-gradient-to-b from-white to-[#F1F2EF] text-[#4D554F] shadow-[0_2px_3px_rgba(31,39,33,0.13),inset_0_1px_1px_white]";
const ACTIVE = {
  green:
    "z-10 -translate-y-0.5 border-[#5E9F7D] bg-[#40916c] bg-gradient-to-b from-[#55A781] via-[#40916c] to-[#286B4B] text-white shadow-[0_6px_10px_rgba(27,67,50,0.38),0_2px_3px_rgba(27,67,50,0.28),inset_0_1px_1px_rgba(255,255,255,0.50),inset_0_-2px_2px_rgba(8,37,24,0.35)]",
  red: "z-10 -translate-y-0.5 border-[#F05C67] bg-[#d32f2f] bg-gradient-to-b from-[#F5535B] via-[#d32f2f] to-[#A82020] text-white shadow-[0_6px_10px_rgba(211,47,47,0.38),0_2px_3px_rgba(185,31,43,0.25),inset_0_1px_1px_rgba(255,255,255,0.52),inset_0_-2px_2px_rgba(121,17,25,0.32)]",
};
const MODES = ["green", "red"] as const;
const LABELS = { green: "Shelf Collection", red: "Ready to Eat" };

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
    ["committing", "settling"].includes(transition.phase)
      ? transition.to
      : mode;
  const id = useId().replace(/:/g, "");
  const strip = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const pointer = useRef<{ mode: AppMode; x: number; y: number } | null>(null);
  const geometry = useRef({ width: 400, tankWidth: 180, tankHeight: 42 });
  const elements = useRef<{
    buttons: HTMLButtonElement[];
    svgs: SVGSVGElement[];
    waves: SVGPathElement[];
    backs: SVGPathElement[];
    highlights: SVGPathElement[];
    whites: HTMLSpanElement[];
    stops: SVGStopElement[][];
    wheel: SVGGElement | null;
    aperture: SVGRectElement | null;
    stream: SVGGElement | null;
    drops: SVGCircleElement[];
    blur: SVGFEGaussianBlurElement | null;
  } | null>(null);

  useLayoutEffect(() => {
    if (preview || !nav.current) return;
    const root = nav.current;
    elements.current = {
      buttons: Array.from(
        root.querySelectorAll<HTMLButtonElement>("[data-tank]"),
      ),
      svgs: Array.from(
        root.querySelectorAll<SVGSVGElement>("[data-tank-liquid]"),
      ),
      waves: Array.from(root.querySelectorAll<SVGPathElement>("[data-wave]")),
      backs: Array.from(
        root.querySelectorAll<SVGPathElement>("[data-wave-back]"),
      ),
      highlights: Array.from(
        root.querySelectorAll<SVGPathElement>("[data-meniscus]"),
      ),
      whites: Array.from(
        root.querySelectorAll<HTMLSpanElement>("[data-white-label]"),
      ),
      stops: MODES.map((m) =>
        Array.from(
          root.querySelectorAll<SVGStopElement>(`[data-gradient='${m}'] stop`),
        ),
      ),
      stream: root.querySelector("[data-stream]"),
      drops: Array.from(root.querySelectorAll("[data-drop]")),
      blur: root.querySelector("feGaussianBlur"),
    };
    const measure = () => {
      const rect = root.getBoundingClientRect();
      const tank = elements.current?.buttons[0].getBoundingClientRect();
      if (tank)
        geometry.current = {
          width: rect.width,
          tankWidth: tank.width,
          tankHeight: tank.height,
        };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => {
      observer.disconnect();
      elements.current = null;
    };
  }, [preview]);

  useStoreTransitionProgress((frame) => {
    const el = elements.current;
    if (!el || !strip.current) return;
    const { p, transition: current } = frame;
    el.buttons.forEach((button) => {
      button.style.translate = "none";
    });
    const offset = (frame.strip.targetTop - frame.strip.top) * rippleFront(p);
    strip.current.style.transform = frame.committed
      ? ""
      : `translateY(${offset}px)`;
    if (current.reducedMotion || p === 1) {
      el.buttons.forEach((button, i) => {
        const active = MODES[i] === current.to;
        button.style.background = active
          ? MODES[i] === "green"
            ? "linear-gradient(to bottom,#55A781,#40916c,#286B4B)"
            : "linear-gradient(to bottom,#F5535B,#d32f2f,#A82020)"
          : "linear-gradient(to bottom,white,#F1F2EF)";
        button.style.transform = active ? "translateY(-2px)" : "none";
        el.svgs[i].style.opacity = "0";
        el.whites[i].style.clipPath = active ? "inset(0)" : "inset(100% 0 0)";
      });
      el.stream?.setAttribute("opacity", "0");
      el.wheel?.setAttribute("transform", "rotate(0 10 12)");
      el.aperture?.setAttribute("width", "1");
      if (p === 1) markEnd("liquid", frame.now);
      return;
    }
    const state = liquidState(p);
    const { tankWidth: w, tankHeight: h } = geometry.current;
    el.buttons.forEach((button, i) => {
      const source = MODES[i] === current.from;
      const level = source ? state.source : state.destination;
      const sign = current.direction === "right" ? 1 : -1;
      const wave = wavePath(w, h, level, state.wave, p * 19, sign);
      const back = wavePath(w, h, level, state.wave * 0.6, p * 19 + 1.4, sign);
      el.svgs[i].setAttribute("viewBox", `0 0 ${w} ${h}`);
      el.svgs[i].style.opacity = "1";
      el.waves[i].setAttribute("d", wave.fill);
      el.backs[i].setAttribute("d", back.fill);
      el.highlights[i].setAttribute("d", wave.surface);
      el.whites[i].style.clipPath = `path('${wave.fill} ${back.fill}')`;
      button.style.background = "linear-gradient(to bottom,white,#F1F2EF)";
      button.style.transformOrigin = "center bottom";
      button.style.transform = `translateY(${source ? state.sourceY : state.destinationY}px) scaleY(${source ? state.sourceScale : state.destinationScale})`;
      const blend = source ? 0 : phase(p, 0.18, 0.85);
      const color = liquidColor(current.from, blend);
      el.stops[i].forEach((stop, j) => {
        // The source keeps its own gradient; the destination passes through warm amber.
        const end =
          MODES[i] === "green"
            ? ["#55A781", "#40916c", "#286B4B"]
            : ["#F5535B", "#d32f2f", "#A82020"];
        stop.setAttribute("stop-color", source || blend === 1 ? end[j] : color);
      });
    });
    el.stream?.setAttribute("opacity", String(Math.max(0, state.stream)));
    el.stream?.setAttribute(
      "fill",
      liquidColor(current.from, phase(p, 0.12, 0.85)),
    );
    el.blur?.setAttribute("stdDeviation", frame.lowQuality ? "1.5" : "3");
    el.drops.forEach((drop, i) => {
      const travel = (p * 3 + i / 5) % 1;
      const x =
        current.direction === "right" ? 2 + travel * 48 : 50 - travel * 48;
      drop.setAttribute("cx", String(x));
      drop.setAttribute(
        "cy",
        String(8 - Math.sin(travel * Math.PI) * (3 + (i % 2))),
      );
      drop.setAttribute(
        "r",
        String(1.5 + clamp(state.stream) * (i % 2 ? 0.7 : 1.2)),
      );
    });
  }, !preview);

  useLayoutEffect(() => {
    if (preview || transition) return;
    strip.current?.style.removeProperty("transform");
    const el = elements.current;
    el?.buttons.forEach((button, i) => {
      button.style.removeProperty("background");
      button.style.removeProperty("transform");
      button.style.removeProperty("translate");
      el.whites[i].style.clipPath =
        MODES[i] === mode ? "inset(0)" : "inset(100% 0 0)";
      el.svgs[i].style.opacity = "0";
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
      className="h-[69px]"
    >
      <div
        ref={strip}
        className="relative border-b border-black/[0.06] bg-gradient-to-b from-white via-[#FAFAF8] to-[#F3F2EE] px-3 py-2"
      >
        <nav
          ref={nav}
          aria-label="Choose a Bhagi's Kitchen store"
          aria-busy={!preview && Boolean(transition)}
          className="relative mx-auto grid h-[52px] w-full max-w-[28rem] grid-cols-[minmax(0,1fr)_18px_minmax(0,1fr)] rounded-[18px] border border-white/90 bg-[#E7E8E5] p-1 shadow-[0_8px_18px_rgba(31,39,33,0.18),0_2px_4px_rgba(31,39,33,0.14),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(28,34,29,0.10)]"
        >
          {MODES.map((tankMode, i) => {
            const active = finalMode === tankMode;
            const Icon = tankMode === "green" ? Package : UtensilsCrossed;
            const gradient =
              tankMode === "green"
                ? ["#55A781", "#40916c", "#286B4B"]
                : ["#F5535B", "#d32f2f", "#A82020"];
            const label = (
              <>
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
                <span>{LABELS[tankMode]}</span>
              </>
            );
            return (
              <button
                key={tankMode}
                data-tank={tankMode}
                type="button"
                aria-current={active ? "page" : undefined}
                aria-disabled={preview || Boolean(transition)}
                tabIndex={preview ? -1 : 0}
                onPointerEnter={preview ? undefined : () => warm(tankMode)}
                onFocus={preview ? undefined : () => warm(tankMode)}
                onPointerDown={
                  preview
                    ? undefined
                    : (event) => {
                        pointer.current = {
                          mode: tankMode,
                          x: event.clientX,
                          y: event.clientY,
                        };
                        warm(tankMode);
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
                  preview ? undefined : (event) => activate(tankMode, event)
                }
                className={`relative min-w-0 rounded-[14px] border text-[11px] font-extrabold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B4332] sm:text-xs ${i === 0 ? "col-start-1" : "col-start-3"} ${active ? ACTIVE[tankMode] : EMPTY}`}
              >
                <svg
                  data-tank-liquid
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden rounded-[14px] opacity-0"
                  preserveAspectRatio="none"
                  viewBox="0 0 200 42"
                >
                  <defs>
                    <linearGradient
                      id={`${id}-${tankMode}`}
                      data-gradient={tankMode}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      {gradient.map((color, j) => (
                        <stop key={color} offset={j / 2} stopColor={color} />
                      ))}
                    </linearGradient>
                  </defs>
                  <path
                    data-wave-back
                    fill={`url(#${id}-${tankMode})`}
                    opacity="0.45"
                  />
                  <path data-wave fill={`url(#${id}-${tankMode})`} />
                  <path
                    data-meniscus
                    fill="none"
                    stroke="white"
                    strokeOpacity="0.4"
                    strokeWidth="1"
                  />
                </svg>
                <span
                  className="pointer-events-none absolute inset-x-1.5 top-1 h-[42%] rounded-[10px] bg-gradient-to-b from-white/55 to-white/5 opacity-60"
                  aria-hidden="true"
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
          <svg
            aria-hidden="true"
            className="hidden pointer-events-none absolute left-1/2 top-1 h-6 w-5 -translate-x-1/2"
            viewBox="0 0 20 24"
          >
            <defs>
              <linearGradient id={`${id}-steel`} x2="0" y2="1">
                <stop stopColor="#DDE0DC" />
                <stop offset="1" stopColor="#B9BEB8" />
              </linearGradient>
            </defs>
            <rect
              x="3"
              y="1"
              width="14"
              height="22"
              rx="7"
              fill={`url(#${id}-steel)`}
              stroke="#A1A9A0"
            />
          </svg>
          <svg
            aria-hidden="true"
            className="hidden pointer-events-none absolute bottom-1 left-1/2 z-20 h-4 w-[52px] -translate-x-1/2 overflow-visible"
            viewBox="0 0 52 16"
          >
            <defs>
              <filter
                id={`${id}-goo`}
                x="-10%"
                y="-40%"
                width="120%"
                height="160%"
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur stdDeviation="3" />
                <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
              </filter>
            </defs>
            <rect
              x="0"
              y="5"
              width="52"
              height="6"
              rx="3"
              fill="#BFC5BD"
              stroke="white"
              strokeOpacity="0.7"
            />
            <g data-stream opacity="0" filter={`url(#${id}-goo)`}>
              <rect x="0" y="7" width="52" height="3" rx="1.5" />
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} data-drop cx={i * 10} cy="8" r="2" />
              ))}
            </g>
          </svg>
        </nav>
      </div>
    </div>
  );
}
