"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DishCategory } from "@/data/food-menu";
import { heroSlides } from "@/data/food-hero";

export function FoodHeroBanner({
  onCategoryClick,
}: {
  onCategoryClick: (cat: DishCategory) => void;
}) {
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const showPrev = () =>
    setIndex((p) => (p - 1 + heroSlides.length) % heroSlides.length);
  const showNext = () => setIndex((p) => (p + 1) % heroSlides.length);

  useEffect(() => {
    const id = setInterval(showNext, 4000);
    return () => clearInterval(id);
  }, [index]);

  const slide = heroSlides[index];

  return (
    <div className="bg-white">
      <section
        className="relative overflow-hidden bg-[#1A0000] text-white"
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const dx =
            touchStartX - (e.changedTouches[0]?.clientX ?? touchStartX);
          if (Math.abs(dx) > 40) {
            if (dx > 0) showNext();
            else showPrev();
          }
          setTouchStartX(null);
        }}
      >
        <div className="relative w-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[440px] xl:min-h-[500px]">
          {/* Full-bleed background */}
          <div
            className={`absolute inset-0 bg-gradient-to-br ${slide.gradient}`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(255,100,100,0.15),transparent_60%)]" />
          </div>

          {/* Constrained content container */}
          <div className="site-container relative h-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[440px] xl:min-h-[500px]">
            <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-5xl opacity-20 sm:right-8 sm:text-6xl md:right-12 md:text-7xl lg:right-16 lg:text-8xl xl:right-20 xl:text-9xl select-none">
              {slide.emoji}
            </div>

            <div className="absolute left-4 top-1/2 z-10 -translate-y-1/2 max-w-[18rem] space-y-3 sm:left-8 sm:max-w-sm sm:space-y-4 md:left-12 md:max-w-md lg:left-16 lg:max-w-lg lg:space-y-5 xl:left-20 xl:max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#FFBBBB] sm:text-sm">
                {slide.badge}
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-[2.8rem] lg:text-5xl xl:text-6xl">
                {slide.title}
              </h2>
              <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                {slide.description}
              </p>
              {slide.category ? (
                <button
                  onClick={() => onCategoryClick(slide.category!)}
                  className="mt-2 inline-flex h-11 items-center rounded-full bg-[#E23744] px-5 text-xs font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95 sm:px-6 sm:text-sm"
                >
                  {slide.cta} →
                </button>
              ) : (
                <button
                  onClick={() => onCategoryClick("Starters & Fry Items")}
                  className="mt-2 inline-flex h-11 items-center rounded-full bg-[#E23744] px-5 text-xs font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95 sm:px-6 sm:text-sm"
                >
                  {slide.cta} →
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={showPrev}
              className="absolute -left-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 lg:inline-flex xl:left-0"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={showNext}
              className="absolute -right-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 lg:inline-flex xl:right-0"
              aria-label="Next slide"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-4">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className={`pointer-events-auto h-1.5 rounded-full bg-white/50 transition-all ${
                i === index ? "w-6 bg-white" : "w-2"
              }`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
