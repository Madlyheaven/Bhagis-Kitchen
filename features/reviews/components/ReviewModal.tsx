"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Star,
  X,
} from "lucide-react";
import { fetchProductReviews } from "../api";
import type {
  ProductReview,
  ReviewSummary,
  ReviewZone,
} from "../types";
import { ReviewStars } from "./ReviewStars";

const PAGE_SIZE = 5;

export function ReviewModal({
  zone,
  productId,
  productName,
  initialSummary,
  onClose,
}: {
  zone: ReviewZone;
  productId: string;
  productName: string;
  initialSummary: ReviewSummary;
  onClose: () => void;
}) {
  const isFood = zone === "food";
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [summary, setSummary] = useState(initialSummary);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedReviews, setExpandedReviews] = useState<Set<string | number>>(
    new Set(),
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();

    fetchProductReviews(zone, productId, {
      page,
      pageSize: PAGE_SIZE,
      rating,
      signal: controller.signal,
    })
      .then((result) => {
        setReviews(result.reviews);
        setSummary(result.summary);
        setTotalPages(result.pagination.totalPages);
      })
      .catch((loadError: unknown) => {
        if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
          setReviews([]);
          setError("We could not load these reviews. Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [page, productId, rating, zone]);

  const chooseRating = (nextRating: number | null) => {
    setIsLoading(true);
    setError("");
    setExpandedReviews(new Set());
    setRating(nextRating);
    setPage(1);
  };

  const choosePage = (nextPage: number) => {
    setIsLoading(true);
    setError("");
    setExpandedReviews(new Set());
    setPage(nextPage);
  };

  const toggleExpanded = (id: string | number) => {
    setExpandedReviews((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <motion.div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="all-reviews-title"
        initial={{ opacity: 0, y: 42, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] bg-[#FBFBFA] shadow-2xl sm:max-h-[94vh] sm:rounded-[28px]"
      >
        <header
          className={`relative shrink-0 overflow-hidden px-5 py-5 text-white sm:px-7 sm:py-6 ${
            isFood
              ? "bg-gradient-to-br from-[#9F1828] via-[#E23744] to-[#F47A28]"
              : "bg-gradient-to-br from-[#123A2A] via-[#216143] to-[#4B946A]"
          }`}
        >
          <div className="absolute -right-10 -top-16 h-44 w-44 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/75">
                Verified customer voices
              </p>
              <h2
                id="all-reviews-title"
                className="mt-1 break-words font-serif text-[1.35rem] font-black leading-tight sm:text-3xl"
              >
                Reviews for {productName}
              </h2>
              <div className="mt-3 flex items-center gap-3">
                <span className="font-serif text-3xl font-black">
                  {summary.avgRating.toFixed(1)}
                </span>
                <div>
                  <ReviewStars rating={summary.avgRating} />
                  <p className="mt-0.5 text-xs font-semibold text-white/75">
                    {summary.total} approved {summary.total === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 transition hover:bg-white/25 active:scale-95"
              aria-label="Close all reviews"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="shrink-0 border-b border-[#E7E7E8] bg-white px-5 py-4 sm:px-7">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.16em] text-[#767676]">
            Filter by rating
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <RatingPill
              active={rating === null}
              label="All"
              count={summary.total}
              isFood={isFood}
              onClick={() => chooseRating(null)}
            />
            {summary.breakdown.map((item) => (
              <RatingPill
                key={item.star}
                active={rating === item.star}
                label={`${item.star} ${item.star === 1 ? "star" : "stars"}`}
                count={item.count}
                isFood={isFood}
                onClick={() => chooseRating(item.star)}
              />
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          {isLoading ? (
            <div className="space-y-3" aria-label="Loading reviews">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="h-36 animate-pulse rounded-2xl bg-[#ECEDEC]" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-8 text-center text-sm font-semibold text-rose-700">
              {error}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DADCDD] bg-white px-5 py-10 text-center">
              <MessageSquareQuote className="mx-auto h-7 w-7 text-[#9A9A9A]" />
              <p className="mt-3 text-sm font-bold text-[#292929]">
                No {rating ? `${rating}-star ` : ""}reviews yet
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => {
                const isExpanded = expandedReviews.has(review.id);
                return (
                  <article
                    key={review.id}
                    className={`rounded-2xl border bg-white p-4 shadow-sm sm:p-5 ${
                      isFood ? "border-[#F0D7D9]" : "border-[#D5E6DA]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <ReviewStars rating={review.rating} />
                      <span className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9A9A9A]">
                        Approved
                      </span>
                    </div>
                    <div className="relative mt-3">
                      <p
                        className={`text-sm leading-6 text-[#555C57] ${
                          isExpanded ? "" : "line-clamp-2 pr-16"
                        }`}
                      >
                        &ldquo;{review.text}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleExpanded(review.id)}
                        className={`text-xs font-black underline decoration-1 underline-offset-2 ${
                          isExpanded
                            ? `mt-2 ${isFood ? "text-[#E23744]" : "text-[#2D6A4F]"}`
                            : `absolute bottom-0 right-0 bg-white pl-2 ${
                                isFood ? "text-[#E23744]" : "text-[#2D6A4F]"
                              }`
                        }`}
                      >
                        {isExpanded ? "Show less" : "...more"}
                      </button>
                    </div>
                    <div className="mt-4 border-t border-[#ECEEEC] pt-3">
                      <p className="text-sm font-bold text-[#222824]">{review.name}</p>
                      <p className="mt-0.5 text-xs text-[#858C87]">{review.location}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {totalPages > 1 ? (
          <footer className="flex shrink-0 items-center justify-between border-t border-[#E7E7E8] bg-white px-5 py-4 sm:px-7">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => choosePage(Math.max(1, page - 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full border border-[#DADCDD] px-4 text-xs font-bold text-[#454A47] transition hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <span className="text-xs font-bold text-[#747A76]">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => choosePage(Math.min(totalPages, page + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full border border-[#DADCDD] px-4 text-xs font-bold text-[#454A47] transition hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </footer>
        ) : null}
      </motion.section>
    </motion.div>
  );
}

function RatingPill({
  active,
  label,
  count,
  isFood,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  isFood: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition active:scale-95 ${
        active
          ? isFood
            ? "border-[#E23744] bg-[#E23744] text-white shadow-sm"
            : "border-[#1B4332] bg-[#1B4332] text-white shadow-sm"
          : "border-[#DFE2DF] bg-white text-[#5F6661] hover:border-[#B6BCB7]"
      }`}
    >
      {label !== "All" ? (
        <Star className={`h-3.5 w-3.5 ${active ? "fill-white" : "fill-[#FFB300] text-[#FFB300]"}`} />
      ) : null}
      {label}
      <span className={active ? "text-white/70" : "text-[#9A9A9A]"}>{count}</span>
    </button>
  );
}
