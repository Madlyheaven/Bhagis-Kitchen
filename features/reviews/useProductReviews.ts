"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { fetchProductReviews, submitProductReview } from "./api";
import {
  EMPTY_REVIEW_FORM,
  REVIEW_LENGTH,
  type ProductReview,
  type ReviewFormValues,
  type ReviewZone,
} from "./types";

export function useProductReviews(zone: ReviewZone, productId: string) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [form, setForm] = useState<ReviewFormValues>(EMPTY_REVIEW_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);

    fetchProductReviews(zone, productId, controller.signal)
      .then(setReviews)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setReviews([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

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

  const trimmedReviewLength = form.text.trim().length;
  const canSubmit =
    form.rating > 0 &&
    form.name.trim().length > 0 &&
    form.location.trim().length > 0 &&
    trimmedReviewLength >= REVIEW_LENGTH.min &&
    trimmedReviewLength <= REVIEW_LENGTH.max;

  const updateForm = (patch: Partial<ReviewFormValues>) => {
    setForm((current) => ({ ...current, ...patch }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError("");
    setSubmitMessage("");

    try {
      await submitProductReview(zone, productId, form);
      setForm(EMPTY_REVIEW_FORM);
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

  return {
    reviews,
    form,
    isLoading,
    isSubmitting,
    submitMessage,
    submitError,
    averageRating,
    canSubmit,
    updateForm,
    handleSubmit,
  };
}
