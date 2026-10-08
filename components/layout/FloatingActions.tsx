"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { ArrowUp, BookOpenText, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import { useFoodCart } from "@/lib/food/cart";
import { useAppMode } from "@/lib/app-mode";
import { OPEN_MENU_CATALOG_EVENT } from "./MenuCatalog";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const WHATSAPP_MESSAGE = "Hi! I need help with my order";

export function FloatingActions() {
  const [expanded, setExpanded] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { isCartOpen } = useCart();
  const { totalCount } = useFoodCart();
  const { isRedZone } = useAppMode();

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    WHATSAPP_MESSAGE,
  )}`;
  const sitsAboveFoodCart = isRedZone && totalCount > 0;

  useEffect(() => {
    const updateBackToTop = () => setShowBackToTop(window.scrollY > 400);
    updateBackToTop();
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    return () => window.removeEventListener("scroll", updateBackToTop);
  }, []);

  useEffect(() => {
    if (!expanded) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setExpanded(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  if (isCartOpen) return null;

  const actionClass = isRedZone
    ? "text-[#B91625] hover:bg-[#FFF0F1] focus-visible:bg-[#FFF0F1]"
    : "text-[#1B4332] hover:bg-[#EDF7F0] focus-visible:bg-[#EDF7F0]";

  return (
    <motion.div
      ref={containerRef}
      data-floating-actions
      className={`fixed right-3 z-50 sm:right-6 ${
        sitsAboveFoodCart ? "bottom-24 sm:bottom-28" : "bottom-4 sm:bottom-6"
      }`}
    >
      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            key="action-tray"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="absolute right-[calc(100%+0.5rem)] top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-full border border-black/10 bg-white/95 p-1.5 shadow-[0_10px_32px_rgba(0,0,0,0.18)] backdrop-blur-md"
            aria-label="Quick actions"
          >
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                window.dispatchEvent(new Event(OPEN_MENU_CATALOG_EVENT));
              }}
              className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/30 ${actionClass}`}
              aria-label="Open menu catalog"
            >
              <BookOpenText className="h-4 w-4" />
              Menu
            </button>

            <span className="h-5 w-px bg-black/10" aria-hidden="true" />

            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              onClick={() => setExpanded(false)}
              className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/30 ${actionClass}`}
              aria-label="Chat on WhatsApp"
            >
              <Image
                src="/images/brand/whatsapp logo.png"
                alt=""
                width={16}
                height={16}
                className="h-4 w-4"
              />
              WhatsApp
            </a>

            {showBackToTop ? (
              <>
                <span className="h-5 w-px bg-black/10" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/30 ${actionClass}`}
                  aria-label="Back to top"
                >
                  <ArrowUp className="h-4 w-4" />
                  Top
                </button>
              </>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.button
        data-floating-actions-trigger
        type="button"
        onClick={() => setExpanded((current) => !current)}
        className={`relative flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border text-white shadow-[0_10px_28px_rgba(0,0,0,0.24)] transition-shadow hover:shadow-[0_12px_32px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
          isRedZone
            ? "border-[#FFB1B7] bg-gradient-to-br from-[#FF5A65] to-[#B91625] focus-visible:ring-[#E23744]"
            : "border-[#8EC5A1] bg-gradient-to-br from-[#40916C] to-[#123C2B] focus-visible:ring-[#2D6A4F]"
        }`}
        aria-label={expanded ? "Close quick actions" : "Open quick actions"}
        aria-expanded={expanded}
      >
        <span className="absolute inset-1 rounded-full border border-white/20" />
        <AnimatePresence initial={false} mode="wait">
          {expanded ? (
            <motion.span
              key="close"
              initial={{ opacity: 0, rotate: -45, scale: 0.75 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.75 }}
              transition={{ duration: 0.14 }}
              className="relative"
            >
              <X className="h-5 w-5" />
            </motion.span>
          ) : (
            <motion.span
              key="ask-bhagi"
              initial={{ opacity: 0, rotate: -45, scale: 0.75 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.75 }}
              transition={{ duration: 0.14 }}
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
    </motion.div>
  );
}
