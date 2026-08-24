

const SALE_START_UTC = new Date("2026-07-24T18:30:01.000Z");
const SALE_END_UTC = new Date("2026-07-31T18:29:59.000Z");

const SALE_EXCLUDED_NAMES = [
  "dubai kunafa chocolate",
  "kunafa bites",
  "desert date choclates",
];

export function isChocolateSaleActive(): boolean {
  const now = new Date();
  return now >= SALE_START_UTC && now <= SALE_END_UTC;
}


export function isEligibleForChocolateSale(productName: string): boolean {
  const lower = productName.toLowerCase();
  return !SALE_EXCLUDED_NAMES.some((excluded) => lower.includes(excluded));
}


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


export const CHOCOLATE_SALE_BADGE = "🍫 50% OFF";
export const CHOCOLATE_SALE_LABEL = "July Chocolate Sale";
export const CHOCOLATE_SALE_END_DISPLAY = "31st July 2026";
