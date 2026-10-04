"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { type AppMode, useAppMode } from "@/lib/app-mode";

const TRANSITION_MS = 900;
export const RIPPLE_FADE_MS = 180;

export type TransitionPhase =
  | "arming"
  | "running"
  | "committing"
  | "settling";

export type StoreTransition = {
  id: number;
  from: AppMode;
  to: AppMode;
  x: number;
  y: number;
  phase: TransitionPhase;
  reducedMotion: boolean;
  startedDuringScroll: boolean;
};

export type TransitionFrame = {
  transition: StoreTransition;
  p: number;
  now: number;
  width: number;
  height: number;
};

type FrameListener = (frame: TransitionFrame) => void;

type StoreTransitionContextValue = {
  transition: StoreTransition | null;
  startTransition: (to: AppMode, point: { x: number; y: number }) => boolean;
  warm: (to: AppMode) => void;
  subscribe: (listener: FrameListener) => () => void;
  markEnd: (part: "liquid" | "ripple", now: number) => void;
};

const StoreTransitionContext =
  createContext<StoreTransitionContextValue | null>(null);

export const clamp01 = (value: number) =>
  Math.min(1, Math.max(0, value));

export const rippleFront = (progress: number) => {
  const p = clamp01(progress);
  return p * p * (3 - 2 * p);
};

function lockScroll() {
  const body = document.body;
  const root = document.documentElement;
  const previous = {
    bodyOverflow: body.style.overflow,
    bodyPadding: body.style.paddingRight,
    rootOverflow: root.style.overflow,
  };
  const scrollbar = window.innerWidth - root.clientWidth;
  const currentPadding =
    Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

  body.style.overflow = "hidden";
  root.style.overflow = "hidden";
  if (scrollbar > 0) {
    body.style.paddingRight = `${currentPadding + scrollbar}px`;
  }

  const stopScroll = (event: Event) => event.preventDefault();
  window.addEventListener("wheel", stopScroll, { passive: false });
  window.addEventListener("touchmove", stopScroll, { passive: false });

  return () => {
    body.style.overflow = previous.bodyOverflow;
    body.style.paddingRight = previous.bodyPadding;
    root.style.overflow = previous.rootOverflow;
    window.removeEventListener("wheel", stopScroll);
    window.removeEventListener("touchmove", stopScroll);
  };
}

