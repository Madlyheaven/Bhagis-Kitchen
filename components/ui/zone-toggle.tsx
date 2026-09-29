"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, type PanInfo } from "framer-motion";
import { useAppMode } from "@/lib/app-mode";
import { useRouter, usePathname } from "next/navigation";

const TRACK_W = 240;
const HANDLE_W = 114;
const PAD = 4;
const MAX_X = TRACK_W - HANDLE_W - PAD * 2;
const DRAG_INTENT_THRESHOLD = 3;

type ZoneToggleProps = {
  onSwitch?: () => void;
};

function scrollPageToTop() {
  const reset = () => window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  reset();
  requestAnimationFrame(reset);
}

export function ZoneToggle({ onSwitch }: ZoneToggleProps = {}) {
  const { mode, setMode } = useAppMode();
  const isRed = mode === "red";
  const router = useRouter();
  const pathname = usePathname();

  // x drives the spring. springX is what the element visually follows.
  const x = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 500, damping: 30, mass: 1.2 });

  // Snap to correct side whenever mode changes (including first mount after
  // localStorage restore in AppModeProvider).
  const initialised = useRef(false);
  useEffect(() => {
    const target = isRed ? MAX_X : 0;
    if (!initialised.current) {
      x.jump(target);
      springX.jump(target);
      initialised.current = true;
    } else {
      x.set(target);
    }
  }, [isRed, x, springX]);

  // ── Drag handling ──────────────────────────────────────────────────────────
  // We track whether a real drag gesture happened so that the track's onClick
  // (which fires on pointer-up after a drag) doesn't double-toggle the mode.
  const didDragRef = useRef(false);

  const handleDragStart = () => {
    didDragRef.current = true;
  };

  const switchStore = (nextIsRed: boolean) => {
    x.set(nextIsRed ? MAX_X : 0);
    if (nextIsRed === isRed) return;

    onSwitch?.();
    setMode(nextIsRed ? "red" : "green");

    if (pathname !== "/") {
      router.push("/", { scroll: true });
    }

    scrollPageToTop();
  };

  const handleDragEnd = (_event: PointerEvent, info: PanInfo) => {
    // Switch on directional intent instead of requiring the current drag
    // segment to cross the track midpoint. This also makes short drags work.
    const movedTowardOtherStore = isRed
      ? info.offset.x <= -DRAG_INTENT_THRESHOLD
      : info.offset.x >= DRAG_INTENT_THRESHOLD;
    const nextIsRed = movedTowardOtherStore ? !isRed : isRed;

    switchStore(nextIsRed);

    // Clear the flag after the pointer-up click event has fired (~50 ms).
    setTimeout(() => {
      didDragRef.current = false;
    }, 50);
  };

  // ── Click handling (tap / click without drag) ──────────────────────────────
  const handleTrackClick = () => {
    if (didDragRef.current) return; // a drag just ended — don't double-toggle
    const newRed = !isRed;
    switchStore(newRed);
  };

  return (
    <div
      role="switch"
      aria-checked={isRed}
      aria-label={isRed ? "Switch to Shelf Collection" : "Switch to Pulavs & Curries"}
      onClick={handleTrackClick}
      className="relative flex cursor-pointer select-none items-center rounded-full p-1 transition-colors duration-300"
      style={{
        width: TRACK_W,
        height: 36,
        background: isRed
          ? "linear-gradient(135deg, #C41E2E 0%, #E23744 100%)"
          : "linear-gradient(135deg, #1B4332 0%, #2D6A4F 100%)",
      }}
    >
      {/* Background labels — show the opposite store name as a hint */}
      <span
        className={`absolute left-3 text-[10px] font-bold text-white transition-opacity duration-200 ${
          isRed ? "opacity-60" : "opacity-0"
        }`}
      >
        🌿 Shelf Collection
      </span>
      <span
        className={`absolute right-3 text-[10px] font-bold text-white transition-opacity duration-200 ${
          isRed ? "opacity-0" : "opacity-60"
        }`}
      >
        🍜 Pulavs & Curries
      </span>

      {/* Sliding handle */}
      <motion.div
        style={{ x: springX, width: HANDLE_W }}
        className="absolute left-1 top-1 z-10 flex h-7 cursor-grab items-center justify-center rounded-full bg-white shadow-lg active:cursor-grabbing"
        drag="x"
        dragConstraints={{ left: 0, right: MAX_X }}
        dragElastic={0.05}
        dragMomentum={false}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={(e) => e.stopPropagation()}
        whileTap={{ scale: 0.95 }}
      >
        <span
          className="text-[10px] font-black transition-colors duration-200"
          style={{ color: isRed ? "#E23744" : "#1B4332" }}
        >
          {isRed ? "🍜 Pulavs & Curries" : "🌿 Shelf Collection"}
        </span>
      </motion.div>
    </div>
  );
}
