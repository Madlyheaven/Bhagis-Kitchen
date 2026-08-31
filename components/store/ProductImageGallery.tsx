"use client";

import { useState } from "react";
import Image from "next/image";

type ProductImageGalleryProps = {
  name: string;
  category: string;
  images: string[];
  reviews?: { user: string; rating: number; text: string }[];
};

export function ProductImageGallery({
  name,
  category,
  images,
}: Omit<ProductImageGalleryProps, "reviews">) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex];

  // Always show 5 thumbnail slots, use placeholder if not enough images
  const thumbnailCount = 5;
  const placeholder = "/placeholder-image.svg"; // Add a placeholder image to public/
  const thumbnails = Array.from({ length: thumbnailCount }).map(
    (_, i) => images[i] || placeholder,
  );

  return (
    <div className="space-y-4">
      {/* Main Product Image 4:5 aspect ratio */}
      {images.length === 0 ? (
        <div className="overflow-hidden rounded-[30px] border border-[#D4E8DA] bg-gradient-to-br from-[#F0FAF3] via-[#F9F5ED] to-[#D8F3DC] p-8 shadow-[0_18px_45px_rgba(27,67,50,0.08)]">
          <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-[24px] border border-dashed border-[#9CC9AE] bg-white/70 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#40916C]">
              {category}
            </p>
            <h2 className="mt-3 max-w-xs font-serif text-3xl font-semibold text-[#1A2614]">
              {name}
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-[#5A7059]">
              Product images can be shown here as soon as you add them to your
              catalog.
            </p>
          </div>
        </div>
      ) : (
        <div className="relative aspect-[4/5] overflow-hidden rounded-[30px] border border-[#D4E8DA] bg-white shadow-[0_18px_45px_rgba(27,67,50,0.08)]">
          <Image
            src={activeImage}
            alt={name}
            fill
            className="object-cover"
            sizes="(max-width: 767px) 100vw, (max-width: 1279px) 42vw, 34vw"
          />
        </div>
      )}

      {/* Thumbnails */}
      <div className="flex gap-3 justify-center mt-4">
        {thumbnails.map((thumb, index) => (
          <button
            key={thumb + index}
            type="button"
            onClick={() => images[index] && setActiveIndex(index)}
            className={`relative aspect-square w-14 h-14 overflow-hidden rounded-2xl border transition ${
              index === activeIndex && images[index]
                ? "border-[#2D6A4F] ring-2 ring-[#D8F3DC]"
                : "border-[#D4E8DA]"
            } ${!images[index] ? "opacity-40 cursor-default" : "cursor-pointer"}`}
            disabled={!images[index]}
          >
            <Image
              src={thumb}
              alt={images[index] ? `${name} view ${index + 1}` : "Placeholder"}
              fill
              className="object-cover"
              sizes="56px"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProductReviewsPanel({
  reviews = [],
}: {
  reviews?: { user: string; rating: number; text: string }[];
}) {
  // Dummy reviews
  const dummyReviews = [
    { user: "User1", rating: 5, text: "Great product! Highly recommend." },
    { user: "User2", rating: 4, text: "Loved the taste and quality." },
    { user: "User3", rating: 5, text: "Would buy again. Fast delivery!" },
    { user: "User4", rating: 3, text: "Good, but packaging could improve." },
    { user: "User5", rating: 4, text: "Nice experience overall." },
  ];

  return (
    <div className="flex flex-col gap-4 mt-8 md:mt-0">
      {/* Star Ratings (dummy) */}
      <div className="flex items-center gap-1 justify-center">
        <span className="text-yellow-400 text-2xl">★</span>
        <span className="text-yellow-400 text-2xl">★</span>
        <span className="text-yellow-400 text-2xl">★</span>
        <span className="text-yellow-400 text-2xl">★</span>
        <span className="text-yellow-400 text-2xl">☆</span>
        <span className="ml-2 text-sm text-[#4F664E]">(4.2/5.0)</span>
      </div>

      {/* Review Box (dummy input) */}
      <div className="rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] p-4 text-center flex flex-col items-center gap-2">
        <p className="font-semibold text-[#1A2614] mb-1">Write a Review</p>
        <input
          type="text"
          placeholder="Share your experience..."
          className="w-full max-w-xs rounded border border-[#D4E8DA] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D8F3DC]"
          disabled
        />
        <button
          className="mt-2 rounded bg-[#2D6A4F] px-4 py-1.5 text-xs font-semibold text-white opacity-60 cursor-not-allowed"
          disabled
        >
          Submit Review
        </button>
        <span className="text-xs text-[#7A9580]">(Demo only)</span>
      </div>

      {/* Previous User Reviews (dummy) */}
      <div className="rounded-xl border border-[#D4E8DA] bg-white p-4">
        <p className="font-semibold text-[#1A2614] mb-2">Previous User Reviews</p>
        <ul className="space-y-2 text-left text-sm">
          {dummyReviews.map((review, i) => (
            <li key={review.user + i} className="flex flex-col gap-0.5">
              <span className="font-medium text-[#35533B]">
                {review.user}{" "}
                <span className="text-yellow-400">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </span>
              </span>
              <span className="text-[#4F664E]">{review.text}</span>
            </li>
          ))}
        </ul>
        <button className="mt-2 text-[#2D6A4F] underline text-xs">
          See All →
        </button>
      </div>
    </div>
  );
}
