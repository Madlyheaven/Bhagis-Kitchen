"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronUp } from "lucide-react";
import { useFoodCart } from "@/lib/food/cart";

const WHATSAPP_NUMBER =
  typeof window !== "undefined"
    ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392")
    : "918978298392";

export function FloatingCartBar() {
  const { items, totalCount, totalPrice, incrementQuantity, removeOne } = useFoodCart();
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (totalCount === 0) setIsExpanded(false);
  }, [totalCount]);

  const buildWhatsAppMessage = () => {
    const lines = items.map(({ dish, variantLabel, quantity, itemPrice }) => {
      const name = variantLabel ? `${dish.name} (${variantLabel})` : dish.name;
      return `â€¢ ${name} Ã— ${quantity} = â‚¹${itemPrice * quantity}`;
    });
    const msg = [
      "Hi! I'd like to place a Ready to Eat order ðŸ›",
      "",
      "*My Order:*",
      ...lines,
      "",
      `*Total: â‚¹${totalPrice}*`,
      "",
      "Please confirm availability and delivery time. Thank you!",
    ].join("\n");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <AnimatePresence>
      {totalCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="fixed bottom-6 left-1/2 z-30 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2"
        >
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                key="cart-expanded"
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="mb-2 overflow-hidden rounded-2xl bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)]"
              >
                <div className="border-b border-[#F0F0F0] px-4 py-3">
                  <p className="text-xs font-extrabold uppercase tracking-widest text-[#282C3F]">
                    Your Order
                  </p>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 border-b border-[#F8F8F8] px-4 py-3 last:border-0"
                    >
                      <span
                        className={`mt-0.5 h-3 w-3 shrink-0 rounded-sm border-2 ${
                          item.dish.dietType === "veg"
                            ? "border-[#3d9b6c] bg-[#3d9b6c]"
                            : "border-[#E23744] bg-[#E23744]"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#282C3F]">
                          {item.dish.name}
                          {item.variantLabel && (
                            <span className="ml-1 font-normal text-[#93959F]">
                              ({item.variantLabel})
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#686B78]">â‚¹{item.itemPrice} each</p>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-[#E23744] bg-white">
                        <button
                          type="button"
                          onClick={() => removeOne(item.id)}
                          className="flex h-7 w-7 items-center justify-center text-[#E23744] text-lg font-bold transition hover:bg-[#FFF0F1]"
                        >
                          âˆ’
                        </button>
                        <span className="min-w-[1rem] text-center text-xs font-bold text-[#282C3F]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementQuantity(item.id)}
                          className="flex h-7 w-7 items-center justify-center text-[#E23744] text-lg font-bold transition hover:bg-[#FFF0F1]"
                        >
                          +
                        </button>
                      </div>
                      <p className="w-14 text-right text-xs font-bold text-[#282C3F]">
                        â‚¹{item.itemPrice * item.quantity}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#F0F0F0] px-4 py-3">
                  <a
                    href={buildWhatsAppMessage()}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1eb558] active:scale-[0.98]"
                  >
                    <span>ðŸ›’</span>
                    Order via WhatsApp Â· â‚¹{totalPrice}
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => setIsExpanded((p) => !p)}
            className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#E23744] to-[#FF6B35] px-5 py-4 shadow-[0_8px_30px_rgba(226,55,68,0.45)] transition hover:brightness-105 active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
                {totalCount}
              </span>
              <span className="text-sm font-bold text-white">
                {totalCount} item{totalCount !== 1 ? "s" : ""} in cart
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">â‚¹{totalPrice}</span>
              <motion.span
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex"
              >
                <ChevronUp className="h-4 w-4 text-white" />
              </motion.span>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

