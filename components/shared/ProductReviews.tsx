"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ReviewForm } from "@/features/reviews/components/ReviewForm";
import { ReviewList } from "@/features/reviews/components/ReviewList";
import { ReviewModal } from "@/features/reviews/components/ReviewModal";
import { ReviewStars } from "@/features/reviews/components/ReviewStars";
import type { ProductReviewsProps } from "@/features/reviews/types";
import { useProductReviews } from "@/features/reviews/useProductReviews";

export function ProductReviews({
  productId,
  productName,
  zone,
}: ProductReviewsProps) {
  const isFood = zone === "food";
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const reviewsModel = useProductReviews(zone, productId);

  return (
    <>
      <section
        id="product-reviews"
        className={`border-y py-4 sm:py-6 ${
          isFood
            ? "border-[#E9E9EB] bg-white"
            : "border-[#D4E8DA] bg-[#F7FAF7]"
        }`}
      >
        <div className="site-container">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p
                className={`text-[10px] font-bold uppercase tracking-[0.16em] ${
                  isFood ? "text-[#E23744]" : "text-[#2D6A4F]"
                }`}
              >
                Product reviews
              </p>
              <h2
                className={`mt-1 text-lg font-bold sm:text-2xl ${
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

            {reviewsModel.summary.total > 0 ? (
              <div className="flex shrink-0 items-center gap-2.5">
                <span
                  className={
                    isFood
                      ? "text-2xl font-black text-[#1C1C1C] sm:text-3xl"
                      : "text-2xl font-black text-[#1B4332] sm:text-3xl"
                  }
                >
                  {reviewsModel.averageRating.toFixed(1)}
                </span>
                <div>
                  <ReviewStars rating={reviewsModel.averageRating} />
                  <p
                    className={`mt-0.5 text-xs ${
                      isFood ? "text-[#9A9A9A]" : "text-[#7A9580]"
                    }`}
                  >
                    {reviewsModel.summary.total} review
                    {reviewsModel.summary.total === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
            ) : null}
          </header>

          <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-6">
            <ReviewList
              reviews={reviewsModel.reviews}
              isLoading={reviewsModel.isLoading}
              isFood={isFood}
              productName={productName}
              totalReviews={reviewsModel.summary.total}
              onReadMore={() => setIsReviewModalOpen(true)}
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

      <AnimatePresence>
        {isReviewModalOpen ? (
          <ReviewModal
            zone={zone}
            productId={productId}
            productName={productName}
            initialSummary={reviewsModel.summary}
            onClose={() => setIsReviewModalOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
