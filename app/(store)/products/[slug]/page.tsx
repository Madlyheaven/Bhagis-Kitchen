import { notFound } from "next/navigation";
import { BackButton } from "@/components/shared/BackButton";
import { ProductAccordions } from "@/components/store/ProductAccordions";
import { ProductFaqs } from "@/components/store/ProductFaqs";
import { ProductImageGallery } from "@/components/store/ProductImageGallery";
import { ProductPurchasePanel } from "@/components/store/ProductPurchasePanel";
import { ProductReviews } from "@/components/shared/ProductReviews";
import { getProductFaqs } from "@/lib/product-faqs";
import {
  getAllProductContent,
  getProductContentBySlug,
  slugifyProductName,
} from "@/lib/product-content";

// Statically generated pages (via generateStaticParams) are always cached.
// This revalidate covers the rare fallback case: a slug that exists in D1 but
// not in the static content files — re-render it at most once per hour.
export const revalidate = 3600;
export const dynamicParams = false;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllProductContent().map((product) => ({
    slug: slugifyProductName(product.name),
  }));
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const productContent = getProductContentBySlug(slug);

  if (!productContent) {
    notFound();
  }

  const name = productContent.name;
  const category = productContent.category ?? "Bhagi's Kitchen";
  const description = productContent.description;
  const images: string[] = [];
  const priceOptions = productContent.priceOptions;
  const faqs = productContent ? getProductFaqs(productContent) : [];

  return (
    <main className="bg-[#FFFDF7] py-8 sm:py-10">
      <div className="site-container">
        <BackButton
          className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#2D6A4F] transition hover:text-[#1A2614] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40916C]/30"
        />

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
              <p className="mt-4 text-xs leading-5 text-[#4F664E]">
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

            <ProductAccordions
              healthBenefits={
                <ul className="space-y-1.5">
                  {(productContent.healthBenefits ?? []).map((b) => (
                    <li key={b} className="flex gap-2">
                      <span className="mt-0.5 shrink-0 text-[#1B4332]">&#8226;</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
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
                      className="rounded-full border border-[#D4E8DA] bg-[#FFFDF7] px-3 py-1 text-xs font-medium text-[#35533B]"
                    >
                      {ingredient}
                    </span>
                  ))}
                </div>
              }
              storageInfo={
                <p className="text-xs leading-5 text-[#4F664E]">{productContent.storageInformation}
                </p>
              }
            />
          </section>
        </div>
      </div>

      <div className="mt-10 sm:mt-14">
        <ProductReviews productId={slug} productName={name} zone="shelf" />
      </div>

      {faqs.length ? (
        <div className="site-container">
          <ProductFaqs faqs={faqs} />
        </div>
      ) : null}
    </main>
  );
}
