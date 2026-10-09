import { Star } from "lucide-react";

export function ReviewStars({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const roundedRating = Math.round(rating);

  return (
    <div
      className="flex gap-0.5 text-[#FFB300]"
      aria-label={`${rating.toFixed(rating % 1 === 0 ? 0 : 1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size === "lg" ? "h-7 w-7" : "h-4 w-4"} ${
            star <= roundedRating ? "fill-current" : "text-[#D7D7DA]"
          }`}
        />
      ))}
    </div>
  );
}
