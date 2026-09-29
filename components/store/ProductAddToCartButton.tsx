"use client";

import { useCart } from "@/components/store/CartProvider";

type ProductAddToCartButtonProps = {
  id: string;
  name: string;
  price: number;
  category: string;
  /** Variant label e.g. '250g', '10 Piece' — stored on cart item for display and weight lookup */
  quantityLabel?: string;
  /** Net product weight in grams for this variant (excl. packaging) — used for shipping calculation */
  weightGrams?: number;
  slug?: string;
  className?: string;
};

export function ProductAddToCartButton({
  id,
  name,
  price,
  category,
  quantityLabel,
  weightGrams,
  slug,
  className,
}: ProductAddToCartButtonProps) {
  const { items, addItem, updateQuantity } = useCart();

  const cartItem = items.find((entry) => entry.id === id);
  const quantity = cartItem?.quantity ?? 0;

  if (quantity > 0) {
    // ── Quantity stepper: shown when the product is already in the cart ──────
    return (
      <div
        className="animate-stepper-pop inline-flex items-center justify-between overflow-hidden rounded-full border-2 border-[#1B4332] bg-[#1B4332] h-8 min-w-[72px]"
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
          className="flex h-full w-6 items-center justify-center text-white transition-colors hover:bg-[#2D6A4F] active:bg-[#0d2b1d] text-sm font-bold"
        >
          −
        </button>
        <span className="flex-1 text-center text-[11px] font-extrabold text-white">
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
          className="flex h-full w-6 items-center justify-center text-white transition-colors hover:bg-[#2D6A4F] active:bg-[#0d2b1d] text-sm font-bold"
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
        addItem({
          id,
          name,
          price,
          category,
          quantityLabel,
          weightGrams,
          slug,
        });
      }}
      className={className}
    >
      Add
    </button>
  );
}
