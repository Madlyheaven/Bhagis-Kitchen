"use client";

import Link from "next/link";
import { TouchEvent, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";

import { SHOW_HAIR_OILS, SHOW_NON_VEG_PICKLES } from "@/lib/feature-flags";

const ALL_SLIDES = [
  {
    badge: "Current Offers",
    title: "Free Shipping Reward",
    description:
      "Free shipping unlocks automatically on Shelf Collection orders of Rs. 1,299 or more.",
    cta: "Shop Now",
    href: "/products",
    emoji: "🎊",
    gradient: "from-[#1B4332] via-[#2D6A4F] to-[#52B788]",
    barBg: "#1A3D2B",
    barBullet: "#74C69D",
    flag: true,
  },
  {
    badge: "Healthy Indulgence",
    title: "Guilt Free Sweets",
    description:
      "Enjoy our authentic, sugar-free, perfectly sweetened treats made fully without guilt.",
    cta: "Shop Sweets",
    href: "/products?q=sweet",
    emoji: "🍯",
    gradient: "from-[#7A3B00] via-[#BF6000] to-[#E8920C]",
    barBg: "#6B3400",
    barBullet: "#E8920C",
    flag: true,
  },
  {
    badge: "Snack Time",
    title: "Mixtures",
    description:
      "Premium quality crunchy dry fruits packed with natural energy and daily goodness.",
    cta: "Shop Snacks",
    href: "/products?q=dry",
    emoji: "🥜",
    gradient: "from-[#003B6F] via-[#005FA3] to-[#1A8BD1]",
    barBg: "#013060",
    barBullet: "#1A8BD1",
    flag: true,
  },
  {
    badge: "Kids Special",
    title: "Chocolates",
    description:
      "Handcrafted, irresistible chocolates specially made with fine quality ingredients and rich flavours.",
    cta: "Shop Chocolates",
    href: "/products?q=chocolate",
    emoji: "🍫",
    gradient: "from-[#4E342E] via-[#6D4C41] to-[#8D6E63]",
    barBg: "#3D2A26",
    barBullet: "#8D6E63",
    flag: true,
  },
  {
    badge: "Spicy & Savory",
    title: "Non Veg Pickles",
    description:
      "Premium meaty, intensely flavored non-vegetarian pickles marinated in traditional spices.",
    cta: "Shop Non Veg Pickles",
    href: "/products?q=pickle",
    emoji: "🌶️",
    gradient: "from-[#6F0000] via-[#A30000] to-[#D11A1A]",
    barBg: "#5C0000",
    barBullet: "#D11A1A",
    flag: SHOW_NON_VEG_PICKLES,
  },
  {
    badge: "Natural Care",
    title: "Hair Oils",
    description:
      "Herb-infused natural oils - only nature's best for your vibrant, healthy hair.",
    cta: "Explore Hair Care",
    href: "/products?q=hair",
    emoji: "🥥",
    gradient: "from-[#3B006F] via-[#5F00A3] to-[#8B1AD1]",
    barBg: "#300060",
    barBullet: "#8B1AD1",
    flag: SHOW_HAIR_OILS,
  },
];

const slides = ALL_SLIDES.filter((s) => s.flag);

export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const showPrevious = () => {
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const showNext = () => {
    setIndex((prev) => (prev + 1) % slides.length);
  };

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 3500);
    return () => clearInterval(id);
  }, [index]);

  const active = slides[index];

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    setTouchStartX(event.touches[0]?.clientX ?? null);
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartX === null) {
      return;
    }

    const touchEndX = event.changedTouches[0]?.clientX ?? touchStartX;
    const deltaX = touchStartX - touchEndX;

    if (Math.abs(deltaX) > 40) {
      if (deltaX > 0) {
        showNext();
      } else {
        showPrevious();
      }
    }

    setTouchStartX(null);
  };

  return (
    <>
      <section
        className="relative overflow-hidden bg-[#1B4332] text-white"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative w-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[440px] xl:min-h-[500px]">
          {/* Full-bleed background */}
          <div
            className={`absolute inset-0 bg-gradient-to-br ${active.gradient}`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(116,198,157,0.18),transparent_60%)]" />
          </div>

          {/* Constrained content container */}
          <div className="site-container relative h-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[440px] xl:min-h-[500px]">
            <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-5xl opacity-20 sm:right-8 sm:text-6xl md:right-12 md:text-7xl lg:right-16 lg:text-8xl xl:right-20 xl:text-9xl">
              {active.emoji}
            </div>

            <div className="absolute left-4 top-1/2 z-10 -translate-y-1/2 max-w-[18rem] space-y-3 sm:left-8 sm:max-w-sm sm:space-y-4 md:left-12 md:max-w-md lg:left-16 lg:max-w-lg lg:space-y-5 xl:left-20 xl:max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#D8F3DC] sm:text-sm">
                {active.badge}
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-[2.8rem] lg:text-5xl xl:text-6xl">
                {active.title}
              </h2>
              <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                {active.description}
              </p>
              <Button
                asChild
                size="lg"
                className="mt-2 rounded-full bg-[#E07B00] px-5 text-xs font-bold text-white hover:bg-[#c96f00] sm:px-6 sm:text-sm"
              >
                <Link href={active.href}>{active.cta} -&gt;</Link>
              </Button>
            </div>

            <button
              type="button"
              onClick={showPrevious}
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
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className={`pointer-events-auto h-1.5 rounded-full bg-white/50 transition-all ${i === index ? "w-6 bg-white" : "w-2"}`}
            />
          ))}
        </div>
      </section>
      {/* Announcement bar synced with active slide color */}
      <AnnouncementBar bgColor={active.barBg} bulletColor={active.barBullet} />
    </>
  );
}
