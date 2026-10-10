"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { fetchProductReviewSummaries } from "../api";
import type { ProductReviewSummary, ReviewZone } from "../types";

const summaryRequests = new Map<
  ReviewZone,
  Promise<Record<string, ProductReviewSummary>>
>();

function loadSummaries(zone: ReviewZone) {
  const existing = summaryRequests.get(zone);
  if (existing) return existing;

  const request = fetchProductReviewSummaries(zone).catch((error) => {
    summaryRequests.delete(zone);
    throw error;
  });
  summaryRequests.set(zone, request);
  return request;
}

export function ProductRatingBadge({
  zone,
  productId,
  className = "",
}: {
  zone: ReviewZone;
  productId: string;
  className?: string;
}) {
  const [summary, setSummary] = useState<ProductReviewSummary | null>(null);

  useEffect(() => {
    let active = true;
    loadSummaries(zone)
      .then((summaries) => {
        if (active) setSummary(summaries[productId] ?? null);
      })
      .catch(() => {
        if (active) setSummary(null);
      });
    return () => {
      active = false;
    };
  }, [productId, zone]);

  if (!summary || summary.total === 0) {
    return <span aria-hidden="true" className={`block h-[26px] ${className}`} />;
  }

  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-full border border-[#F4D8A1] bg-[#FFF9E9] px-2 py-1 text-[10px] font-bold text-[#7A5200] ${className}`}
      aria-label={`${summary.avgRating.toFixed(1)} out of 5 from ${summary.total} reviews`}
    >
      <Star className="h-3 w-3 fill-[#FFB300] text-[#FFB300]" aria-hidden="true" />
      {summary.avgRating.toFixed(1)}
      <span className="font-semibold text-[#987A3D]">
        ({summary.total})
      </span>
    </span>
  );
}
