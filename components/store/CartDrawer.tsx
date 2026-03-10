"use client";

import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";

type CartDrawerProps = {
  open: boolean;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
};

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => onOpenChange(false)}
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-80 flex-col bg-white shadow-2xl transition-transform duration-300 md:w-96 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-base font-semibold">🛒 Shopping Cart</h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="text-lg text-[#7A9580]"
          >
            ✕
          </button>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-sm text-[#7A9580]">
          <div className="text-5xl">🛒</div>
          <p>Your cart is empty</p>
          <Link
            href="/"
            onClick={() => onOpenChange(false)}
            className="mt-1 inline-flex rounded-full bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
          >
            Continue shopping
          </Link>
        </div>
        <footer className="border-t px-5 py-4">
          <div className="mb-3 flex items-center justify-between text-sm font-semibold">
            <span>Subtotal</span>
            <span>Rs. 0.00</span>
          </div>
          <button
            type="button"
            className="w-full rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-bold text-white"
          >
            Proceed to checkout
          </button>
        </footer>
      </aside>
    </>
  );
}

