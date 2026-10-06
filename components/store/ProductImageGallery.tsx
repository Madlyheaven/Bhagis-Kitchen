"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
  const scrollerRef = useRef<HTMLDivElement>(null);
  const hasMultipleImages = images.length > 1;

  function showImage(index: number) {
    const nextIndex = Math.max(0, Math.min(index, images.length - 1));
    const scroller = scrollerRef.current;

    if (!scroller) return;

    scroller.scrollTo({
      left: scroller.clientWidth * nextIndex,
      behavior: "smooth",
    });
    setActiveIndex(nextIndex);
  }

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;

    const nextIndex = Math.max(
      0,
      Math.min(
        images.length - 1,
        Math.round(scroller.scrollLeft / scroller.clientWidth),
      ),
    );

    if (nextIndex !== activeIndex) {
      setActiveIndex(nextIndex);
    }
  }

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#D4E8DA] bg-gradient-to-br from-[#F0FAF3] via-[#F9F5ED] to-[#D8F3DC] shadow-[0_14px_36px_rgba(27,67,50,0.1)] sm:aspect-square">
      {images.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-6 text-center sm:px-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#40916C]">
            {category}
          </p>
          <h2 className="mt-2 max-w-xs font-serif text-2xl font-semibold text-[#1A2614] sm:text-3xl">
            {name}
          </h2>
          <p className="mt-3 max-w-sm text-xs leading-5 text-[#5A7059] sm:text-sm sm:leading-6">
            Product images will appear here when they are added to the catalog.
          </p>
        </div>
      ) : (
        <>
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label={`${name} product images`}
          >
            {images.map((image, index) => (
              <div
                key={`${image}-${index}`}
                className="relative h-full min-w-full snap-center"
                role="group"
                aria-label={`Image ${index + 1} of ${images.length}`}
              >
                <Image
                  src={image}
                  alt={`${name} view ${index + 1}`}
                  fill
                  priority={index === 0}
                  className="object-cover"
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 90vw, 42vw"
                />
              </div>
            ))}
          </div>

          {hasMultipleImages ? (
            <>
              <button
                type="button"
                onClick={() => showImage(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Show previous product image"
                className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#1B4332] shadow-md backdrop-blur transition hover:bg-white disabled:pointer-events-none disabled:opacity-35 sm:flex"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => showImage(activeIndex + 1)}
                disabled={activeIndex === images.length - 1}
                aria-label="Show next product image"
                className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#1B4332] shadow-md backdrop-blur transition hover:bg-white disabled:pointer-events-none disabled:opacity-35 sm:flex"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <div
                className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#102A1D]/70 px-2.5 py-2 backdrop-blur"
                aria-label={`Image ${activeIndex + 1} of ${images.length}`}
              >
                {images.map((image, index) => (
                  <button
                    key={`${image}-dot-${index}`}
                    type="button"
                    onClick={() => showImage(index)}
                    aria-label={`Show product image ${index + 1}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                    className={`h-1.5 rounded-full transition-all ${
                      index === activeIndex
                        ? "w-5 bg-white"
                        : "w-1.5 bg-white/55 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
