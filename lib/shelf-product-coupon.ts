export const SHELF_PRODUCT_COUPON_CODE = /^GIFT-[A-F0-9]{20}$/;

export type ShelfCouponOffer = { id: string; name: string; price: number };

export function getShelfCouponOptionId(slug: string, quantityLabel: string) {
  return JSON.stringify([slug, quantityLabel]);
}

export function getFreeShelfItem(
  cartOptionIds: Iterable<string>,
  offers: readonly ShelfCouponOffer[],
): ShelfCouponOffer | null {
  const inCart = new Set(cartOptionIds);
  let cheapest: ShelfCouponOffer | null = null;

  for (const offer of offers) {
    if (!inCart.has(offer.id)) continue;
    if (!cheapest || offer.price < cheapest.price) cheapest = offer;
  }
  return cheapest;
}
