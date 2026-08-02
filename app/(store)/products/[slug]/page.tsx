import { notFound } from "next/navigation";
import { ProductAccordions } from "@/components/store/ProductAccordions";
import { ProductFaqs } from "@/components/store/ProductFaqs";
import { ProductImageGallery, ProductReviewsPanel } from "@/components/store/ProductImageGallery";
import { ProductPurchasePanel } from "@/components/store/ProductPurchasePanel";
import { getProductFaqs } from "@/lib/product-faqs";
import {
  getAllProductContent,
  getProductContent,
  getProductContentBySlug,
  slugifyProductName,
} from "@/lib/product-content";

// Statically generated pages (via generateStaticParams) are always cached.
// This revalidate covers the rare fallback case: a slug that exists in D1 but
// not in the static content files — re-render it at most once per hour.
export const revalidate = 3600;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

type DbProduct = {
  name: string;
  slug: string;
  description: string | null;
  price: number;
};

export async function generateStaticParams() {
  return getAllProductContent().map((product) => ({
    slug: slugifyProductName(product.name),
  }));
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const productContentBySlug = getProductContentBySlug(slug);
  const dbProduct = await getDbProduct(slug);
  const productContent =
    productContentBySlug ??
    (dbProduct ? getProductContent(dbProduct) : undefined);

  if (!productContent && !dbProduct) {
    notFound();
  }

  const name = productContent?.name ?? dbProduct?.name ?? "Product";
  const category =
    productContent?.category ?? "Bhagi's Kitchen";
  const description =
    productContent?.description ??
    dbProduct?.description ??
    "Explore this Bhagi's Kitchen product for complete details.";
  const images: string[] = [];
  const priceOptions =
    productContent?.priceOptions ??
    (dbProduct ? [{ quantity: "Pack", price: Number(dbProduct.price) }] : []);
  const faqs = productContent ? getProductFaqs(productContent) : [];

  return (
    <main className="bg-[#FFFDF7] py-8 sm:py-10">
      <div className="site-container">
        <div className="flex flex-col gap-8 md:grid md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] md:items-start lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          {/* Left: Image, thumbnails */}
          <section className="order-1 md:max-w-[28rem] flex flex-col md:col-start-1 md:row-start-1">
            <ProductImageGallery
              name={name}
              category={category}
              images={images}
            />
          </section>

          {/* Right: Title, Description, Variants, Price */}
          <section className="order-2 space-y-6 md:col-start-2 md:row-span-2">
            <div className="rounded-[30px] bg-white p-6 shadow-[0_18px_45px_rgba(27,67,50,0.06)] sm:p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#40916C]">
                {category}
              </p>
              <h1 className="mt-3 font-serif text-3xl font-semibold text-[#101A0D] sm:text-4xl">
                {name}
              </h1>
              <p className="mt-4 text-base leading-8 text-[#4F664E]">
                {description}
              </p>

              {productContent?.healthBenefits?.length ? (
                <div className="mt-6">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A9580]">
                    Health Benefits
                  </h2>
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {productContent.healthBenefits.map((benefit) => (
                      <li
                        key={benefit}
                        className="rounded-2xl bg-[#F0FAF3] px-4 py-3 text-sm leading-6 text-[#35533B]"
                      >
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <ProductPurchasePanel
                name={name}
                category={category}
                priceOptions={priceOptions}
              />
            </div>

            {productContent ? (
              <ProductAccordions
                description={
                  <p className="text-base leading-8 text-[#4F664E]">
                    {productContent.description}
                  </p>
                }
                howToUse={
                  <ol className="space-y-3">
                    {productContent.howToUse.map((step, index) => (
                      <li key={step} className="flex gap-3">
                        <span className="min-w-6 font-semibold text-[#1B4332]">
                          {index + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                }
                ingredients={
                  <div className="flex flex-wrap gap-2">
                    {productContent.ingredients.map((ingredient) => (
                      <span
                        key={ingredient}
                        className="rounded-full border border-[#D4E8DA] bg-[#FFFDF7] px-3 py-1.5 text-sm font-medium text-[#35533B]"
                      >
                        {ingredient}
                      </span>
                    ))}
                  </div>
                }
                storageInfo={
                  <p className="text-base leading-8 text-[#4F664E]">
                    {productContent.storageInformation}
                  </p>
                }
              />
            ) : null}
          </section>

          {/* Reviews Panel */}
          <section className="order-3 md:max-w-[28rem] flex flex-col md:col-start-1 md:row-start-2">
            <ProductReviewsPanel reviews={productContent?.reviews ?? []} />
          </section>
        </div>

        {faqs.length ? <ProductFaqs faqs={faqs} /> : null}
      </div>
    </main>
  );
}


async function getDbProduct(slug: string): Promise<DbProduct | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const d1 = (env as any).DB as any;
    if (!d1) return null;

    const [{ eq }, { products }, { getDb }] = await Promise.all([
      import("drizzle-orm"),
      import("@/drizzle/schema"),
      import("@/lib/db"),
    ]);

    const db = getDb(d1);
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);

    return product ?? null;
  } catch {
    return null;
  }
}

