"use client";

import { Button } from "@/components/ui/button";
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
  const { addItem } = useCart();

  return (
    <Button
      onClick={() =>
        addItem({
          id,
          name,
          price,
          category,
        })
      }
      className={className}
    >
      Add to Cart
    </Button>
  );
}
