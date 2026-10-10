export type ReviewZone = "shelf" | "food";

export type ProductReview = {
  id: string | number;
  name: string;
  location: string;
  text: string;
  rating: number;
  productId?: string;
  product_id?: string;
};

export type ReviewSummary = {
  total: number;
  avgRating: number;
  breakdown: Array<{ star: number; count: number }>;
};

export type ReviewPage = {
  reviews: ProductReview[];
  summary: ReviewSummary;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type ProductReviewSummary = Pick<
  ReviewSummary,
  "total" | "avgRating"
>;

export type ReviewFormValues = {
  name: string;
  location: string;
  text: string;
  rating: number;
};

export type ProductReviewsProps = {
  productId: string;
  productName: string;
  zone: ReviewZone;
};

export const EMPTY_REVIEW_FORM: ReviewFormValues = {
  name: "",
  location: "",
  text: "",
  rating: 0,
};

export const REVIEW_LENGTH = {
  min: 10,
  max: 200,
  warning: 180,
} as const;
