"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageSquareQuote, Star } from "lucide-react";

type FoodReview = {
  id: string | number;
  name: string;
  location: string;
  text: string;
  rating: number;
  productId?: string;
  product_id?: string;
};

export function FoodProductReviews({
  productId,
  dishName,
}: {
  productId: string;
  dishName: string;
}) {
  const [reviews, setReviews] = useState<FoodReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    fetch(
      `/api/customer-stories?zone=food&productId=${encodeURIComponent(productId)}`,
      { signal: controller.signal },
    )
      .then((response) => response.json())
      .then(
        (data: {
          ok?: boolean;
          stories?: Array<Partial<FoodReview>>;
        }) => {
          if (!data.ok || !Array.isArray(data.stories)) return;

          const matchingReviews = data.stories
            .filter((story) => (story.productId ?? story.product_id) === productId)
            .filter(
              (story) =>
                story.id != null &&
                typeof story.name === "string" &&
                typeof story.text === "string",
            )
            .map((story) => ({
              id: story.id!,
              name: story.name!,
              location: story.location ?? "Hyderabad",
              text: story.text!,
              rating: Math.min(5, Math.max(1, story.rating ?? 5)),
              productId,
            }));

          setReviews(matchingReviews);
        },
      )
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setReviews([]);
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [productId]);

  const average = useMemo(
    () =>
      reviews.length > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
        : 0,
    [reviews],
  );

  return (
    <section className="border-y border-[#E9E9EB] bg-white py-10 sm:py-14">
      <div className="site-container">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E23744]">
              Product reviews
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#1C1C1C] sm:text-3xl">
              Reviews for {dishName}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#696969]">
              Feedback shown here is linked only to this menu item.
            </p>
          </div>

          {reviews.length > 0 ? (
            <div className="flex items-center gap-3 rounded-lg border border-[#E9E9EB] bg-[#F8F8F8] px-4 py-3">
              <span className="text-2xl font-black text-[#1C1C1C]">{average.toFixed(1)}</span>
              <div>
                <div className="flex gap-0.5 text-[#FFB300]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                  {reviews.length} product review{reviews.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {reviews.length > 0 ? (
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-lg border border-[#E9E9EB] bg-[#F8F8F8] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-0.5 text-[#FFB300]">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= review.rating ? "fill-current" : "text-[#E9E9EB]"
                        }`}
                      />
                    ))}
                  </div>
                  <MessageSquareQuote className="h-5 w-5 text-[#9A9A9A]" />
                </div>
                <p className="mt-4 text-sm leading-6 text-[#696969]">
                  &ldquo;{review.text}&rdquo;
                </p>
                <div className="mt-5 border-t border-[#E9E9EB] pt-4">
                  <p className="text-sm font-bold text-[#1C1C1C]">{review.name}</p>
                  <p className="text-xs text-[#9A9A9A]">{review.location}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-lg border border-dashed border-[#D7D7DA] bg-[#F8F8F8] px-5 py-8 text-center">
            <MessageSquareQuote className="mx-auto h-6 w-6 text-[#9A9A9A]" />
            <p className="mt-3 text-sm font-bold text-[#1C1C1C]">
              {isLoading ? "Loading product reviews..." : "No reviews for this product yet"}
            </p>
            {!isLoading ? (
              <p className="mt-1 text-xs text-[#696969]">Be the first to review {dishName}.</p>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
