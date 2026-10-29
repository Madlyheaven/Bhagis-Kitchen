import {
  sugarFreeSweets,
  type ProductContentEntry,
} from "@/data/products/sugar-free-sweets";
import { chocolates } from "@/data/products/chocolates";
import { mixtures } from "@/data/products/mixtures";
import { hairOils } from "@/data/products/hair-oils";
import { nonVegPickles } from "@/data/products/non-veg-pickles";
import {
  SHOW_HAIR_OILS,
  SHOW_MIXTURES,
  SHOW_NON_VEG_PICKLES,
} from "@/lib/feature-flags";

const productContentEntries = [
  ...sugarFreeSweets,
  ...(SHOW_MIXTURES ? mixtures : []),
  ...chocolates,
  ...(SHOW_NON_VEG_PICKLES ? nonVegPickles : []),
  ...(SHOW_HAIR_OILS ? hairOils : []),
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
  const bySlug = product.slug
    ? productContentBySlug.get(slugifyProductName(product.slug))
    : undefined;

  if (bySlug) {
    return bySlug;
  }

  return product.name
    ? productContentBySlug.get(slugifyProductName(product.name))
    : undefined;
}

export type { ProductContentEntry };