export function StoreTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, setMode } = useAppMode();
  const [transition, setTransition] =
    useState<StoreTransition | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const transitionRef = useRef<StoreTransition | null>(null);
  const listenersRef = useRef(new Set<FrameListener>());
  const frameRef = useRef<TransitionFrame | null>(null);
  const rafRef = useRef(0);
  const safetyRef = useRef<number | null>(null);
  const cleanupRef = useRef<number | null>(null);
  const unlockRef = useRef<(() => void) | null>(null);
  const sequenceRef = useRef(0);
  const committedRef = useRef(false);
  const focusedRef = useRef<HTMLElement | null>(null);
  const marksRef = useRef<Record<string, number>>({});
  const lastScrollMovementRef = useRef(Number.NEGATIVE_INFINITY);

  useEffect(() => {
    let previousY = window.scrollY;

    const trackScrollMovement = () => {
      const nextY = window.scrollY;
      if (Math.abs(nextY - previousY) >= 0.5) {
        lastScrollMovementRef.current = performance.now();
        previousY = nextY;
      }
    };

    window.addEventListener("scroll", trackScrollMovement, { passive: true });
    return () => window.removeEventListener("scroll", trackScrollMovement);
  }, []);

  const publish = useCallback(
    (current: StoreTransition, p: number, now: number) => {
      const frame: TransitionFrame = {
        transition: current,
        p,
        now,
        width: window.innerWidth,
        height: window.innerHeight,
      };
      frameRef.current = frame;
      listenersRef.current.forEach((listener) => listener(frame));
    },
    [],
  );

  const commit = useCallback(() => {
    const current = transitionRef.current;
    if (
      !current ||
      committedRef.current ||
      current.phase === "settling"
    ) {
      return;
    }

    committedRef.current = true;
    window.cancelAnimationFrame(rafRef.current);
    if (safetyRef.current) window.clearTimeout(safetyRef.current);

    const now = performance.now();
    marksRef.current.commit = now;
    publish(current, 1, now);

    const committing: StoreTransition = {
      ...current,
      phase: "committing",
    };
    transitionRef.current = committing;

    flushSync(() => {
      setTransition(committing);
      setMode(current.to);
    });
    if (pathname !== "/") router.push("/", { scroll: true });

    unlockRef.current?.();
    unlockRef.current = null;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, publish, router, setMode]);

  const startTransition = useCallback(
    (to: AppMode, point: { x: number; y: number }) => {
      if (transitionRef.current || to === mode) return false;

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const startedDuringScroll =
        performance.now() - lastScrollMovementRef.current < 140;
      const current: StoreTransition = {
        id: ++sequenceRef.current,
        from: mode,
        to,
        x: Math.max(0, Math.min(window.innerWidth, point.x)),
        y: Math.max(0, Math.min(window.innerHeight, point.y)),
        phase: "arming",
        reducedMotion,
        startedDuringScroll,
      };

      committedRef.current = false;
      marksRef.current = {};
      focusedRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      transitionRef.current = current;
      // Preserve active kinetic scrolling underneath the fixed reveal. Locking
      // overflow here cancels momentum on mobile and can also swallow the tap.
      unlockRef.current = startedDuringScroll ? null : lockScroll();
      document.documentElement.dataset.storeTransitionActive = "";
      router.prefetch("/");
      setTransition(current);

      if (reducedMotion) {
        commit();
        return true;
      }

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame((startTime) => {
          if (transitionRef.current?.id !== current.id) return;

          const running: StoreTransition = {
            ...current,
            phase: "running",
          };
          transitionRef.current = running;
          marksRef.current.t0 = startTime;
          setTransition(running);

          const tick = (now: number) => {
            if (transitionRef.current?.id !== current.id) return;
            const p = clamp01((now - startTime) / TRANSITION_MS);
            frameRef.current = {
              transition: running,
              p,
              now,
              width: window.innerWidth,
              height: window.innerHeight,
            };
            listenersRef.current.forEach((listener) =>
              listener(frameRef.current!),
            );
            if (p >= 1) {
              commit();
              return;
            }
            rafRef.current = window.requestAnimationFrame(tick);
          };

          publish(running, 0, startTime);
          rafRef.current = window.requestAnimationFrame(tick);
          safetyRef.current = window.setTimeout(
            commit,
            TRANSITION_MS + 350,
          );
        });
      });

      return true;
    },
    [commit, mode, publish, router],
  );

  useEffect(() => {
    const current = transitionRef.current;
    if (
      !current ||
      current.phase !== "committing" ||
      pathname !== "/" ||
      mode !== current.to
    ) {
      return;
    }

    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const settling: StoreTransition = {
          ...current,
          phase: "settling",
        };
        transitionRef.current = settling;
        setTransition(settling);

        cleanupRef.current = window.setTimeout(() => {
          focusedRef.current?.focus({ preventScroll: true });
          transitionRef.current = null;
          frameRef.current = null;
          committedRef.current = false;
          delete document.documentElement.dataset
            .storeTransitionActive;
          setAnnouncement(
            `Switched to ${current.to === "red" ? "Pulavs & Curries" : "Shelf Collection"}`,
          );
          setTransition(null);
        }, RIPPLE_FADE_MS);
      });
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [mode, pathname]);

  useEffect(() => {
    const finishWhenHidden = () => {
      if (document.hidden && transitionRef.current) commit();
    };
    document.addEventListener("visibilitychange", finishWhenHidden);
    return () =>
      document.removeEventListener(
        "visibilitychange",
        finishWhenHidden,
      );
  }, [commit]);

  useEffect(
    () => () => {
      window.cancelAnimationFrame(rafRef.current);
      if (safetyRef.current) window.clearTimeout(safetyRef.current);
      if (cleanupRef.current) window.clearTimeout(cleanupRef.current);
      unlockRef.current?.();
      listenersRef.current.clear();
      delete document.documentElement.dataset.storeTransitionActive;
    },
    [],
  );

  const subscribe = useCallback((listener: FrameListener) => {
    listenersRef.current.add(listener);
    if (frameRef.current) listener(frameRef.current);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const warm = useCallback(
    (to: AppMode) => {
      if (!transitionRef.current && to !== mode) {
        router.prefetch("/");
      }
    },
    [mode, router],
  );

  const markEnd = useCallback(
    (part: "liquid" | "ripple", now: number) => {
      marksRef.current[part] ??= now;
      if (
        process.env.NODE_ENV !== "production" &&
        new URLSearchParams(window.location.search).has(
          "debugTransition",
        )
      ) {
        const marks = marksRef.current;
        if (marks.liquid && marks.ripple && marks.commit) {
          console.info("[store-transition]", {
            ...marks,
            elapsed: marks.commit - (marks.t0 ?? marks.commit),
          });
        }
      }
    },
    [],
  );

  return (
    <StoreTransitionContext.Provider
      value={{
        transition,
        startTransition,
        warm,
        subscribe,
        markEnd,
      }}
    >
      {children}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </StoreTransitionContext.Provider>
  );
}

export function useStoreTransition() {
  const context = useContext(StoreTransitionContext);
  if (!context) {
    throw new Error("StoreTransitionProvider is missing");
  }
  return context;
}

export function useStoreTransitionProgress(
  listener: FrameListener,
  enabled = true,
) {
  const { subscribe } = useStoreTransition();
  const latest = useRef(listener);

  useLayoutEffect(() => {
    latest.current = listener;
  });

  useLayoutEffect(() => {
    if (!enabled) return;
    return subscribe((frame) => latest.current(frame));
  }, [enabled, subscribe]);
}
