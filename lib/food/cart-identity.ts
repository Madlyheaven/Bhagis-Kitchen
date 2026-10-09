export type FoodCartIdentityOptions = {
  variantLabel?: string | null;
  bonePreference?: "bone" | "boneless";
  orderByKg?: boolean;
  customization?: string | null;
};

function normalizeIdentityValue(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Builds a cart key from the selected product configuration.
 *
 * The standard menu configuration deliberately resolves to the dish ID so an
 * item added from a category card is the same item on its product page. Only
 * selections that change price or fulfilment receive additional key segments.
 */
export function getFoodCartItemId(
  dishId: string,
  options: FoodCartIdentityOptions = {},
) {
  const segments = [dishId];
  const variantLabel = options.variantLabel?.trim();
  const customization = options.customization?.trim();

  if (options.orderByKg) segments.push("size:1kg");
  if (variantLabel) {
    segments.push(`variant:${normalizeIdentityValue(variantLabel)}`);
  }
  if (options.bonePreference === "boneless") {
    segments.push("meat:boneless");
  }
  if (customization) {
    segments.push(`note:${normalizeIdentityValue(customization)}`);
  }

  return segments.join("--");
}
