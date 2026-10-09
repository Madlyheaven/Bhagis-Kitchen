import { chickenPulavDishes } from "./pulavs-chicken";
import { cookerPulavItems } from "./pulavs-cooker";
import { muttonPulavDishes } from "./pulavs-mutton";
import { prawnAndVegetarianPulavDishes } from "./pulavs-prawn-veg";
import type { Dish } from "./types";

export const pulavDishes: Dish[] = [
  ...chickenPulavDishes,
  ...muttonPulavDishes,
  ...prawnAndVegetarianPulavDishes,
];

export const cookerPulavDishes: Dish[] = cookerPulavItems;

