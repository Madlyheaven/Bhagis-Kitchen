import type { Dish } from "./types";

export function getComboReferencePrice(dish: Dish): number | null {
  if (dish.comboItems?.length) {
    return dish.comboItems.reduce(
      (total, item) => total + item.referencePrice,
      0,
    );
  }
  return dish.originalPrice ?? null;
}

export function getDishSavings(dish: Dish, sellingPrice = dish.price): number {
  const referencePrice = getComboReferencePrice(dish);
  return referencePrice && referencePrice > sellingPrice
    ? referencePrice - sellingPrice
    : 0;
}

