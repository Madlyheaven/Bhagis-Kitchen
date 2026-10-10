"use client";

import { motion } from "framer-motion";
import { MessageSquareQuote } from "lucide-react";
import type { ProductReview } from "../types";
import { ReviewStars } from "./ReviewStars";

export function ReviewList({
  reviews,
  isLoading,
  isFood,
  productName,
  totalReviews,
  onReadMore,
}: {
  reviews: ProductReview[];
  isLoading: boolean;
  isFood: boolean;
  productName: string;
  totalReviews: number;
  onReadMore: () => void;
}) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-44 animate-pulse rounded-lg border border-black/5 bg-white"
          />
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-lg border border-dashed bg-white px-4 py-6 text-center sm:px-6 sm:py-8 ${
          isFood ? "border-[#D7D7DA]" : "border-[#BBD7C3]"
        }`}
      >
        <MessageSquareQuote
          className={`h-6 w-6 ${isFood ? "text-[#9A9A9A]" : "text-[#40916C]"}`}
        />
        <p
          className={
            isFood
              ? "mt-2 text-sm font-bold text-[#1C1C1C]"
              : "mt-2 font-serif text-base font-bold text-[#1A2614]"
          }
        >
          No reviews yet
        </p>
        <p
          className={`mt-1 max-w-sm text-xs leading-relaxed ${
            isFood ? "text-[#696969]" : "text-[#5A7059]"
          }`}
        >
          Be the first to share a review for {productName}.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {reviews.map((review, index) => (
        <motion.article
          key={review.id}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.2) }}
          className={`rounded-lg border bg-white p-5 ${
            isFood ? "border-[#E9E9EB]" : "border-[#D4E8DA]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <ReviewStars rating={review.rating} />
            <MessageSquareQuote
              className={`h-5 w-5 ${isFood ? "text-[#E23744]" : "text-[#40916C]"}`}
            />
          </div>
          <div className="relative mt-4">
            <p
              className={`line-clamp-2 pr-20 text-sm leading-6 ${
                isFood ? "text-[#696969]" : "text-[#4F664E]"
              }`}
            >
              &ldquo;{review.text}&rdquo;
            </p>
            <button
              type="button"
              onClick={onReadMore}
              className={`absolute bottom-0 right-0 bg-white pl-2 text-xs font-black underline underline-offset-2 ${
                isFood ? "text-[#E23744]" : "text-[#2D6A4F]"
              }`}
            >
              ...read more
            </button>
          </div>
          <div
            className={`mt-5 border-t pt-4 ${
              isFood ? "border-[#E9E9EB]" : "border-[#E4EEE6]"
            }`}
          >
            <p
              className={
                isFood
                  ? "text-sm font-bold text-[#1C1C1C]"
                  : "text-sm font-bold text-[#1A2614]"
              }
            >
              {review.name}
            </p>
            <p
              className={`mt-0.5 text-xs ${
                isFood ? "text-[#9A9A9A]" : "text-[#7A9580]"
              }`}
            >
              {review.location}
            </p>
          </div>
        </motion.article>
      ))}
      {totalReviews > reviews.length ? (
        <button
          type="button"
          onClick={onReadMore}
          className={`sm:col-span-2 inline-flex h-11 items-center justify-center rounded-lg border text-sm font-bold transition active:scale-[0.98] ${
            isFood
              ? "border-[#F0B4B9] bg-[#FFF7F7] text-[#E23744] hover:bg-[#FFF0F1]"
              : "border-[#BBD7C3] bg-[#F5FAF6] text-[#2D6A4F] hover:bg-[#EDF7EF]"
          }`}
        >
          View all {totalReviews} reviews
        </button>
      ) : null}
    </div>
  );
}
