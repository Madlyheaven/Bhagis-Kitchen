"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { useFoodCart } from "@/lib/food/cart";

type CartSheetProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function CartSheet({ isOpen, onClose }: CartSheetProps) {
  const {
    items,
    totalCount,
    totalPrice,
    incrementQuantity,
    removeOne,
    removeItem,
  } = useFoodCart();

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-hidden={!isOpen}
        aria-label="Pulavs & Curries cart"
        inert={!isOpen}
        className={`fixed right-0 top-0 z-50 flex h-full w-80 flex-col bg-white shadow-2xl transition-transform duration-300 ease-out will-change-transform md:w-96 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex min-h-20 items-center justify-between border-b border-[#E9E9EB] px-5 py-4">
          <div>
            <h2 className="text-xl font-bold text-[#1C1C1C]">
              Today&apos;s Order
            </h2>
            <p className="mt-1 text-xs font-medium text-[#696969]">
              {totalCount} item{totalCount !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E9EB] text-[#696969] transition hover:border-[#C62835] hover:bg-[#FFF1F2] hover:text-[#C62835]"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#F8F8F8] px-4 py-4 sm:px-5">
          {items.length === 0 ? (
            <div className="flex h-full min-h-80 flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1F2] text-[#C62835]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#1C1C1C]">
                Your plate is empty
              </h3>
              <p className="mt-2 max-w-64 text-sm leading-6 text-[#696969]">
                Add a dish from the menu to start your order.
              </p>
              <Link
                href="/food/all"
                onClick={onClose}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#D32F2F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C62835]"
              >
                Browse menu
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map(
                ({
                  id,
                  dish,
                  variantLabel,
                  addOns,
                  customization,
                  quantity,
                  itemPrice,
                }) => (
                  <article
                    key={id}
                    className="border border-[#E9E9EB] bg-white p-4 shadow-[0_4px_16px_rgba(28,28,28,0.04)]"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-2xl ${dish.gradient}`}
                        aria-hidden="true"
                      >
                        {dish.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C62835]">
                          {dish.category}
                        </p>
                        <h3 className="mt-1 text-sm font-bold leading-5 text-[#1C1C1C]">
                          {dish.name}
                          {variantLabel ? (
                            <span className="ml-1 font-semibold text-[#696969]">
                              ({variantLabel})
                            </span>
                          ) : null}
                        </h3>
                        {addOns?.length ? (
                          <p className="mt-1 text-xs leading-5 text-[#696969]">
                            Add-ons:{" "}
                            {addOns.map((addOn) => addOn.name).join(", ")}
                          </p>
                        ) : null}
                        {customization ? (
                          <p className="mt-1 text-xs italic leading-5 text-[#696969]">
                            &quot;{customization}&quot;
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(id)}
                        className="shrink-0 text-xs font-semibold text-[#9A9A9A] transition hover:text-[#C62835]"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#F0F0F0] pt-3">
                      <div className="inline-flex h-9 items-center overflow-hidden rounded-full border border-[#F1B8BD] bg-white">
                        <button
                          type="button"
                          onClick={() => removeOne(id)}
                          className="flex h-full w-10 items-center justify-center text-[#C62835] transition hover:bg-[#FFF1F2]"
                          aria-label={`Decrease ${dish.name} quantity`}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-9 text-center text-sm font-bold text-[#1C1C1C]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementQuantity(id)}
                          className="flex h-full w-10 items-center justify-center text-[#C62835] transition hover:bg-[#FFF1F2]"
                          aria-label={`Increase ${dish.name} quantity`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-base font-bold text-[#1C1C1C]">
                        Rs.{itemPrice * quantity}
                      </p>
                    </div>
                  </article>
                ),
              )}
            </div>
          )}
        </div>

        <footer className="border-t border-[#E9E9EB] bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-5">
          <OfferProgressBar
            store="food"
            className="mb-4"
            collapsible
            placement="cart"
          />
          {items.length > 0 ? (
            <Link
              href="/food/checkout"
              onClick={onClose}
              className="flex min-h-12 w-full items-center justify-between rounded-lg bg-[#D32F2F] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(226,55,68,0.22)] transition hover:bg-[#C62835] active:scale-[0.99]"
            >
              <span>Proceed to checkout</span>
              <span className="flex items-center gap-2">
                Rs.{totalPrice}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="min-h-12 w-full cursor-not-allowed rounded-lg bg-[#D5D5D5] px-5 py-3 text-sm font-bold text-white"
            >
              Proceed to checkout
            </button>
          )}
        </footer>
      </aside>
    </>
  );
}
