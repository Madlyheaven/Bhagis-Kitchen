"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Sparkles, TicketCheck, X } from "lucide-react";

const CELEBRATION_DURATION_MS = 3800;

const themes = {
  shelf: {
    eyebrow: "Shelf reward unlocked",
    heading: "Coupon applied beautifully",
    accent: "#2D6A4F",
    accentSoft: "#D8F3DC",
    cardGlow: "rgba(64,145,108,0.32)",
    cardGradient: "from-[#F7FFF9] via-white to-[#FFF8E7]",
    badgeGradient: "from-[#1B4332] to-[#40916C]",
    codeStyle: "border-[#BCDCC7] bg-[#EFF9F2] text-[#1B4332]",
    particles: ["#1B4332", "#40916C", "#95D5B2", "#F4C95D", "#FFF1B8"],
  },
  food: {
    eyebrow: "Pulavs & Curries reward",
    heading: "Your saving just landed",
    accent: "#E23744",
    accentSoft: "#FFE5E7",
    cardGlow: "rgba(226,55,68,0.3)",
    cardGradient: "from-[#FFF8F8] via-white to-[#FFF4E5]",
    badgeGradient: "from-[#B7192C] to-[#F45149]",
    codeStyle: "border-[#F3BDC2] bg-[#FFF1F2] text-[#B7192C]",
    particles: ["#E23744", "#FF6B4A", "#FFB000", "#FFD166", "#FFF0A8"],
  },
} as const;

const sparklePositions = [
  { left: "7%", top: "18%", delay: 0.05, size: 17 },
  { left: "16%", top: "72%", delay: 0.35, size: 11 },
  { left: "83%", top: "20%", delay: 0.2, size: 13 },
  { left: "91%", top: "64%", delay: 0.5, size: 18 },
  { left: "73%", top: "82%", delay: 0.7, size: 10 },
] as const;

type CelebrationState = {
  open: boolean;
  message: string;
  sequence: number;
};

export function useCouponCelebration() {
  const [celebration, setCelebration] = useState<CelebrationState>({
    open: false,
    message: "",
    sequence: 0,
  });
  const closeTimerRef = useRef<number | null>(null);

  const dismissCouponCelebration = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setCelebration((current) => ({ ...current, open: false }));
  }, []);

  const celebrateCoupon = useCallback((message: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    setCelebration((current) => ({
      open: true,
      message,
      sequence: current.sequence + 1,
    }));
    closeTimerRef.current = window.setTimeout(() => {
      setCelebration((current) => ({ ...current, open: false }));
      closeTimerRef.current = null;
    }, CELEBRATION_DURATION_MS);
  }, []);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  return {
    ...celebration,
    celebrateCoupon,
    dismissCouponCelebration,
  };
}

type CouponCelebrationProps = {
  open: boolean;
  sequence: number;
  couponCode: string | null;
  message: string;
  theme: keyof typeof themes;
  onClose: () => void;
};

