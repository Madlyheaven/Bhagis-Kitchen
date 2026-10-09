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
