// ─── Bhagi's Kitchen — Chocolate Sale Logic ──────────────────────────────────
// Sale: 50% off ALL chocolates EXCEPT Dubai Kunafa, Kunafa Bites, Desert Dates
// Window: 25 Jul 2026 00:00:01 IST → 31 Jul 2026 23:59:59 IST

// IST = UTC+5:30
// 25 Jul 00:00:01 IST = 24 Jul 18:30:01 UTC
// 31 Jul 23:59:59 IST = 31 Jul 18:29:59 UTC
const SALE_START_UTC = new Date("2026-07-24T18:30:01.000Z");
const SALE_END_UTC   = new Date("2026-07-31T18:29:59.000Z");

/**
 * Product names (exact match, lowercase) that are EXCLUDED from the chocolate sale.
 */
const SALE_EXCLUDED_NAMES = [
  "dubai kunafa chocolate",
  "kunafa bites",
  "desert date choclates",
];

export function isChocolateSaleActive(): boolean {
  const now = new Date();
  return now >= SALE_START_UTC && now <= SALE_END_UTC;
}

/**
 * Returns true if the given product name is eligible for the chocolate sale discount.
 * Excludes Dubai Kunafa Chocolate, Kunafa Bites, and Desert Date Chocolates.
 */
export function isEligibleForChocolateSale(productName: string): boolean {
  const lower = productName.toLowerCase();
  return !SALE_EXCLUDED_NAMES.some((excluded) => lower.includes(excluded));
}

/**
 * Returns the sale-discounted price (50% off) if the sale is active and the
 * product is eligible. Otherwise returns the original price.
 */
export function getChocolateSalePrice(
  originalPrice: number,
  productName: string,
): { price: number; isOnSale: boolean; originalPrice: number } {
  if (isChocolateSaleActive() && isEligibleForChocolateSale(productName)) {
    return {
      price: Math.floor(originalPrice * 0.5),
      isOnSale: true,
      originalPrice,
    };
  }
  return { price: originalPrice, isOnSale: false, originalPrice };
}

/**
 * Sale badge text shown in the UI during active sale window.
 */
export const CHOCOLATE_SALE_BADGE = "🍫 50% OFF";
export const CHOCOLATE_SALE_LABEL = "July Chocolate Sale";
export const CHOCOLATE_SALE_END_DISPLAY = "31st July 2026";
