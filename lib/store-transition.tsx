"use client";

import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect,
  useRef, useState, type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { type AppMode, useAppMode } from "@/lib/app-mode";

export const TRANSITION_MS = 1600;
export const STORE_TRANSITION_DURATION = TRANSITION_MS / 1000;
export const TRANSITION_TUNING = {
  armingMaxMs: 250,
  warmIdleMs: 5000,
  watchdogExtraMs: 500,
  reducedMotionMs: 120,
  bandThickness: 0.22,
  flashMs: 90,
  maxFlashArea: 0.045,
  slowFrameMs: 24,
  qualitySampleMs: 200,
  lowQualityCellScale: 1.5,
  stripShadowPadding: 8,
} as const;

export type TransitionPhase = "arming" | "running" | "committing" | "settling";
export type StripRect = { top: number; height: number; targetTop: number };
export type StoreTransition = {
  id: number; from: AppMode; to: AppMode; x: number; y: number;
  direction: "left" | "right"; phase: TransitionPhase; reducedMotion: boolean;
};
export type TransitionFrame = {
  transition: StoreTransition; p: number; now: number; t0: number;
  width: number; height: number; strip: StripRect;
  lowQuality: boolean; committed: boolean;
};
type FrameListener = (frame: TransitionFrame) => void;
type ContextValue = {
  transition: StoreTransition | null;
  warmMode: AppMode | null;
  startTransition: (to: AppMode, point: { x: number; y: number }) => boolean;
  completeReveal: () => void;
  warm: (to: AppMode) => void;
  previewReady: (mode: AppMode) => void;
  subscribe: (listener: FrameListener) => () => void;
  markEnd: (part: "liquid" | "ripple", now: number) => void;
};
const Context = createContext<ContextValue | null>(null);
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const rippleFront = (p: number) => (1 - Math.cos(Math.PI * clamp01(p))) / 2;

function createRuntime() {
  return {
    current: null as StoreTransition | null,
    frame: null as TransitionFrame | null,
    listeners: new Set<FrameListener>(),
    ready: new Set<AppMode>(),
    raf: 0, armRaf: 0, armTimer: 0, safetyTimer: 0, warmTimer: 0,
    sequence: 0, t0: 0, lastTime: 0, sum: 0, count: 0, sampled: false,
    width: 0, height: 0, strip: { top: 0, height: 68, targetTop: 36 },
    unlock: null as (() => void) | null,
    begin: null as (() => void) | null,
    finish: null as (() => void) | null,
    focused: null as HTMLElement | null,
    debug: false,
    marks: {} as Record<string, number>,
    jsMs: 0, jsMaxMs: 0, jsFrames: 0,
  };
}

