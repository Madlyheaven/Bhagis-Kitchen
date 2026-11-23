import { getProductCouponCatalog } from "@/lib/product-coupon-catalog";
import ProductCouponPicker from "./product-picker";

export default function AdminCouponsPage() {
  const catalog = getProductCouponCatalog();

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
      <h1 className="text-3xl font-black tracking-tight text-white">Coupons</h1>
      <p className="mt-2 text-sm text-slate-400">
        Create private, single-use Shelf Collection codes. Each code is valid for seven days.
      </p>
      <ProductCouponPicker catalog={catalog} />
    </main>
  );
}
