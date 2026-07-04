"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useAppMode } from "@/lib/app-mode";
import { useRouter, usePathname } from "next/navigation";

const TRACK_W = 200;
const HANDLE_W = 94;
const PAD = 4;
const MAX_X = TRACK_W - HANDLE_W - PAD * 2;

export function ZoneToggle() {
  const { mode, setMode } = useAppMode();
  const isRed = mode === "red";
  const router = useRouter();
  const pathname = usePathname();

  // Start at 0 always – the useEffect below will snap to correct position
  const x = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 500, damping: 30, mass: 1.2 });

  // Sync motion value whenever mode changes (including on first mount after
  // localStorage restore in AppModeProvider)
  const initialised = useRef(false);
  useEffect(() => {
    const target = isRed ? MAX_X : 0;
    if (!initialised.current) {
      // First render – snap without animation
      x.jump(target);
      springX.jump(target);
      initialised.current = true;
    } else {
      x.set(target);
    }
  }, [isRed, x, springX]);

  const handleDragEnd = () => {
    const cur = x.get();
    if (cur > MAX_X / 2) {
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
  };

  const handleTrackClick = () => {
    const newRed = !isRed;
    x.set(newRed ? MAX_X : 0);
    setMode(newRed ? "red" : "green");
    if (pathname !== "/") router.push("/");
  };

  return (
    <div
      role="switch"
      aria-checked={isRed}
      aria-label={isRed ? "Switch to Homestyle Store" : "Switch to Fresh Food"}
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
      {/* Background labels */}
      <span
        className={`absolute left-3 text-[10px] font-bold text-white transition-opacity duration-200 ${
          isRed ? "opacity-75" : "opacity-0"
        }`}
      >
        🌿 Store
      </span>
      <span
        className={`absolute right-3 text-[10px] font-bold text-white transition-opacity duration-200 ${
          isRed ? "opacity-0" : "opacity-75"
        }`}
      >
        🍜 Food
      </span>

      {/* Sliding handle */}
      <motion.div
        style={{ x: springX, width: HANDLE_W }}
        className="absolute left-1 top-1 z-10 flex h-7 cursor-grab items-center justify-center rounded-full bg-white shadow-lg active:cursor-grabbing"
        drag="x"
        dragConstraints={{ left: 0, right: MAX_X }}
        dragElastic={0.05}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        onClick={(e) => e.stopPropagation()}
        whileTap={{ scale: 0.95 }}
      >
        <span
          className="text-[10px] font-black transition-colors duration-200"
          style={{ color: isRed ? "#E23744" : "#1B4332" }}
        >
          {isRed ? "🍜 Fresh Food" : "🌿 Homestyle"}
        </span>
      </motion.div>
    </div>
  );
}