export function CouponCelebration({
  open,
  sequence,
  couponCode,
  message,
  theme,
  onClose,
}: CouponCelebrationProps) {
  const reduceMotion = useReducedMotion();
  const palette = themes[theme];

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  useEffect(() => {
    if (!open || reduceMotion) return;

    const fire = (options: confetti.Options) => {
      void confetti({
        ...options,
        colors: [...palette.particles],
        disableForReducedMotion: true,
        shapes: ["circle", "square", "star"],
        ticks: 210,
        zIndex: 90,
      });
    };

    fire({
      particleCount: 70,
      spread: 78,
      startVelocity: 36,
      gravity: 0.85,
      scalar: 0.82,
      origin: { x: 0.5, y: 0.52 },
    });

    const timers = [
      window.setTimeout(
        () =>
          fire({
            particleCount: 34,
            angle: 58,
            spread: 55,
            startVelocity: 42,
            gravity: 0.9,
            scalar: 0.72,
            origin: { x: 0.08, y: 0.68 },
          }),
        140,
      ),
      window.setTimeout(
        () =>
          fire({
            particleCount: 34,
            angle: 122,
            spread: 55,
            startVelocity: 42,
            gravity: 0.9,
            scalar: 0.72,
            origin: { x: 0.92, y: 0.68 },
          }),
        220,
      ),
      window.setTimeout(
        () =>
          fire({
            particleCount: 28,
            spread: 110,
            startVelocity: 22,
            gravity: 0.62,
            scalar: 0.62,
            origin: { x: 0.5, y: 0.38 },
          }),
        520,
      ),
    ];

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [open, palette.particles, reduceMotion, sequence]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-[#07130E]/65 p-5 backdrop-blur-[4px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.22 }}
          onClick={onClose}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background: `radial-gradient(circle at 50% 47%, ${palette.cardGlow} 0%, transparent 34%)`,
            }}
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="coupon-celebration-title"
            aria-describedby="coupon-celebration-message"
            className={`relative z-[100] w-full max-w-[390px] overflow-hidden rounded-[30px] border border-white/80 bg-gradient-to-br ${palette.cardGradient} px-6 pb-7 pt-8 text-center shadow-[0_28px_90px_rgba(0,0,0,0.42)] sm:px-9 sm:pb-9`}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.78, y: 24, rotateX: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            transition={{
              type: "spring",
              stiffness: 280,
              damping: 22,
              mass: 0.82,
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-12 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent, ${palette.accent}, transparent)`,
              }}
            />
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-20 h-44 w-44 rounded-full blur-3xl"
              style={{ backgroundColor: palette.accentSoft }}
            />

            {sparklePositions.map((sparkle, index) => (
              <motion.span
                key={`${sparkle.left}-${sparkle.top}`}
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  left: sparkle.left,
                  top: sparkle.top,
                  color: index % 2 === 0 ? palette.accent : "#D6A52A",
                }}
                initial={reduceMotion ? { opacity: 0.55 } : { opacity: 0, scale: 0, rotate: -25 }}
                animate={
                  reduceMotion
                    ? { opacity: 0.55 }
                    : {
                        opacity: [0, 1, 0.45, 1],
                        scale: [0, 1.15, 0.72, 1],
                        rotate: [-25, 18, -8, 0],
                      }
                }
                transition={{
                  delay: sparkle.delay,
                  duration: 1.25,
                  ease: "easeOut",
                }}
              >
                <Sparkles
                  style={{ width: sparkle.size, height: sparkle.size }}
                  strokeWidth={2.1}
                />
              </motion.span>
            ))}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close coupon celebration"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-black/5 bg-white/75 text-[#5F665F] shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white hover:text-[#172019]"
            >
              <X className="h-4 w-4" />
            </button>

            <motion.div
              className={`relative mx-auto flex h-[78px] w-[78px] items-center justify-center rounded-[25px] bg-gradient-to-br ${palette.badgeGradient} text-white shadow-[0_15px_32px_rgba(0,0,0,0.2)]`}
              initial={reduceMotion ? undefined : { scale: 0.4, rotate: -14 }}
              animate={reduceMotion ? undefined : { scale: 1, rotate: 0 }}
              transition={{
                delay: 0.08,
                type: "spring",
                stiffness: 330,
                damping: 18,
              }}
            >
              <TicketCheck className="h-9 w-9" strokeWidth={1.8} />
              <motion.span
                aria-hidden="true"
                className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#F4C95D] text-[#2E260E] shadow-md"
                initial={reduceMotion ? undefined : { scale: 0 }}
                animate={reduceMotion ? undefined : { scale: 1 }}
                transition={{ delay: 0.32, type: "spring", stiffness: 420 }}
              >
                <Check className="h-4 w-4" strokeWidth={3} />
              </motion.span>
            </motion.div>

            <motion.p
              className="mt-5 text-[10px] font-black uppercase tracking-[0.23em]"
              style={{ color: palette.accent }}
              initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
              animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
            >
              {palette.eyebrow}
            </motion.p>
            <motion.h2
              id="coupon-celebration-title"
              className="mt-2 font-serif text-[26px] font-bold leading-tight text-[#172019] sm:text-[29px]"
              initial={reduceMotion ? undefined : { opacity: 0, y: 10 }}
              animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
            >
              {palette.heading}
            </motion.h2>

            {couponCode ? (
              <motion.div
                className={`mx-auto mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-xs font-black uppercase tracking-[0.15em] ${palette.codeStyle}`}
                initial={reduceMotion ? undefined : { opacity: 0, scale: 0.9 }}
                animate={reduceMotion ? undefined : { opacity: 1, scale: 1 }}
                transition={{ delay: 0.32 }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {couponCode}
              </motion.div>
            ) : null}

            <motion.p
              id="coupon-celebration-message"
              aria-live="polite"
              className="mx-auto mt-4 max-w-[290px] text-sm font-medium leading-6 text-[#5C675F]"
              initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
              animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ delay: 0.38 }}
            >
              {message}
            </motion.p>

            <div className="absolute inset-x-0 bottom-0 h-1 bg-black/5">
              <motion.div
                className="h-full origin-left"
                style={{ backgroundColor: palette.accent }}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : CELEBRATION_DURATION_MS / 1000,
                  ease: "linear",
                }}
              />
            </div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
