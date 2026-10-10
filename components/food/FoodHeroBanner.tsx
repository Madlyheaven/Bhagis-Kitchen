"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { DishCategory } from "@/data/food-menu";
import { heroSlides } from "@/data/food-hero";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";

const SLIDE_INTERVAL_MS = 5500;

export function FoodHeroBanner({
  onCategoryClick,
}: {
  onCategoryClick: (cat: DishCategory) => void;
}) {
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  const showPrev = () =>
    setIndex((current) =>
      (current - 1 + heroSlides.length) % heroSlides.length,
    );
  const showNext = () =>
    setIndex((current) => (current + 1) % heroSlides.length);

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(
      () =>
        setIndex((current) => (current + 1) % heroSlides.length),
      SLIDE_INTERVAL_MS,
    );
    return () => window.clearInterval(id);
  }, [isPaused]);

  const slide = heroSlides[index];
  const ctaClassName =
    "group mt-1 inline-flex h-11 items-center rounded-full bg-white px-5 text-xs font-black text-[#54141B] shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:bg-[#FFF7ED] active:translate-y-0 sm:px-6 sm:text-sm";

  return (
    <>
      <section
        aria-label="Bhagi's Kitchen highlights"
        aria-roledescription="carousel"
        className="relative overflow-hidden bg-[#1C1C1C] text-white"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={(event) =>
          setTouchStartX(event.touches[0]?.clientX ?? null)
        }
        onTouchEnd={(event) => {
          if (touchStartX === null) return;
          const deltaX =
            touchStartX -
            (event.changedTouches[0]?.clientX ?? touchStartX);
          if (Math.abs(deltaX) > 40) {
            if (deltaX > 0) showNext();
            else showPrev();
          }
          setTouchStartX(null);
        }}
      >
        <div className="relative min-h-[320px] w-full sm:min-h-[330px] lg:min-h-[370px] xl:min-h-[400px]">
          <AnimatePresence initial={false}>
            <motion.div
              key={slide.gradient}
              initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={`absolute inset-0 bg-gradient-to-br ${slide.gradient}`}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_38%,rgba(255,255,255,0.18),transparent_34%),radial-gradient(circle_at_82%_50%,rgba(255,202,128,0.16),transparent_30%)]" />
              <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:42px_42px]" />
            </motion.div>
          </AnimatePresence>

          <div className="site-container relative min-h-[320px] sm:min-h-[330px] lg:min-h-[370px] xl:min-h-[400px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`copy-${index}`}
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-4 top-1/2 z-10 max-w-[20rem] -translate-y-1/2 space-y-3 sm:left-8 sm:max-w-lg sm:space-y-4 md:left-12 md:max-w-[48%] lg:left-16 lg:max-w-[52%] xl:left-20"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#FFE29A] backdrop-blur-md sm:text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  {slide.badge}
                </div>
                <h2 className="font-serif text-3xl font-semibold leading-[1.05] sm:text-4xl md:text-[2.65rem] lg:text-5xl xl:text-[3.4rem]">
                  {slide.title}
                </h2>
                <p className="max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm lg:text-base">
                  {slide.description}
                </p>

                <div className="flex flex-wrap items-center gap-2 md:hidden">
                  <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-black text-[#54141B]">
                    {slide.stat}
                  </span>
                  <span className="text-[10px] font-bold text-white/75">
                    {slide.statLabel}
                  </span>
                </div>

                {slide.href ? (
                  <Link href={slide.href} className={ctaClassName}>
                    {slide.cta}
                    <ChevronRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      slide.category && onCategoryClick(slide.category)
                    }
                    className={ctaClassName}
                  >
                    {slide.cta}
                    <ChevronRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                )}
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`visual-${index}`}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: 48, rotate: 5, scale: 0.9 }
                }
                animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, x: -24, scale: 0.94 }}
                transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute right-[5%] top-1/2 hidden w-[250px] -translate-y-1/2 md:block lg:right-[7%] lg:w-[300px] xl:right-[9%] xl:w-[330px]"
              >
                <div className="relative rotate-2 rounded-[2rem] border border-white/25 bg-white/[0.12] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl lg:p-7">
                  <div className="absolute -right-3 -top-3 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[9px] font-black uppercase tracking-[0.18em] text-white backdrop-blur-xl">
                    {slide.kind === "offer" ? "Live offer" : "Discover"}
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-black/15 text-4xl shadow-inner lg:h-20 lg:w-20 lg:text-5xl">
                      {slide.emoji}
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/75">
                      Bhagi&apos;s Kitchen
                    </span>
                  </div>
                  <p className="mt-7 text-3xl font-black tracking-tight lg:text-4xl">
                    {slide.stat}
                  </p>
                  <p className="mt-1 text-sm font-bold text-white/90">
                    {slide.statLabel}
                  </p>
                  <div className="my-4 border-t border-dashed border-white/25" />
                  <p className="text-[10px] font-semibold leading-relaxed text-white/65 lg:text-xs">
                    {slide.finePrint}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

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

        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-2 sm:bottom-4">
          {heroSlides.map((item, slideIndex) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setIndex(slideIndex)}
              aria-label={`Show slide ${slideIndex + 1}: ${item.title}`}
              aria-current={slideIndex === index ? "true" : undefined}
              className={`pointer-events-auto h-1.5 rounded-full bg-white/50 transition-all ${
                slideIndex === index ? "w-7 bg-white" : "w-2 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </section>

      <AnnouncementBar bgColor={slide.barBg} bulletColor={slide.barBullet} />
    </>
  );
}
