"use client";

import { Button } from "@/components/ui/button";
import { addItemToCart } from "@/lib/cart";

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
  return (
    <Button
      onClick={() =>
        addItemToCart({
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
