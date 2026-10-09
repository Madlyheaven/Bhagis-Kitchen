"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, MessageSquareQuote, Send, Star, X } from "lucide-react";

type ReviewZone = "shelf" | "food";

type ProductReview = {
  id: string | number;
  name: string;
  location: string;
  text: string;
  rating: number;
  productId?: string;
  product_id?: string;
};

type ReviewForm = {
  name: string;
  location: string;
  text: string;
  rating: number;
};

const EMPTY_FORM: ReviewForm = { name: "", location: "", text: "", rating: 0 };
const MIN_REVIEW_LENGTH = 10;
const MAX_REVIEW_LENGTH = 200;

export function ProductReviews({
  productId,
  productName,
  zone,
}: {
  productId: string;
  productName: string;
  zone: ReviewZone;
}) {
  const isFood = zone === "food";
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [form, setForm] = useState<ReviewForm>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      setIsLoading(true);
      try {
        const response = await fetch(
          `/api/customer-stories?zone=${zone}&productId=${encodeURIComponent(productId)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Unable to load reviews");

        const data = (await response.json()) as {
          ok?: boolean;
          stories?: Array<Partial<ProductReview>>;
        };
        if (!data.ok || !Array.isArray(data.stories)) {
          throw new Error("Unable to load reviews");
        }

        setReviews(
          data.stories
            .filter(
              (review) =>
                String(review.productId ?? review.product_id ?? "") ===
                productId,
            )
            .filter(
              (review) =>
                review.id != null &&
                typeof review.name === "string" &&
                typeof review.text === "string",
            )
            .map((review) => ({
              id: review.id!,
              name: review.name!,
              location: review.location?.trim() || "Hyderabad",
              text: review.text!,
              rating: Math.min(5, Math.max(1, review.rating ?? 5)),
              productId,
            })),
        );
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setReviews([]);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    loadReviews();
    return () => controller.abort();
  }, [productId, zone]);

  const averageRating = useMemo(
    () =>
      reviews.length
        ? reviews.reduce((total, review) => total + review.rating, 0) /
          reviews.length
        : 0,
    [reviews],
  );

  const remainingReviewCharacters = Math.max(
    0,
    MIN_REVIEW_LENGTH - form.text.trim().length,
  );

  const charsUsed = form.text.length;
  const isNearLimit = charsUsed >= 180;
  const isAtLimit = charsUsed >= MAX_REVIEW_LENGTH;

  const canSubmit =
    form.rating > 0 &&
    form.name.trim().length > 0 &&
    form.location.trim().length > 0 &&
    form.text.trim().length >= MIN_REVIEW_LENGTH &&
    form.text.trim().length <= MAX_REVIEW_LENGTH;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError("");
    setSubmitMessage("");

    try {
      const response = await fetch("/api/customer-stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          location: form.location.trim(),
          text: form.text.trim(),
          rating: form.rating,
          zone,
          productId,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok)
        throw new Error(result.error || "Unable to submit your review.");

      setForm(EMPTY_FORM);
      setSubmitMessage("Thank you. Your review will appear after approval.");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to submit your review. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="product-reviews"
      className={`border-y py-5 sm:py-7 ${
        isFood ? "border-[#E9E9EB] bg-white" : "border-[#D4E8DA] bg-[#F7FAF7]"
      }`}
    >
      <div className="site-container">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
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
              className={`mt-1 max-w-2xl text-xs sm:text-sm leading-5 sm:leading-6 ${
                isFood ? "text-[#696969]" : "text-[#5A7059]"
              }`}
            >
              Every review here belongs to this product and has been given by
              our lovely customers.
            </p>
          </div>

          {reviews.length > 0 ? (
            <div className="flex shrink-0 items-center gap-3">
              <span
                className={
                  isFood
                    ? "text-3xl font-black text-[#1C1C1C]"
                    : "text-3xl font-black text-[#1B4332]"
                }
              >
                {averageRating.toFixed(1)}
              </span>
              <div>
                <div
                  className="flex gap-0.5 text-[#FFB300]"
                  aria-label={`${averageRating.toFixed(1)} out of 5 stars`}
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= Math.round(averageRating)
                          ? "fill-current"
                          : "text-[#D7D7DA]"
                      }`}
                    />
                  ))}
                </div>
                <p
                  className={`mt-1 text-xs ${
                    isFood ? "text-[#9A9A9A]" : "text-[#7A9580]"
                  }`}
                >
                  {reviews.length} approved review
                  {reviews.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-5 sm:mt-8 grid gap-5 sm:gap-6 lg:gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start">
          <div>
            {isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-44 animate-pulse rounded-lg border border-black/5 bg-white"
                  />
                ))}
              </div>
            ) : reviews.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {reviews.map((review, index) => (
                  <motion.article
                    key={review.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(index * 0.05, 0.2),
                    }}
                    className={`rounded-lg border bg-white p-5 ${
                      isFood ? "border-[#E9E9EB]" : "border-[#D4E8DA]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className="flex gap-0.5 text-[#FFB300]"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? "fill-current"
                                : "text-[#D7D7DA]"
                            }`}
                          />
                        ))}
                      </div>
                      <MessageSquareQuote
                        className={`h-5 w-5 ${
                          isFood ? "text-[#E23744]" : "text-[#40916C]"
                        }`}
                      />
                    </div>
                    <p
                      className={`mt-4 text-sm leading-6 ${
                        isFood ? "text-[#696969]" : "text-[#4F664E]"
                      }`}
                    >
                      &ldquo;{review.text}&rdquo;
                    </p>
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
              </div>
            ) : (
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
            )}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className={`rounded-lg border bg-white p-5 sm:p-6 ${
              isFood
                ? "border-[#E9E9EB] shadow-[0_12px_30px_rgba(28,28,28,0.06)]"
                : "border-[#D4E8DA] shadow-[0_12px_30px_rgba(27,67,50,0.07)]"
            }`}
          >
            <h3
              className={
                isFood
                  ? "text-lg font-bold text-[#1C1C1C]"
                  : "font-serif text-xl font-bold text-[#1A2614]"
              }
            >
              Review this product
            </h3>
            <p
              className={`mt-1 text-sm ${isFood ? "text-[#696969]" : "text-[#5A7059]"}`}
            >
              Tell others what you liked about your order.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <fieldset>
                <legend
                  className={`text-xs font-bold uppercase tracking-[0.12em] ${
                    isFood ? "text-[#696969]" : "text-[#52705A]"
                  }`}
                >
                  Your rating
                </legend>
                <div className="mt-2 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setForm((current) => ({ ...current, rating: star }))
                      }
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      aria-pressed={form.rating === star}
                      title={`${star} star${star === 1 ? "" : "s"}`}
                      className="p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB300]"
                    >
                      <Star
                        className={`h-7 w-7 transition-colors ${
                          star <= form.rating
                            ? "fill-[#FFB300] text-[#FFB300]"
                            : "text-[#D7D7DA]"
                        }`}
                      />
                    </button>
                  ))}
                  <span
                    className={`ml-2 text-xs ${
                      isFood ? "text-[#9A9A9A]" : "text-[#7A9580]"
                    }`}
                  >
                    {form.rating
                      ? `${form.rating} out of 5`
                      : "Select a rating"}
                  </span>
                  {form.rating > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({ ...current, rating: 0 }))
                      }
                      aria-label="Clear rating"
                      className={`ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB300] ${
                        isFood
                          ? "text-[#696969] hover:bg-[#F5F5F6] hover:text-[#D32F2F]"
                          : "text-[#5A7059] hover:bg-[#EEF7F0] hover:text-[#D32F2F]"
                      }`}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  ) : null}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor={`${zone}-review-text`}
                  className={`text-xs font-bold uppercase tracking-[0.12em] ${
                    isFood ? "text-[#696969]" : "text-[#52705A]"
                  }`}
                >
                  Your experience
                </label>
                <div className="relative mt-2">
                  <textarea
                    id={`${zone}-review-text`}
                    aria-describedby={`${zone}-review-text-count`}
                    required
                    minLength={MIN_REVIEW_LENGTH}
                    maxLength={MAX_REVIEW_LENGTH}
                    rows={4}
                    value={form.text}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        text: event.target.value,
                      }))
                    }
                    placeholder={`How was your experience with ${productName}?`}
                    className={`w-full resize-none rounded-lg border p-3 pb-6 text-sm outline-none transition placeholder:text-[#9A9A9A] ${
                      isFood
                        ? "border-[#E9E9EB] bg-[#F8F8F8] text-[#1C1C1C] focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/10"
                        : "border-[#D4E8DA] bg-[#FFFDF7] text-[#1A2614] focus:border-[#40916C] focus:ring-2 focus:ring-[#40916C]/10"
                    }`}
                  />
                  <span
                    id={`${zone}-review-text-count`}
                    className={`pointer-events-none absolute bottom-3 right-3 text-[11px] font-semibold ${
                      isAtLimit
                        ? "text-[#D32F2F]"
                        : isNearLimit
                          ? "text-[#E07B00]"
                          : remainingReviewCharacters === 0
                            ? isFood
                              ? "text-[#43A047]"
                              : "text-[#2D6A4F]"
                            : isFood
                              ? "text-[#9A9A9A]"
                              : "text-[#7A9580]"
                    }`}
                  >
                    {remainingReviewCharacters > 0
                      ? `${remainingReviewCharacters} more to post · ${charsUsed}/${MAX_REVIEW_LENGTH}`
                      : isAtLimit
                        ? `Max reached · ${charsUsed}/${MAX_REVIEW_LENGTH}`
                        : `Ready to post · ${charsUsed}/${MAX_REVIEW_LENGTH}`}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ReviewInput
                  id={`${zone}-review-name`}
                  label="Name"
                  placeholder="Your name"
                  value={form.name}
                  isFood={isFood}
                  onChange={(value) =>
                    setForm((current) => ({ ...current, name: value }))
                  }
                />
                <ReviewInput
                  id={`${zone}-review-location`}
                  label="Area or location"
                  placeholder="Madhapur, Hyderabad"
                  value={form.location}
                  isFood={isFood}
                  onChange={(value) =>
                    setForm((current) => ({ ...current, location: value }))
                  }
                />
              </div>

              <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-45 ${
                  isFood
                    ? "bg-[#E23744] hover:bg-[#C62835]"
                    : "bg-[#1B4332] hover:bg-[#2D6A4F]"
                }`}
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? "Submitting..." : "Submit review"}
              </button>

              <div aria-live="polite">
                {submitMessage ? (
                  <p
                    className={`flex items-start gap-2 text-sm font-semibold ${
                      isFood ? "text-[#43A047]" : "text-[#2D6A4F]"
                    }`}
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    {submitMessage}
                  </p>
                ) : null}
                {submitError ? (
                  <p className="text-sm font-semibold text-[#D32F2F]">
                    {submitError}
                  </p>
                ) : null}
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function ReviewInput({
  id,
  label,
  placeholder,
  value,
  isFood,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  isFood: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className={`text-xs font-bold uppercase tracking-[0.12em] ${
          isFood ? "text-[#696969]" : "text-[#52705A]"
        }`}
      >
        {label}
      </label>
      <input
        id={id}
        required
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`mt-2 h-11 w-full rounded-lg border px-3 text-sm outline-none transition placeholder:text-[#9A9A9A] ${
          isFood
            ? "border-[#E9E9EB] bg-[#F8F8F8] text-[#1C1C1C] focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/10"
            : "border-[#D4E8DA] bg-[#FFFDF7] text-[#1A2614] focus:border-[#40916C] focus:ring-2 focus:ring-[#40916C]/10"
        }`}
      />
    </div>
  );
}
