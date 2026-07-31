"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, type PanInfo } from "framer-motion";
import { useAppMode } from "@/lib/app-mode";
import { useRouter, usePathname } from "next/navigation";

const TRACK_W = 240;
const HANDLE_W = 114;
const PAD = 4;
const MAX_X = TRACK_W - HANDLE_W - PAD * 2;

export function ZoneToggle() {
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

  const handleDragEnd = (_event: PointerEvent, info: PanInfo) => {
    // info.offset.x is the total displacement from drag start.
    // The handle begins at 0 (green) or MAX_X (red) — add the offset to get
    // the final logical position and decide which side to snap to.
    const startX = isRed ? MAX_X : 0;
    const finalX = Math.max(0, Math.min(MAX_X, startX + info.offset.x));

    if (finalX > MAX_X / 2) {
      x.set(MAX_X);
      if (!isRed) {
        setMode("red");
        if (pathname !== "/") router.push("/");
      }
    } else {
      x.set(0);
      if (isRed) {
        setMode("green");
        if (pathname !== "/") router.push("/");
      }
    }

    // Clear the flag after the pointer-up click event has fired (~50 ms).
    setTimeout(() => {
      didDragRef.current = false;
    }, 50);
  };

  // ── Click handling (tap / click without drag) ──────────────────────────────
  const handleTrackClick = () => {
    if (didDragRef.current) return; // a drag just ended — don't double-toggle
    const newRed = !isRed;
    x.set(newRed ? MAX_X : 0);
    setMode(newRed ? "red" : "green");
    if (pathname !== "/") router.push("/");
  };

  return (
    <div
      role="switch"
      aria-checked={isRed}
      aria-label={isRed ? "Switch to Shelf Collection" : "Switch to Ready to Eat"}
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
        🍜 Ready to Eat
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
          {isRed ? "🍜 Ready to Eat" : "🌿 Shelf Collection"}
        </span>
      </motion.div>
    </div>
  );
}
