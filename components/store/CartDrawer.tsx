"use client";

import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import type { CartItem } from "@/lib/store/cart";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";

type CartDrawerProps = {
  open: boolean;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
  items: CartItem[];
  subtotal: number;
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
};

export function CartDrawer({
  open,
  onOpenChange,
  items,
  subtotal,
  onRemoveItem,
  onUpdateQuantity,
}: CartDrawerProps) {
  const canProceedToCheckout = items.length > 0 && subtotal > 0;

  return (
    <>
      <div
        aria-hidden="true"
        className={
          "fixed inset-0 z-40 bg-black/40 transition-opacity " +
          (open ? "opacity-100" : "pointer-events-none opacity-0")
        }
        onClick={() => onOpenChange(false)}
      />
      <aside
        aria-hidden={!open}
        aria-label="Shopping cart"
        inert={!open}
        className={
          "fixed right-0 top-0 z-50 flex h-full w-80 flex-col bg-white shadow-2xl transition-transform duration-300 md:w-96 " +
          (open ? "translate-x-0" : "translate-x-full")
        }
      >
        <header className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-base font-semibold">Shopping Cart</h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="text-lg text-[#7A9580]"
            aria-label="Close cart"
          >
            ×
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm text-[#7A9580]">
              {/* Empty cart illustration */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 120 120"
                className="w-28 h-28 opacity-80"
                fill="none"
              >
                {/* Cart body */}
                <rect
                  x="28"
                  y="52"
                  width="64"
                  height="38"
                  rx="8"
                  fill="#D8F3DC"
                  stroke="#1B4332"
                  strokeWidth="3"
                />
                {/* Cart front face detail */}
                <rect
                  x="34"
                  y="60"
                  width="52"
                  height="22"
                  rx="4"
                  fill="#B7E4C7"
                />
                {/* Handle */}
                <path
                  d="M14 28h8l12 36h52l8-28H36"
                  stroke="#1B4332"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Wheels */}
                <circle cx="46" cy="96" r="6" fill="#1B4332" />
                <circle cx="46" cy="96" r="3" fill="#D8F3DC" />
                <circle cx="74" cy="96" r="6" fill="#1B4332" />
                <circle cx="74" cy="96" r="3" fill="#D8F3DC" />
                {/* Empty dashes inside cart */}
                <line
                  x1="44"
                  y1="68"
                  x2="56"
                  y2="68"
                  stroke="#40916C"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <line
                  x1="44"
                  y1="74"
                  x2="64"
                  y2="74"
                  stroke="#40916C"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Sad face dot */}
                <circle cx="60" cy="38" r="3" fill="#40916C" opacity="0.5" />
              </svg>
              <div className="text-4xl font-black text-[#1B4332]">Cart</div>
              <p>Your cart is empty</p>
              <Link
                href="/products"
                onClick={() => onOpenChange(false)}
                className="mt-1 inline-flex rounded-full bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
              >
                Continue shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#D4E8DA] bg-[#F9F5ED] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A9580]">
                        {item.category ?? "Product"}
                      </p>
                      <h3 className="mt-1 text-sm font-bold text-[#1A2614]">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-[#1B4332]">
                        Rs. {item.price}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="text-xs font-semibold text-[#7A9580] hover:text-[#1A2614]"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-[#D4E8DA] bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(item.id, item.quantity - 1)
                        }
                        className="px-3 py-1 text-sm font-bold text-[#1B4332]"
                      >
                        -
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold text-[#1A2614]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(item.id, item.quantity + 1)
                        }
                        className="px-3 py-1 text-sm font-bold text-[#1B4332]"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-sm font-bold text-[#1A2614]">
                      Rs. {item.price * item.quantity}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <footer className="border-t px-4 py-3">
          {/* Offer progress bar — always visible */}
          <OfferProgressBar className="mb-3" collapsible placement="cart" />

          <div className="mb-3 flex items-center justify-between text-sm font-semibold">
            <span>Subtotal</span>
            <span>Rs. {subtotal.toFixed(2)}</span>
          </div>
          {canProceedToCheckout ? (
            <Link
              href="/checkout"
              onClick={() => onOpenChange(false)}
              className="block w-full rounded-xl bg-[#1B4332] px-4 py-3 text-center text-sm font-bold text-white"
            >
              Proceed to checkout
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="block w-full cursor-not-allowed rounded-xl bg-[#B7C8BB] px-4 py-3 text-center text-sm font-bold text-white/80"
            >
              Proceed to checkout
            </button>
          )}
        </footer>
      </aside>
    </>
  );
}
