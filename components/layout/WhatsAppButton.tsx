"use client";

import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useCart } from "@/components/store/CartProvider";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";

const baseMessage =
  "Hi! I need help with my order"; // order id can be appended by callers if needed

export function WhatsAppButton() {
  const { isCartOpen } = useCart();
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    baseMessage,
  )}`;

  return (
    <AnimatePresence>
      {!isCartOpen && (
        <motion.a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-4 right-4 z-50 inline-flex items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-80 sm:bottom-6 sm:right-6"
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: 1,
            opacity: 1,
            y: [0, -6, 0]
          }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{
            y: {
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            },
            scale: {
              type: "spring",
              stiffness: 260,
              damping: 20
            },
            opacity: { duration: 0.2 }
          }}
          aria-label="Chat on WhatsApp"
        >
          <div className="relative h-14 w-14 sm:h-16 sm:w-16">
            <Image
              src="/images/brand/whatsapp logo.png"
              alt="WhatsApp"
              fill
              className="object-contain drop-shadow-md"
              priority
            />
          </div>
        </motion.a>
      )}
    </AnimatePresence>
  );
}


