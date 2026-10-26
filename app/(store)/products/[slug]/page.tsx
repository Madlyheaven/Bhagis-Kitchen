import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackButton } from "@/components/shared/BackButton";
import { ProductAccordions } from "@/components/store/ProductAccordions";
import { ProductFaqs } from "@/components/store/ProductFaqs";
import { ProductImageGallery } from "@/components/store/ProductImageGallery";
import { ProductPurchasePanel } from "@/components/store/ProductPurchasePanel";
import { ProductReviews } from "@/components/shared/ProductReviews";
import { ExpandableDescription } from "@/components/store/ExpandableDescription";
import { getProductFaqs } from "@/lib/product-faqs";
import {
  getAllProductContent,
  getProductContentBySlug,
  slugifyProductName,
} from "@/lib/product-content";
import { searchDescription } from "@/lib/seo";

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

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductContentBySlug(slug);
  if (!product) return {};

  return {
    title: `${product.name} | Bhagi's Kitchen`,
    description: searchDescription(product.description),
    alternates: { canonical: `/products/${slug}` },
  };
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
  const images = productContent.images ?? [];
  const priceOptions = productContent.priceOptions;
  const faqs = productContent ? getProductFaqs(productContent) : [];

  return (
    <main className="bg-[#FFFDF7] py-6 sm:py-8">
      <div className="site-container">
        <BackButton className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#2D6A4F] transition hover:text-[#1A2614] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40916C]/30" />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          {/* Left: swipeable product images */}
          <section className="space-y-4 lg:sticky lg:top-28">
            <ProductImageGallery
              name={name}
              category={category}
              images={images}
            />
          </section>

          {/* Right: Title, Description, Variants, Price */}
          <section className="space-y-4">
            <div className="rounded-lg border border-[#D4E8DA] bg-white p-5 shadow-[0_14px_36px_rgba(27,67,50,0.07)] sm:p-7 lg:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#40916C]">
                {category}
              </p>
              <h1 className="mt-2 font-serif text-2xl font-bold leading-tight text-[#101A0D] sm:text-2xl">
                {name}
              </h1>
              <ExpandableDescription text={description} className="mt-4" />
              {productContent.bundleContents?.length ? (
                <div className="mt-4 rounded-xl border border-[#D4E8DA] bg-[#F7FBF8] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#40916C]">
                    Inside this pack
                  </p>
                  <ul className="mt-2 grid gap-1.5 text-xs font-semibold text-[#35533B] sm:grid-cols-2">
                    {productContent.bundleContents.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span aria-hidden="true" className="text-[#40916C]">
                          &#10003;
                        </span>
                        <span>{item}</span>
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
                ["Chocolates", "Non Veg Pickles"].includes(category)
                  ? null
                  : (
                      <ul className="space-y-1.5">
                        {(productContent.healthBenefits ?? []).map((b) => (
                          <li key={b} className="flex gap-2">
                            <span className="mt-0.5 shrink-0 text-[#1B4332]">
                              &#8226;
                            </span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )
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
                <p className="text-xs leading-5 text-[#4F664E]">
                  {productContent.storageInformation}
                </p>
              }
            />
          </section>
        </div>
      </div>

      <div className="mt-5 sm:mt-7">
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
