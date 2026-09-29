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
      return `• ${name} × ${quantity} = ₹${itemPrice * quantity}`;
    });
    const msg = [
      "Hi! I'd like to place a Pulavs & Curries order 🍛",
      "",
      "*My Order:*",
      ...lines,
      "",
      `*Total: ₹${totalPrice}*`,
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
                <div className="border-b border-[#F5F5F6] px-4 py-3">
                  <p className="text-xs font-extrabold uppercase tracking-widest text-[#1C1C1C]">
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
                        <p className="truncate text-xs font-semibold text-[#1C1C1C]">
                          {item.dish.name}
                          {item.variantLabel && (
                            <span className="ml-1 font-normal text-[#9A9A9A]">
                              ({item.variantLabel})
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#696969]">₹{item.itemPrice} each</p>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-[#E23744] bg-white">
                        <button
                          type="button"
                          onClick={() => removeOne(item.id)}
                          className="flex h-7 w-7 items-center justify-center text-lg font-bold text-[#E23744] transition hover:bg-[#FFF1F2]"
                        >
                          −
                        </button>
                        <span className="min-w-[1rem] text-center text-xs font-bold text-[#1C1C1C]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementQuantity(item.id)}
                          className="flex h-7 w-7 items-center justify-center text-lg font-bold text-[#E23744] transition hover:bg-[#FFF1F2]"
                        >
                          +
                        </button>
                      </div>
                      <p className="w-14 text-right text-xs font-bold text-[#1C1C1C]">
                        ₹{item.itemPrice * item.quantity}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#F5F5F6] px-4 py-3">
                  <a
                    href={buildWhatsAppMessage()}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1eb558] active:scale-[0.98]"
                  >
                    <span>🛒</span>
                    Order via WhatsApp · ₹{totalPrice}
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => setIsExpanded((p) => !p)}
            className="flex w-full items-center justify-between rounded-lg bg-[#E23744] px-5 py-4 shadow-[0_8px_24px_rgba(40,106,74,0.28)] transition hover:bg-[#C62835] active:scale-[0.98]"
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
              <span className="text-sm font-bold text-white">₹{totalPrice}</span>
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

