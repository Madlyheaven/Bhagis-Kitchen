import type {
  ProductReview,
  ReviewFormValues,
  ReviewZone,
} from "./types";

type StoriesResponse = {
  ok?: boolean;
  stories?: Array<Partial<ProductReview>>;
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
  signal: AbortSignal,
): Promise<ProductReview[]> {
  const response = await fetch(
    `/api/customer-stories?zone=${zone}&productId=${encodeURIComponent(productId)}`,
    { signal },
  );
  if (!response.ok) throw new Error("Unable to load reviews");

  const data = (await response.json()) as StoriesResponse;
  if (!data.ok || !Array.isArray(data.stories)) {
    throw new Error("Unable to load reviews");
  }

  return data.stories
    .map((review) => normalizeReview(review, productId))
    .filter((review): review is ProductReview => review !== null);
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
