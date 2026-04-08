import { notFound } from "next/navigation";
import { ProductAccordions } from "@/components/store/ProductAccordions";
import { ProductAddToCartButton } from "@/components/store/ProductAddToCartButton";
import { ProductFaqs } from "@/components/store/ProductFaqs";
import { ProductImageGallery } from "@/components/store/ProductImageGallery";
import { getProductFaqs } from "@/lib/product-faqs";
import {
  getAllProductContent,
  getProductContent,
  getProductContentBySlug,
  slugifyProductName,
} from "@/lib/product-content";

type ProductPageProps = {
  params: { slug: string };
};

type DbProduct = {
  name: string;
  slug: string;
  description: string | null;
  category: string;
  images: string[];
  price: string;
};

export async function generateStaticParams() {
  return getAllProductContent().map((product) => ({
    slug: slugifyProductName(product.name),
  }));
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = params;
  const productContentBySlug = getProductContentBySlug(slug);
  const dbProduct = await getDbProduct(slug);
  const productContent =
    productContentBySlug ?? (dbProduct ? getProductContent(dbProduct) : undefined);

  if (!productContent && !dbProduct) {
    notFound();
  }

  const name = productContent?.name ?? dbProduct?.name ?? "Product";
  const category = productContent?.category ?? dbProduct?.category ?? "Bhagi's Kitchen";
  const description =
    productContent?.description ??
    dbProduct?.description ??
    "Explore this Bhagi's Kitchen product for complete details.";
  const images = dbProduct?.images ?? [];
  const priceOptions =
    productContent?.priceOptions ??
    (dbProduct
      ? [{ quantity: "Pack", price: Number(dbProduct.price) }]
      : []);
  const startingPrice = priceOptions.length
    ? Math.min(...priceOptions.map((option) => option.price))
    : 0;
  const faqs = productContent ? getProductFaqs(productContent) : [];

  return (
    <main className="bg-[#FFFDF7] py-8 sm:py-10">
      <div className="site-container">
        <div className="grid gap-8 lg:grid-cols-[1.05fr,0.95fr] lg:items-start">
          <section>
            <ProductImageGallery
              name={name}
              category={category}
              images={images}
            />
          </section>

          <section className="space-y-6">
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

              {priceOptions.length ? (
                <div className="mt-6 flex flex-wrap gap-3">
                  {priceOptions.map((option) => (
                    <div
                      key={option.quantity}
                      className="rounded-2xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-3"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A9580]">
                        {option.quantity}
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-[#1A2614]">
                        Rs. {option.price}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-4">
                {startingPrice ? (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A9580]">
                      Starting At
                    </p>
                    <p className="text-3xl font-extrabold text-[#101A0D]">
                      Rs. {startingPrice}
                    </p>
                  </div>
                ) : null}

                <ProductAddToCartButton
                  id={slugifyProductName(name)}
                  name={name}
                  price={startingPrice}
                  category={category}
                  className="rounded-full bg-[#1B4332] px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F]"
                />
              </div>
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
        </div>

        {faqs.length ? <ProductFaqs faqs={faqs} /> : null}
      </div>
    </main>
  );
}

async function getDbProduct(slug: string): Promise<DbProduct | null> {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  try {
    const [{ eq }, { products }, { db }] = await Promise.all([
      import("drizzle-orm"),
      import("@/drizzle/schema"),
      import("@/lib/db"),
    ]);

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
