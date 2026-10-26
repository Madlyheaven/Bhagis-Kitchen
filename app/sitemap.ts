import type { MetadataRoute } from "next";
import { foodMenu, categoryToSlug, foodCategories } from "@/data/food-menu";
import { getAllProductContent, slugifyProductName } from "@/lib/product-content";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/food/all",
    ...foodCategories.map((category) => `/food/category/${categoryToSlug(category)}`),
    ...foodMenu.map((dish) => `/food/${dish.id}`),
    "/products",
    ...getAllProductContent().map((product) =>
      `/products/${slugifyProductName(product.name)}`,
    ),
    "/faq",
    "/contact-us",
    "/food/rewards",
    "/privacy-policy",
    "/refund-policy",
    "/shipping-policy",
    "/terms-of-service",
  ];

  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
