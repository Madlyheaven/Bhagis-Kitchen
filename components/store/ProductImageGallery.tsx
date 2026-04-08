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

  if (images.length === 0) {
    return (
      <div className="overflow-hidden rounded-[30px] border border-[#D4E8DA] bg-gradient-to-br from-[#F0FAF3] via-[#FFFDF7] to-[#D8F3DC] p-8 shadow-[0_18px_45px_rgba(27,67,50,0.08)]">
        <div className="flex aspect-square flex-col items-center justify-center rounded-[24px] border border-dashed border-[#9CC9AE] bg-white/70 text-center">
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
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-[30px] border border-[#D4E8DA] bg-white shadow-[0_18px_45px_rgba(27,67,50,0.08)]">
        <Image
          src={activeImage}
          alt={name}
          fill
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-3">
          {images.map((image, index) => (
            <button
              key={image + index}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`relative aspect-square overflow-hidden rounded-2xl border transition ${
                index === activeIndex
                  ? "border-[#2D6A4F] ring-2 ring-[#D8F3DC]"
                  : "border-[#D4E8DA]"
              }`}
            >
              <Image
                src={image}
                alt={`${name} view ${index + 1}`}
                fill
                className="object-cover"
                sizes="120px"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
