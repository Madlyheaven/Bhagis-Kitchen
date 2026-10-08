"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { ArrowUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import { useFoodCart } from "@/lib/food/cart";
import { useAppMode } from "@/lib/app-mode";
import { OPEN_MENU_CATALOG_EVENT } from "./MenuCatalog";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const WHATSAPP_MESSAGE = "Hi! I need help with my order";
const MAIN_BUTTON_SIZE = 56;
const ACTION_BUTTON_SIZE = 48;
const EDGE_GAP = 12;
const ARC_RADIUS = 87;
const ARC_CENTER_DEGREES = 45;
const TWO_ACTION_STEP_DEGREES = 64;
const THREE_ACTION_STEP_DEGREES = 40;
const TWO_ACTION_SCALE = 1.08;
const THREE_ACTION_SCALE = 0.94;

type ActionId = "menu" | "whatsapp" | "top";
type ActionPoint = { x: number; y: number; orbit: number };
type ActionPoints = Record<ActionId, ActionPoint>;

const ACTION_IDS: ActionId[] = ["menu", "whatsapp", "top"];
const ACTION_ORBITS: Record<ActionId, number> = {
  menu: -12,
  whatsapp: 14,
  top: -10,
};

function getArcPoints(actionCount: 2 | 3): ActionPoints {
  const arcStep =
    actionCount === 2
      ? TWO_ACTION_STEP_DEGREES
      : THREE_ACTION_STEP_DEGREES;
  const firstAngle =
    ARC_CENTER_DEGREES - ((actionCount - 1) * arcStep) / 2;
  const points = {} as ActionPoints;

  ACTION_IDS.forEach((id, index) => {
    const angle =
      id === "top" && actionCount === 2
        ? ARC_CENTER_DEGREES + THREE_ACTION_STEP_DEGREES
        : firstAngle + index * arcStep;
    const radians = (angle * Math.PI) / 180;
    points[id] = {
      x: -Math.cos(radians) * ARC_RADIUS,
      y: -Math.sin(radians) * ARC_RADIUS,
      orbit: ACTION_ORBITS[id],
    };
  });

  return points;
}

const DEFAULT_POINTS = getArcPoints(2);

function calculateActionPoints(
  mainCenterX: number,
  mainCenterY: number,
  actionCount: 2 | 3,
): ActionPoints {
  const idealPoints = getArcPoints(actionCount);
  const activeIds = ACTION_IDS.slice(0, actionCount);
  const availableUp =
    mainCenterY - ACTION_BUTTON_SIZE / 2 - EDGE_GAP;
  const availableLeft =
    mainCenterX - ACTION_BUTTON_SIZE / 2 - EDGE_GAP;
  const requiredUp = Math.max(
    ...activeIds.map((id) => Math.abs(idealPoints[id].y)),
  );
  const requiredLeft = Math.max(
    ...activeIds.map((id) => Math.abs(idealPoints[id].x)),
  );

  if (availableUp < requiredUp) {
    const spacing = Math.min(
      52,
      Math.max(ACTION_BUTTON_SIZE + 2, availableLeft / 3),
    );
    const firstSlot = actionCount === 2 ? 1.5 : 1;
    return {
      menu: { x: -spacing * firstSlot, y: -3, orbit: -8 },
      whatsapp: {
        x: -spacing * (firstSlot + 1),
        y: -11,
        orbit: 12,
      },
      top: { x: -spacing * 3, y: -3, orbit: -10 },
    };
  }

  const verticalFit = Math.min(1, availableUp / requiredUp);
  const horizontalFit = Math.min(1, availableLeft / requiredLeft);
  const fit = Math.min(verticalFit, horizontalFit);

  return {
    menu: {
      ...idealPoints.menu,
      x: idealPoints.menu.x * fit,
      y: idealPoints.menu.y * fit,
    },
    whatsapp: {
      ...idealPoints.whatsapp,
      x: idealPoints.whatsapp.x * fit,
      y: idealPoints.whatsapp.y * fit,
    },
    top: {
      ...idealPoints.top,
      x: idealPoints.top.x * fit,
      y: idealPoints.top.y * fit,
    },
  };
}

