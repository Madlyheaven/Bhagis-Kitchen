import { comboDishes } from "./food-menu/combos";
import { curryDishes } from "./food-menu/curries";
import { cookerPulavDishes, pulavDishes } from "./food-menu/pulavs";
import { starterDishes } from "./food-menu/starters";
import type { Dish, DishCategory } from "./food-menu/types";

export * from "./food-menu/types";
export { getComboReferencePrice, getDishSavings } from "./food-menu/pricing";

export const foodMenu: Dish[] = [
  ...starterDishes,
  ...pulavDishes,
  ...curryDishes,
  ...cookerPulavDishes,
  ...comboDishes,
];

export const foodCategories: DishCategory[] = [
  "Starters & Fry Items",
  "Pulavs",
  "Curries & Gravies",
  "Combos",
];

export const categoryEmoji: Record<DishCategory, string> = {
  "Starters & Fry Items": "🍗",
  Pulavs: "🍚",
  "Curries & Gravies": "🍛",
  Combos: "🎁",
};

export function categoryToSlug(cat: string): string {
  if (cat === "Starters & Fry Items" || cat === "Starters &amp; Fry Items")
    return "starters-fry-items";
  if (cat === "Pulavs") return "pulavs";
  if (cat === "Curries & Gravies" || cat === "Curries &amp; Gravies")
    return "curries-gravies";
  if (cat === "Combo Cravings" || cat === "Combos") return "combos";

  // Fallback
  return cat
    .toLowerCase()
    .replace(/\s*&\s*/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}