function lockScroll() {
  const body = document.body;
  const html = document.documentElement;
  const saved = { overflow: body.style.overflow, padding: body.style.paddingRight, html: html.style.overflow };
  const gap = window.innerWidth - html.clientWidth;
  const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
  body.style.overflow = "hidden";
  if (gap > 0) body.style.paddingRight = `${padding + gap}px`;
  html.style.overflow = "hidden";
  const prevent = (event: Event) => event.preventDefault();
  const preventKeys = (event: KeyboardEvent) => {
    if (["Tab", " ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) event.preventDefault();
  };
  window.addEventListener("wheel", prevent, { passive: false });
  window.addEventListener("touchmove", prevent, { passive: false });
  window.addEventListener("keydown", preventKeys, true);
  return () => {
    body.style.overflow = saved.overflow;
    body.style.paddingRight = saved.padding;
    html.style.overflow = saved.html;
    window.removeEventListener("wheel", prevent);
    window.removeEventListener("touchmove", prevent);
    window.removeEventListener("keydown", preventKeys, true);
  };
}

export function StoreTransitionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, setMode } = useAppMode();
  const [transition, setTransition] = useState<StoreTransition | null>(null);
  const [warmMode, setWarmMode] = useState<AppMode | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [runtime] = useState(createRuntime);

  const measure = useCallback((target?: AppMode) => {
    runtime.width = window.innerWidth;
    runtime.height = window.innerHeight;
    const slot = document.querySelector<HTMLElement>("[data-store-switch-slot='live']");
    const rect = slot?.getBoundingClientRect();
    const banner = document.querySelector<HTMLElement>("[data-store-announcement='live']");
    const bannerContent = banner ? banner.offsetHeight - parseFloat(getComputedStyle(banner).borderBottomWidth || "0") : 36;
    if (rect) runtime.strip = { top: rect.top, height: rect.height, targetTop: bannerContent + ((target ?? runtime.current?.to) === "red" ? 1 : 0) };
    if (runtime.current) {
      runtime.current.x = Math.max(0, Math.min(runtime.width, runtime.current.x));
      runtime.current.y = Math.max(0, Math.min(runtime.height, runtime.current.y));
    }
  }, [runtime]);

  const publish = useCallback((p: number, now: number, committed = false) => {
    if (!runtime.current) return;
    const frame: TransitionFrame = {
      transition: runtime.current, p, now, t0: runtime.t0,
      width: runtime.width, height: runtime.height, strip: runtime.strip,
      lowQuality: runtime.frame?.lowQuality ?? false, committed,
    };
    runtime.frame = frame;
    const before = performance.now();
    runtime.listeners.forEach((listener) => listener(frame));
    const cost = performance.now() - before;
    runtime.jsMs += cost;
    runtime.jsMaxMs = Math.max(runtime.jsMaxMs, cost);
    runtime.jsFrames++;
  }, [runtime]);

  const commit = useCallback(() => {
    const current = runtime.current;
    if (!current || current.phase === "committing" || current.phase === "settling") return;
    window.cancelAnimationFrame(runtime.raf);
    window.cancelAnimationFrame(runtime.armRaf);
    window.clearTimeout(runtime.armTimer);
    window.clearTimeout(runtime.safetyTimer);
    const now = performance.now();
    publish(1, now);
    runtime.current = { ...current, phase: "committing" };
    // The final SVG/canvas writes and the mode commit share this browser frame.
    flushSync(() => {
      setTransition(runtime.current);
      setMode(current.to);
      if (pathname !== "/") router.push("/", { scroll: true });
    });
    runtime.unlock?.();
    runtime.unlock = null;
    window.scrollTo({ top: 0, behavior: "instant" });
    publish(1, now, true);
    runtime.marks.commit = now;
    if (runtime.debug) console.info("[store-transition]", { ...runtime.marks, elapsed: now - runtime.t0, to: current.to, jsAverageMs: runtime.jsMs / runtime.jsFrames, jsMaxMs: runtime.jsMaxMs, lowQuality: runtime.frame?.lowQuality });
    runtime.current = { ...current, phase: "settling" };
    setTransition(runtime.current);
  }, [pathname, publish, router, runtime, setMode]);

  const warm = useCallback((to: AppMode) => {
    if (runtime.current || to === mode) return;
    window.clearTimeout(runtime.warmTimer);
    setWarmMode(to);
    runtime.warmTimer = window.setTimeout(() => {
      if (!runtime.current) {
        runtime.ready.delete(to);
        setWarmMode(null);
      }
    }, TRANSITION_TUNING.warmIdleMs);
  }, [mode, runtime]);

  const startTransition = useCallback((to: AppMode, point: { x: number; y: number }) => {
    if (runtime.current || to === mode) return false;
    window.clearTimeout(runtime.warmTimer);
    runtime.unlock = lockScroll();
    runtime.focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    measure(to);
    const current: StoreTransition = {
      id: ++runtime.sequence, from: mode, to,
      x: Math.max(0, Math.min(runtime.width, point.x)),
      y: Math.max(0, Math.min(runtime.height, point.y)),
      direction: to === "red" ? "right" : "left", phase: "arming",
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    };
    runtime.current = current;
    runtime.frame = null;
    runtime.sampled = false;
    runtime.sum = 0;
    runtime.count = 0;
    runtime.debug = process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).has("debugTransition");
    runtime.marks = {};
    runtime.jsMs = runtime.jsMaxMs = runtime.jsFrames = 0;
    document.documentElement.dataset.storeTransitionActive = "";
    router.prefetch("/");
    setWarmMode(to);
    setTransition(current);
    runtime.finish = commit;
    runtime.begin = () => {
      if (runtime.current?.phase !== "arming") return;
      window.clearTimeout(runtime.armTimer);
      window.cancelAnimationFrame(runtime.armRaf);
      runtime.raf = window.requestAnimationFrame((t0) => {
        if (runtime.current?.phase !== "arming") return;
        runtime.t0 = runtime.lastTime = t0;
        runtime.marks.t0 = t0;
        runtime.current = { ...current, phase: "running" };
        setTransition(runtime.current);
        const duration = current.reducedMotion ? TRANSITION_TUNING.reducedMotionMs : TRANSITION_MS;
        const tick = (now: number) => {
          if (runtime.current?.phase !== "running") return;
          const elapsed = now - t0;
          if (elapsed > 0 && !runtime.sampled) {
            runtime.sum += now - runtime.lastTime;
            runtime.count++;
            if (elapsed >= TRANSITION_TUNING.qualitySampleMs) {
              runtime.sampled = true;
              if (runtime.frame) runtime.frame.lowQuality = runtime.sum / runtime.count > TRANSITION_TUNING.slowFrameMs;
            }
          }
          runtime.lastTime = now;
          const p = clamp01(elapsed / duration);
          if (p >= 1) { commit(); return; }
          publish(p, now);
          runtime.raf = window.requestAnimationFrame(tick);
        };
        publish(0, t0);
        runtime.safetyTimer = window.setTimeout(commit, duration + TRANSITION_TUNING.watchdogExtraMs);
        runtime.raf = window.requestAnimationFrame(tick);
      });
    };
    const arm = () => {
      runtime.armRaf = window.requestAnimationFrame(() => {
        runtime.armRaf = window.requestAnimationFrame(() => runtime.begin?.());
      });
    };
    runtime.armTimer = window.setTimeout(() => runtime.begin?.(), TRANSITION_TUNING.armingMaxMs);
    if (runtime.ready.has(to)) arm();
    publish(0, performance.now());
    return true;
  }, [commit, measure, mode, publish, router, runtime]);

  const previewReady = useCallback((to: AppMode) => {
    runtime.ready.add(to);
    if (runtime.current?.phase !== "arming" || runtime.current.to !== to) return;
    window.cancelAnimationFrame(runtime.armRaf);
    runtime.armRaf = window.requestAnimationFrame(() => {
      runtime.armRaf = window.requestAnimationFrame(() => runtime.begin?.());
    });
  }, [runtime]);

  useEffect(() => {
    const resize = () => {
      if (!runtime.current) return;
      measure();
      if (runtime.frame) publish(runtime.frame.p, runtime.frame.now, runtime.frame.committed);
    };
    const visibility = () => {
      if (document.hidden && runtime.current) runtime.finish?.();
    };
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [measure, publish, runtime]);

  useEffect(() => {
    if (transition?.phase !== "settling" || pathname !== "/" || mode !== transition.to) return;
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
        runtime.focused?.focus({ preventScroll: true });
        runtime.current = null;
        runtime.frame = null;
        runtime.begin = runtime.finish = null;
        delete document.documentElement.dataset.storeTransitionActive;
        setAnnouncement(`Switched to ${transition.to === "red" ? "Ready to Eat" : "Shelf Collection"}`);
        setTransition(null);
        setWarmMode(null);
      });
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [mode, pathname, runtime, transition]);

  useEffect(() => () => {
    [runtime.raf, runtime.armRaf].forEach(window.cancelAnimationFrame);
    [runtime.armTimer, runtime.safetyTimer, runtime.warmTimer].forEach(window.clearTimeout);
    runtime.unlock?.();
    runtime.current = null;
    runtime.listeners.clear();
    delete document.documentElement.dataset.storeTransitionActive;
  }, [runtime]);

  const subscribe = useCallback((listener: FrameListener) => {
    runtime.listeners.add(listener);
    if (runtime.frame) listener(runtime.frame);
    return () => { runtime.listeners.delete(listener); };
  }, [runtime]);
  const markEnd = useCallback((part: "liquid" | "ripple", now: number) => {
    runtime.marks[part] ??= now;
  }, [runtime]);

  return (
    <Context.Provider value={{ transition, warmMode, startTransition, completeReveal: commit, warm, previewReady, subscribe, markEnd }}>
      {children}
      <span className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</span>
    </Context.Provider>
  );
}

export function useStoreTransition() {
  const context = useContext(Context);
  if (!context) throw new Error("StoreTransitionProvider is missing");
  return context;
}

// Imperative subscribers receive the same p without re-rendering their React trees.
export function useStoreTransitionProgress(listener: FrameListener, enabled = true) {
  const { subscribe } = useStoreTransition();
  const latest = useRef(listener);
  useLayoutEffect(() => { latest.current = listener; });
  useLayoutEffect(() => {
    if (!enabled) return;
    return subscribe((frame) => latest.current(frame));
  }, [enabled, subscribe]);
}
