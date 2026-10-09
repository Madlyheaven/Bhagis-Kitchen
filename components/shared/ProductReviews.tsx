"use client";

import { ReviewForm } from "@/features/reviews/components/ReviewForm";
import { ReviewList } from "@/features/reviews/components/ReviewList";
import { ReviewStars } from "@/features/reviews/components/ReviewStars";
import type { ProductReviewsProps } from "@/features/reviews/types";
import { useProductReviews } from "@/features/reviews/useProductReviews";

export function ProductReviews({
  productId,
  productName,
  zone,
}: ProductReviewsProps) {
  const isFood = zone === "food";
  const reviewsModel = useProductReviews(zone, productId);

  return (
    <section
      id="product-reviews"
      className={`border-y py-5 sm:py-7 ${
        isFood ? "border-[#E9E9EB] bg-white" : "border-[#D4E8DA] bg-[#F7FAF7]"
      }`}
    >
      <div className="site-container">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p
              className={`text-[11px] font-bold uppercase tracking-[0.16em] ${
                isFood ? "text-[#E23744]" : "text-[#2D6A4F]"
              }`}
            >
              Product reviews
            </p>
            <h2
              className={`mt-1.5 text-lg font-bold sm:text-2xl ${
                isFood ? "text-[#1C1C1C]" : "font-serif text-[#1A2614]"
              }`}
            >
              What customers say about {productName}
            </h2>
            <p
              className={`mt-1 max-w-2xl text-xs leading-5 sm:text-sm sm:leading-6 ${
                isFood ? "text-[#696969]" : "text-[#5A7059]"
              }`}
            >
              Every review here belongs to this product and has been given by
              our lovely customers.
            </p>
          </div>

          {reviewsModel.reviews.length > 0 ? (
            <div className="flex shrink-0 items-center gap-3">
              <span
                className={
                  isFood
                    ? "text-3xl font-black text-[#1C1C1C]"
                    : "text-3xl font-black text-[#1B4332]"
                }
              >
                {reviewsModel.averageRating.toFixed(1)}
              </span>
              <div>
                <ReviewStars rating={reviewsModel.averageRating} />
                <p
                  className={`mt-1 text-xs ${
                    isFood ? "text-[#9A9A9A]" : "text-[#7A9580]"
                  }`}
                >
                  {reviewsModel.reviews.length} approved review
                  {reviewsModel.reviews.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          ) : null}
        </header>

        <div className="mt-5 grid gap-5 sm:mt-8 sm:gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-8">
          <ReviewList
            reviews={reviewsModel.reviews}
            isLoading={reviewsModel.isLoading}
            isFood={isFood}
            productName={productName}
          />
          <ReviewForm
            zone={zone}
            productName={productName}
            form={reviewsModel.form}
            canSubmit={reviewsModel.canSubmit}
            isSubmitting={reviewsModel.isSubmitting}
            submitMessage={reviewsModel.submitMessage}
            submitError={reviewsModel.submitError}
            onChange={reviewsModel.updateForm}
            onSubmit={reviewsModel.handleSubmit}
          />
        </div>
      </div>
    </section>
  );
}
