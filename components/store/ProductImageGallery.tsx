"use client";

import { useState } from "react";
import Image from "next/image";

type ProductImageGalleryProps = {
  name: string;
  category: string;
  images: string[];
};

export function ProductImageGallery({
  name,
  category,
  images,
}: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex];
  const placeholder = "/placeholder-image.svg";
  const thumbnails = Array.from({ length: 5 }, (_, index) => images[index] || placeholder);

  return (
    <div className="space-y-4">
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
              Product images can be shown here as soon as you add them to your catalog.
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

      <div className="mt-4 flex justify-center gap-3">
        {thumbnails.map((thumbnail, index) => (
          <button
            key={`${thumbnail}-${index}`}
            type="button"
            onClick={() => images[index] && setActiveIndex(index)}
            className={`relative h-14 w-14 overflow-hidden rounded-2xl border transition ${
              index === activeIndex && images[index]
                ? "border-[#2D6A4F] ring-2 ring-[#D8F3DC]"
                : "border-[#D4E8DA]"
            } ${images[index] ? "cursor-pointer" : "cursor-default opacity-40"}`}
            disabled={!images[index]}
          >
            <Image
              src={thumbnail}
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
