import { getAllProductContent, slugifyProductName } from "@/lib/product-content";
import { getShelfCouponOptionId } from "@/lib/shelf-product-coupon";

export type ProductCouponProduct = {
  id: string;
  name: string;
  category: string;
  options: { id: string; label: string; price: number }[];
};

export function getProductCouponCatalog(): ProductCouponProduct[] {
  return getAllProductContent().map((product) => {
    const slug = slugifyProductName(product.name);
    return {
      id: slug,
      name: product.name,
      category: product.category,
      options: product.priceOptions.map((option) => ({
        id: getShelfCouponOptionId(slug, option.quantity),
        label: option.quantity,
        price: option.price,
      })),
    };
  });
}
