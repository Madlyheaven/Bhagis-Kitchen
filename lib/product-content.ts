import {
  guiltFreeSweets,
  type ProductContentEntry,
} from "@/data/products/guilt-free-sweets";
import { chocolates } from "@/data/products/chocolates";
import { dryFruitSnacks } from "@/data/products/dry-fruit-snacks";
import { hairOils } from "@/data/products/hair-oils";
import { maltsAndMixes } from "@/data/products/malts-and-mixes";
import { nonVegPickles } from "@/data/products/non-veg-pickles";
import { spicesAndPowders } from "@/data/products/spices-and-powders";
import { vegPickles } from "@/data/products/veg-pickles";

const productContentEntries = [
  ...guiltFreeSweets,
  ...dryFruitSnacks,
  ...spicesAndPowders,
  ...maltsAndMixes,
  ...chocolates,
  ...vegPickles,
  ...nonVegPickles,
  ...hairOils,
];

export const slugifyProductName = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/['\".,]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const productContentBySlug = new Map<string, ProductContentEntry>(
  productContentEntries.map((entry) => [slugifyProductName(entry.name), entry]),
);

export function getAllProductContent() {
  return productContentEntries;
}

export function getProductContentBySlug(slug: string) {
  return productContentBySlug.get(slugifyProductName(slug));
}

export function getProductHref(name: string) {
  return `/products/${slugifyProductName(name)}`;
}

export function getProductContent(product: {
  slug?: string | null;
  name?: string | null;
}) {
  const bySlug = product.slug ? productContentBySlug.get(slugifyProductName(product.slug)) : undefined;

  if (bySlug) {
    return bySlug;
  }

  return product.name ? productContentBySlug.get(slugifyProductName(product.name)) : undefined;
}

export type { ProductContentEntry };