export function FloatingActions() {
  const [expanded, setExpanded] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [actionPoints, setActionPoints] =
    useState<ActionPoints>(DEFAULT_POINTS);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeFrameRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { isCartOpen } = useCart();
  const { totalCount } = useFoodCart();
  const { isRedZone } = useAppMode();

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    WHATSAPP_MESSAGE,
  )}`;
  const sitsAboveFoodCart = isRedZone && totalCount > 0;
  const actionCount = showBackToTop ? 3 : 2;

  useEffect(() => {
    const updateBackToTop = () => setShowBackToTop(window.scrollY > 400);
    updateBackToTop();
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    return () => window.removeEventListener("scroll", updateBackToTop);
  }, []);

  useEffect(() => {
    const updatePositions = () => {
      if (resizeFrameRef.current !== null) {
        cancelAnimationFrame(resizeFrameRef.current);
      }
      resizeFrameRef.current = requestAnimationFrame(() => {
        const containerBounds = containerRef.current?.getBoundingClientRect();
        if (containerBounds) {
          setActionPoints(
            calculateActionPoints(
              containerBounds.left + MAIN_BUTTON_SIZE / 2,
              containerBounds.top + MAIN_BUTTON_SIZE / 2,
              actionCount,
            ),
          );
        }
        resizeFrameRef.current = null;
      });
    };

    updatePositions();
    window.addEventListener("resize", updatePositions, { passive: true });
    return () => {
      window.removeEventListener("resize", updatePositions);
      if (resizeFrameRef.current !== null) {
        cancelAnimationFrame(resizeFrameRef.current);
      }
    };
  }, [actionCount, sitsAboveFoodCart]);

  useEffect(() => {
    if (!expanded) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setExpanded(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };

    document.addEventListener("click", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  if (isCartOpen) return null;

  const actions = [
    {
      id: "menu" as const,
      label: "Open menu catalog",
      icon: (
        <span className="text-[11px] font-black tracking-[0.04em]">Menu</span>
      ),
      onSelect: () => {
        setExpanded(false);
        window.dispatchEvent(new Event(OPEN_MENU_CATALOG_EVENT));
      },
    },
    {
      id: "whatsapp" as const,
      label: "Open WhatsApp",
      href: whatsappHref,
      icon: (
        <Image
          src="/images/brand/whatsapp logo.png"
          alt=""
          width={48}
          height={48}
          className="h-12 w-12 drop-shadow-[0_7px_14px_rgba(19,158,63,0.28)]"
        />
      ),
      onSelect: () => setExpanded(false),
    },
    {
      id: "top" as const,
      label: "Back to top",
      icon: <ArrowUp className="h-5 w-5" strokeWidth={2.2} />,
      onSelect: () => {
        setExpanded(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    },
  ];

  const dropletClass = isRedZone
    ? "border-[#F4BBC0] bg-white text-[#B91625] shadow-[0_8px_20px_rgba(185,22,37,0.2)] hover:bg-[#FFF0F1] focus-visible:ring-[#E23744]"
    : "border-[#A9D2B7] bg-white text-[#1B4332] shadow-[0_8px_20px_rgba(27,67,50,0.2)] hover:bg-[#EDF7F0] focus-visible:ring-[#2D6A4F]";

  return (
    <div
      ref={containerRef}
      data-floating-actions
      className={`fixed right-3 z-50 h-14 w-14 sm:right-6 ${
        sitsAboveFoodCart
          ? "bottom-[calc(6rem+env(safe-area-inset-bottom))] sm:bottom-[calc(7rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]"
      }`}
    >
      <div
        role="group"
        aria-label="Quick actions"
        aria-hidden={!expanded}
        className="absolute inset-0"
      >
        {actions.map((action, index) => {
          const point = actionPoints[action.id];
          const isActive = action.id !== "top" || showBackToTop;
          const isActionExpanded = expanded && isActive;
          const expandedScale =
            actionCount === 2 ? TWO_ACTION_SCALE : THREE_ACTION_SCALE;
          const openingDelay = prefersReducedMotion ? 0 : index * 0.045;
          const closingDelay = prefersReducedMotion
            ? 0
            : Math.max(0, actionCount - index - 1) * 0.028;
          const actionContent = (
            <motion.span
              data-floating-action-droplet={action.id}
              initial={{ y: 0, scale: 0.16, rotate: point.orbit, opacity: 0 }}
              animate={{
                y: isActionExpanded ? point.y : 0,
                scale: isActionExpanded ? expandedScale : 0.16,
                rotate: isActionExpanded ? 0 : point.orbit,
                opacity: isActionExpanded ? 1 : 0,
              }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.08, ease: "linear" }
                  : isActionExpanded
                    ? {
                        y: {
                          type: "spring",
                          stiffness: 300,
                          damping: 20,
                          mass: 0.72,
                          delay: openingDelay,
                        },
                        scale: {
                          type: "spring",
                          stiffness: 390,
                          damping: 17,
                          mass: 0.58,
                          delay: openingDelay,
                        },
                        rotate: {
                          type: "spring",
                          stiffness: 360,
                          damping: 22,
                          delay: openingDelay,
                        },
                        opacity: {
                          duration: 0.1,
                          delay: openingDelay,
                        },
                      }
                    : {
                        y: {
                          duration: 0.27,
                          ease: [0.55, 0.02, 0.88, 0.45],
                          delay: closingDelay,
                        },
                        scale: {
                          duration: 0.29,
                          ease: [0.6, 0, 1, 0.5],
                          delay: closingDelay,
                        },
                        rotate: {
                          duration: 0.29,
                          ease: [0.55, 0.02, 0.88, 0.45],
                          delay: closingDelay,
                        },
                        opacity: {
                          duration: 0.08,
                          delay: closingDelay + 0.19,
                        },
                      }
              }
              className="block h-12 w-12 transform-gpu"
            >
              {action.href ? (
                <a
                  href={action.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={action.onSelect}
                  aria-label={action.label}
                  title={action.label}
                  tabIndex={isActionExpanded ? 0 : -1}
                  className="flex h-12 w-12 items-center justify-center rounded-[14px] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
                >
                  {action.icon}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={action.onSelect}
                  aria-label={action.label}
                  title={action.label}
                  tabIndex={isActionExpanded ? 0 : -1}
                  disabled={!isActive}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${dropletClass}`}
                >
                  {action.icon}
                </button>
              )}
            </motion.span>
          );

          return (
            <motion.div
              key={action.id}
              data-floating-action={action.id}
              aria-hidden={!isActive}
              initial={{ x: 0 }}
              animate={{ x: isActionExpanded ? point.x : 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.08, ease: "linear" }
                  : isActionExpanded
                    ? {
                        type: "spring",
                        stiffness: 360,
                        damping: 23,
                        mass: 0.68,
                        delay: openingDelay,
                      }
                    : {
                        duration: 0.32,
                        ease: [0.58, 0, 1, 0.5],
                        delay: closingDelay,
                      }
              }
              className={`absolute left-1 top-1 z-10 h-12 w-12 transform-gpu ${
                isActionExpanded
                  ? "pointer-events-auto"
                  : "pointer-events-none"
              }`}
            >
              {actionContent}
            </motion.div>
          );
        })}
      </div>

      <motion.button
        data-floating-actions-trigger
        type="button"
        initial={false}
        animate={
          prefersReducedMotion
            ? { scale: 1 }
            : expanded
              ? { scale: 1 }
              : { scale: [1, 0.965, 1] }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0.08 }
            : expanded
              ? { duration: 0.14 }
              : {
                  delay: 0.3,
                  duration: 0.18,
                  times: [0, 0.45, 1],
                  ease: [0.22, 1, 0.36, 1],
                }
        }
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96, y: 2 }}
        onClick={() => setExpanded((current) => !current)}
        className="relative z-20 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border border-[#69B8FF] bg-[#1769D2] bg-gradient-to-b from-[#55B5FF] via-[#1769D2] to-[#073A88] text-white shadow-[0_5px_0_#052D6A,0_11px_24px_rgba(7,58,136,0.38),inset_0_2px_2px_rgba(255,255,255,0.58),inset_0_-4px_5px_rgba(3,30,76,0.46)] transition-shadow hover:shadow-[0_5px_0_#052D6A,0_13px_28px_rgba(7,58,136,0.48),inset_0_2px_2px_rgba(255,255,255,0.66),inset_0_-4px_5px_rgba(3,30,76,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2491F3] focus-visible:ring-offset-2"
        aria-label={expanded ? "Close quick actions" : "Open quick actions"}
        aria-expanded={expanded}
      >
        <span className="pointer-events-none absolute inset-1 rounded-full border border-white/30 shadow-[inset_0_1px_2px_rgba(255,255,255,0.38)]" />
        <span className="pointer-events-none absolute inset-x-2 top-1 h-[42%] rounded-[999px_999px_70%_70%] bg-gradient-to-b from-white/70 via-white/25 to-transparent opacity-90" />
        <AnimatePresence initial={false} mode="wait">
          {expanded ? (
            <motion.span
              key="close"
              initial={{ opacity: 0, rotate: -35, scale: 0.82 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 35, scale: 0.82 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.14 }}
              className="relative"
            >
              <X className="h-5 w-5" />
            </motion.span>
          ) : (
            <motion.span
              key="ask-bhagi"
              initial={{ opacity: 0, rotate: -35, scale: 0.82 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 35, scale: 0.82 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.14 }}
              className="relative flex flex-col items-center"
            >
              <span className="text-[7px] font-bold uppercase leading-none tracking-[0.18em] text-white/85">
                Ask
              </span>
              <span className="mt-0.5 font-serif text-[12px] font-black leading-none tracking-[0.02em]">
                BHAGI
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
