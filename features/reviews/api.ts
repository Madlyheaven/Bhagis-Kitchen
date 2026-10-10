import type {
  ProductReview,
  ProductReviewSummary,
  ReviewPage,
  ReviewFormValues,
  ReviewSummary,
  ReviewZone,
} from "./types";

type StoriesResponse = {
  ok?: boolean;
  stories?: Array<Partial<ProductReview>>;
  summary?: ReviewSummary;
  pagination?: ReviewPage["pagination"];
};

type ProductSummariesResponse = {
  ok?: boolean;
  summaries?: Record<string, ProductReviewSummary>;
};

function normalizeReview(
  review: Partial<ProductReview>,
  productId: string,
): ProductReview | null {
  const reviewProductId = String(
    review.productId ?? review.product_id ?? "",
  );
  if (
    reviewProductId !== productId ||
    review.id == null ||
    typeof review.name !== "string" ||
    typeof review.text !== "string"
  ) {
    return null;
  }

  return {
    id: review.id,
    name: review.name,
    location: review.location?.trim() || "Hyderabad",
    text: review.text,
    rating: Math.min(5, Math.max(1, review.rating ?? 5)),
    productId,
  };
}

export async function fetchProductReviews(
  zone: ReviewZone,
  productId: string,
  options: {
    page?: number;
    pageSize?: number;
    rating?: number | null;
    signal?: AbortSignal;
  } = {},
): Promise<ReviewPage> {
  const params = new URLSearchParams({
    zone,
    productId,
    page: String(options.page ?? 1),
    pageSize: String(options.pageSize ?? 2),
  });
  if (options.rating) params.set("rating", String(options.rating));

  const response = await fetch(
    `/api/customer-stories?${params.toString()}`,
    { signal: options.signal },
  );
  if (!response.ok) throw new Error("Unable to load reviews");

  const data = (await response.json()) as StoriesResponse;
  if (
    !data.ok ||
    !Array.isArray(data.stories) ||
    !data.summary ||
    !data.pagination
  ) {
    throw new Error("Unable to load reviews");
  }

  return {
    reviews: data.stories
      .map((review) => normalizeReview(review, productId))
      .filter((review): review is ProductReview => review !== null),
    summary: data.summary,
    pagination: data.pagination,
  };
}

export async function fetchProductReviewSummaries(
  zone: ReviewZone,
): Promise<Record<string, ProductReviewSummary>> {
  const response = await fetch(
    `/api/customer-stories?zone=${zone}&productSummaries=1`,
  );
  if (!response.ok) throw new Error("Unable to load review summaries");

  const data = (await response.json()) as ProductSummariesResponse;
  if (!data.ok || !data.summaries) {
    throw new Error("Unable to load review summaries");
  }
  return data.summaries;
}

export async function submitProductReview(
  zone: ReviewZone,
  productId: string,
  form: ReviewFormValues,
): Promise<void> {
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
  if (!response.ok) {
    throw new Error(result.error || "Unable to submit your review.");
  }
}
