"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { ArrowUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { useFoodCart } from "@/lib/food/cart";
import { useAppMode } from "@/lib/app-mode";
import { OPEN_MENU_CATALOG_EVENT } from "./MenuCatalog";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const WHATSAPP_MESSAGE = "Hi! I need help with my order";
const MAIN_BUTTON_SIZE = 60;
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
  const buttonTone = isRedZone ? "red" : "green";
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
        <span className="text-[9px] font-black uppercase tracking-[0.06em]">
          Menu
        </span>
      ),
      onSelect: () => {
        setExpanded(false);
        window.dispatchEvent(new Event(OPEN_MENU_CATALOG_EVENT));
      },
    },
    {
      id: "whatsapp" as const,
      label: "Open WhatsApp",
      icon: (
        <Image
          src="/images/brand/whatsapp logo.png"
          alt=""
          width={28}
          height={28}
          className="h-7 w-7 drop-shadow-[0_3px_6px_rgba(0,0,0,0.42)]"
        />
      ),
      onSelect: () => {
        setExpanded(false);
        window.open(whatsappHref, "_blank", "noopener,noreferrer");
      },
    },
    {
      id: "top" as const,
      label: "Back to top",
      icon: <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />,
      onSelect: () => {
        setExpanded(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    },
  ];

  return (
    <div
      ref={containerRef}
      data-floating-actions
      className={`fixed right-3 z-50 h-[60px] w-[60px] sm:right-6 ${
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
              <LiquidMetalButton
                type="button"
                size="sm"
                tone={buttonTone}
                enabled={isActionExpanded}
                reducedMotion={Boolean(prefersReducedMotion)}
                onClick={action.onSelect}
                aria-label={action.label}
                title={action.label}
                tabIndex={isActionExpanded ? 0 : -1}
                disabled={!isActive}
              >
                {action.icon}
              </LiquidMetalButton>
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
              className={`absolute left-[6px] top-[6px] z-10 h-12 w-12 transform-gpu ${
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

      <motion.div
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
        className="relative z-20 h-[60px] w-[60px] shrink-0"
      >
        <LiquidMetalButton
          data-floating-actions-trigger
          type="button"
          size="md"
          tone={buttonTone}
          onClick={() => setExpanded((current) => !current)}
          aria-label={expanded ? "Close quick actions" : "Open quick actions"}
          aria-expanded={expanded}
          reducedMotion={Boolean(prefersReducedMotion)}
        >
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
                <X className="h-5 w-5" strokeWidth={2.4} />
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
                <span className="text-[8px] font-black uppercase leading-none tracking-[0.2em] opacity-85">
                  Ask
                </span>
                <span className="mt-1 font-serif text-[12px] font-black leading-none tracking-[0.07em]">
                  BHAGI
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </LiquidMetalButton>
      </motion.div>
    </div>
  );
}
