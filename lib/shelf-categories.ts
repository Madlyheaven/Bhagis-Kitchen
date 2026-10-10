export type ShelfCategoryMeta = {
  title: string;
  query: string;
  badge: string;
  eyebrow: string;
  tagline: string;
  aliases?: readonly string[];
};

export const SHELF_CATEGORIES: readonly ShelfCategoryMeta[] = [
  {
    title: "Sugar Free Sweets",
    query: "Sugar Free Sweets",
    badge: "SF",
    eyebrow: "Naturally sweetened",
    tagline:
      "No refined sugar is used—only traditional sweeteners such as jaggery and naturally sweet ingredients.",
    aliases: ["Sugar Free"],
  },
  {
    title: "Mixtures",
    query: "Mixtures",
    badge: "MX",
    eyebrow: "Wholesome snacking",
    tagline:
      "Nuts, dry fruits, and familiar ingredients in every satisfying bite.",
    aliases: ["Dry Fruit Snacks"],
  },
  {
    title: "Chocolates",
    query: "Chocolates",
    badge: "CH",
    eyebrow: "Pure indulgence",
    tagline:
      "Handcrafted chocolate treats made for gifting, sharing, and everyday joy.",
  },
  {
    title: "Non Veg Pickles",
    query: "Non Veg Pickles",
    badge: "NV",
    eyebrow: "Bold and homestyle",
    tagline:
      "Slow-crafted meat pickles layered with deep spice and traditional flavour.",
  },
  {
    title: "Hair Oils",
    query: "Hair Oils",
    badge: "HO",
    eyebrow: "Natural care",
    tagline:
      "Traditional botanical blends made for deeply nourishing hair rituals.",
  },
];

const normalizeCategory = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function getShelfCategoryMeta(value: string) {
  const normalizedValue = normalizeCategory(value);

  return SHELF_CATEGORIES.find((category) =>
    [category.title, category.query, ...(category.aliases ?? [])].some(
      (candidate) => normalizeCategory(candidate) === normalizedValue,
    ),
  );
}
