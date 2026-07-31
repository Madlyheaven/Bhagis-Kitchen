"use client";

import { useCart } from "@/components/store/CartProvider";

type ProductAddToCartButtonProps = {
  id: string;
  name: string;
  price: number;
  category: string;
  className?: string;
};

export function ProductAddToCartButton({
  id,
  name,
  price,
  category,
  className,
}: ProductAddToCartButtonProps) {
  const { items, addItem, updateQuantity } = useCart();

  const cartItem = items.find((entry) => entry.id === id);
  const quantity = cartItem?.quantity ?? 0;

  if (quantity > 0) {
    // ── Quantity stepper: shown when the product is already in the cart ──────
    return (
      <div
        className="animate-stepper-pop inline-flex items-center justify-between overflow-hidden rounded-full border border-[#1B4332] bg-[#1B4332] shadow-md min-w-[120px] h-[34px]"
        onClick={(e) => e.preventDefault()}
      >
        <button
          type="button"
          aria-label="Remove one"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            updateQuantity(id, quantity - 1);
          }}
          className="flex h-8 w-8 items-center justify-center text-white transition-colors hover:bg-[#2D6A4F] active:bg-[#0d2b1d] text-sm font-bold"
        >
          −
        </button>
        <span className="min-w-[1.5rem] text-center text-[12px] font-extrabold text-white">
          {quantity}
        </span>
        <button
          type="button"
          aria-label="Add one more"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            updateQuantity(id, quantity + 1);
          }}
          className="flex h-8 w-8 items-center justify-center text-white transition-colors hover:bg-[#2D6A4F] active:bg-[#0d2b1d] text-sm font-bold"
        >
          +
        </button>
      </div>
    );
  }

  // ── Add to Cart button: shown when the product is NOT in the cart ─────────
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addItem({ id, name, price, category });
      }}
      className={className}
    >
      Add to Cart
    </button>
  );
}
