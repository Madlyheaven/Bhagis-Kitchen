"use client";

import type { FormEventHandler } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Send, Star, X } from "lucide-react";
import {
  REVIEW_LENGTH,
  type ReviewFormValues,
  type ReviewZone,
} from "../types";

type ReviewFormProps = {
  zone: ReviewZone;
  productName: string;
  form: ReviewFormValues;
  canSubmit: boolean;
  isSubmitting: boolean;
  submitMessage: string;
  submitError: string;
  onChange: (patch: Partial<ReviewFormValues>) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export function ReviewForm({
  zone,
  productName,
  form,
  canSubmit,
  isSubmitting,
  submitMessage,
  submitError,
  onChange,
  onSubmit,
}: ReviewFormProps) {
  const isFood = zone === "food";
  const charsUsed = form.text.length;
  const remainingCharacters = Math.max(
    0,
    REVIEW_LENGTH.min - form.text.trim().length,
  );
  const isNearLimit = charsUsed >= REVIEW_LENGTH.warning;
  const isAtLimit = charsUsed >= REVIEW_LENGTH.max;

  return (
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

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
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
                onClick={() => onChange({ rating: star })}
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
              {form.rating ? `${form.rating} out of 5` : "Select a rating"}
            </span>
            {form.rating > 0 ? (
              <button
                type="button"
                onClick={() => onChange({ rating: 0 })}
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
              minLength={REVIEW_LENGTH.min}
              maxLength={REVIEW_LENGTH.max}
              rows={4}
              value={form.text}
              onChange={(event) => onChange({ text: event.target.value })}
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
                    : remainingCharacters === 0
                      ? isFood
                        ? "text-[#43A047]"
                        : "text-[#2D6A4F]"
                      : isFood
                        ? "text-[#9A9A9A]"
                        : "text-[#7A9580]"
              }`}
            >
              {remainingCharacters > 0
                ? `${remainingCharacters} more to post · ${charsUsed}/${REVIEW_LENGTH.max}`
                : isAtLimit
                  ? `Max reached · ${charsUsed}/${REVIEW_LENGTH.max}`
                  : `Ready to post · ${charsUsed}/${REVIEW_LENGTH.max}`}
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
            onChange={(name) => onChange({ name })}
          />
          <ReviewInput
            id={`${zone}-review-location`}
            label="Area or location"
            placeholder="Madhapur, Hyderabad"
            value={form.location}
            isFood={isFood}
            onChange={(location) => onChange({ location })}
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
