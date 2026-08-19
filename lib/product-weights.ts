// ─── lib/product-weights.ts ───────────────────────────────────────────────────
// Maps every shelf product variant to its actual weight in GRAMS (product only).
// Packaging weight (100g per order) is added separately in the shipping
// calculation, not here.
//
// Key format:  "<product_name_lowercase_slug>|<quantity_label>"
//
// How to add new products:
//   1. Add entry: PRODUCT_WEIGHTS["product name|quantity label"] = weightInGrams
//   2. Ready to eat (food/) products are NOT in this map — they use local delivery.
// ─────────────────────────────────────────────────────────────────────────────

const PRODUCT_WEIGHTS: Record<string, number> = {
  // ── Sugar Free / Guilt-Free Sweets ─────────────────────────────────────────
  // Products are sold by weight (250g / 500g / 1kg) — actual weight = stated qty
  "sunnundalu|250g":               250,
  "sunnundalu|500g":               500,
  "sunnundalu|1kg":               1000,

  "ragi dry fruit laddu|250g":     250,
  "ragi dry fruit laddu|500g":     500,
  "ragi dry fruit laddu|1kg":     1000,

  "dry fruit laddu|250g":          250,
  "dry fruit laddu|500g":          500,
  "dry fruit laddu|1kg":          1000,

  "peanut laddu|250g":             250,
  "peanut laddu|500g":             500,
  "peanut laddu|1kg":             1000,

  "kaju katli|250g":               250,
  "kaju katli|500g":               500,
  "kaju katli|1kg":               1000,

  // Add more sugar-free products here as needed

  // ── Dry Fruit Snacks ────────────────────────────────────────────────────────
  "masala kaju|200g":              200,
  "masala kaju|400g":              400,
  "masala kaju|800g":              800,

  "poha mixture|200g":             200,
  "poha mixture|400g":             400,
  "poha mixture|800g":             800,

  "dry fruit mix|200g":            200,
  "dry fruit mix|400g":            400,
  "dry fruit mix|800g":            800,

  // Add more dry fruit variants here

  // ── Chocolates ──────────────────────────────────────────────────────────────
  // Piece-based: 15g per piece
  "mixed dry fruit choclates|10 piece":     150,  // 10 × 15g
  "mixed dry fruit choclates|15 piece":     225,
  "mixed dry fruit choclates|20 piece":     300,

  "roasted almond choclates|10 piece":      150,
  "roasted almond choclates|15 piece":      225,
  "roasted almond choclates|20 piece":      300,

  "cashew chocolates|10 piece":             150,
  "cashew chocolates|15 piece":             225,
  "cashew chocolates|20 piece":             300,

  "milky hearts ( white chocolates)|10 piece": 150,
  "milky hearts ( white chocolates)|15 piece": 225,
  "milky hearts ( white chocolates)|20 piece": 300,

  "white and brown layers|10 piece":        150,
  "white and brown layers|15 piece":        225,
  "white and brown layers|20 piece":        300,

  "desert date choclates|5 piece":           75,
  "desert date choclates|8 piece":          120,
  "desert date choclates|10 piece":         150,

  // Kunafa Bar: 350g per bar
  "dubai kunafa chocolate|1 bar":           350,
  "dubai kunafa chocolate|2 bars":          700,

  // Kunafa Bites: ~30g per bite (small, dense)
  "kunafa bites|5 piece":                   150,
  "kunafa bites|8 piece":                   240,
  "kunafa bites|10 piece":                  300,

  // ── Non-Veg Pickles (feature-flagged off, weights ready for when enabled) ───
  // ~100g per jar (stated quantity)
  "chicken pickle|100g":                    100,
  "chicken pickle|250g":                    250,
  "chicken pickle|500g":                    500,
  "mutton pickle|100g":                     100,
  "mutton pickle|250g":                     250,
  "mutton pickle|500g":                     500,
  "prawn pickle|100g":                      100,
  "prawn pickle|250g":                      250,
  "prawn pickle|500g":                      500,
};

// Packaging weight added to every order (grams)
export const PACKAGING_WEIGHT_G = 100;

/**
 * Looks up the product weight for a given cart item.
 *
 * @param productName  The product name exactly as stored in the cart
 * @param quantityLabel  The quantity string, e.g. "250g", "10 Piece", "1 Bar"
 * @returns Weight in grams, or a safe fallback of 500g if not found
 */
export function getProductWeightG(productName: string, quantityLabel: string): number {
  const key = `${productName.toLowerCase().trim()}|${quantityLabel.toLowerCase().trim()}`;
  const weight = PRODUCT_WEIGHTS[key];
  if (weight === undefined) {
    console.warn(`[product-weights] No weight found for key: "${key}" — using 500g fallback`);
    return 500; // Safe fallback — errs on the side of higher shipping cost
  }
  return weight;
}

/**
 * Calculates total shipment weight in KILOGRAMS for a cart.
 * Includes packaging weight once per order.
 *
 * @param cartItems  Array of { name, quantity, quantityLabel } items
 * @returns Total weight in kg (rounded to 2 decimal places)
 */
export function calculateTotalWeightKg(
  cartItems: Array<{ name: string; quantity: number; quantityLabel?: string }>
): number {
  let totalGrams = PACKAGING_WEIGHT_G; // packaging

  for (const item of cartItems) {
    const productWeightG = getProductWeightG(item.name, item.quantityLabel ?? "");
    totalGrams += productWeightG * item.quantity;
  }

  // Delhivery minimum chargeable weight is 500g (0.5 kg)
  const kg = totalGrams / 1000;
  return Math.round(Math.max(0.5, kg) * 100) / 100;
}
