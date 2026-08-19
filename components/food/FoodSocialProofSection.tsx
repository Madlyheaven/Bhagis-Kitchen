"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Instagram, Play, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

const R2_DOMAIN = "https://media.bhagiskitchen.in/reels";

const foodReels = [
  { id: "1", label: "Ghee Roast Chicken", videoUrl: `${R2_DOMAIN}/ghee-roast-chicken.mp4` },
  { id: "2", label: "Chicken Pulav", videoUrl: `${R2_DOMAIN}/chicken-pulav.mp4` },
  { id: "3", label: "Gongura Chicken", videoUrl: `${R2_DOMAIN}/gongura-chicken.mp4` },
  { id: "4", label: "Mutton Curry", videoUrl: `${R2_DOMAIN}/mutton-curry.mp4` },
  { id: "5", label: "Kaju Prawns Fry", videoUrl: `${R2_DOMAIN}/kaju-prawns-fry.mp4` },
  { id: "6", label: "Bagara Rice Combo", videoUrl: `${R2_DOMAIN}/bagara-rice-combo.mp4` },
  { id: "7", label: "Karivepaku Fry", videoUrl: `${R2_DOMAIN}/karivepaku-fry.mp4` },
  { id: "8", label: "Special Pulav", videoUrl: `${R2_DOMAIN}/special-pulav.mp4` },
];

export function FoodSocialProofSection() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const extendedReels = [...foodReels, ...foodReels, ...foodReels];

  useEffect(() => {
    if (scrollRef.current) {
      const el = scrollRef.current;
      el.scrollLeft = el.scrollWidth / 3;
    }
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const thirdWidth = el.scrollWidth / 3;
    if (el.scrollLeft > thirdWidth * 2 - 20) {
      el.style.scrollBehavior = "auto";
      el.scrollLeft -= thirdWidth;
      el.style.scrollBehavior = "smooth";
    } else if (el.scrollLeft < 20) {
      el.style.scrollBehavior = "auto";
      el.scrollLeft += thirdWidth;
      el.style.scrollBehavior = "smooth";
    }
  };

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector("div")?.offsetWidth ?? 200;
    el.scrollBy({ left: direction === "left" ? -(cardWidth * 2 + 24) : cardWidth * 2 + 24, behavior: "smooth" });
  };

  return (
    <section className="bg-[#0D0000] py-14">
      <div className="site-container">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#f09433] via-[#e6683c] to-[#bc1888]">
              <Instagram className="h-4 w-4 text-white" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF9999]">
              From our Kitchen
            </span>
          </div>
          <h2 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Shop by <span className="italic text-[#E23744]">Reels</span> 🎬
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/50">
            Watch how we prepare each dish with love. Tap any reel to see the full story on Instagram.
          </p>
        </div>

        <div className="relative mt-10">
          <button type="button" onClick={() => scroll("left")}
            className="absolute -left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#1A0000] text-white shadow-lg transition-all hover:bg-[#E23744]/20 sm:-left-5"
            aria-label="Scroll left">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => scroll("right")}
            className="absolute -right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#1A0000] text-white shadow-lg transition-all hover:bg-[#E23744]/20 sm:-right-5"
            aria-label="Scroll right">
            <ChevronRight className="h-5 w-5" />
          </button>

          <div ref={scrollRef} onScroll={handleScroll}
            className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-4 sm:gap-4">
            {extendedReels.map((reel, idx) => (
              <motion.div key={`${idx}-${reel.id}`}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: (idx % 8) * 0.04, duration: 0.35 }}
                viewport={{ once: true }}
                className="group relative aspect-[9/16] w-[calc(50%-6px)] flex-shrink-0 snap-start cursor-pointer overflow-hidden rounded-2xl shadow-md transition-shadow hover:shadow-[0_8px_30px_rgba(226,55,68,0.25)] sm:w-[calc(50%-8px)] md:w-[calc(25%-12px)] lg:w-[calc(20%-13px)]">
                {reel.videoUrl ? (
                  <video src={reel.videoUrl} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-[#1A0000]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-[#E23744]/40">
                    <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
                  </div>
                </div>
                <div className="absolute right-3 top-3"><Instagram className="h-4 w-4 text-white/60" /></div>
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="text-[11px] font-bold text-white/90">{reel.label}</p>
                  <p className="mt-0.5 text-[9px] font-medium text-white/50">@bhagis__kitchen</p>
                </div>
                <div className="absolute inset-0 rounded-2xl border-2 border-white/0 transition-all duration-300 group-hover:border-[#E23744]/30" />
              </motion.div>
            ))}
          </div>

          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#0D0000] to-transparent sm:w-16" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#0D0000] to-transparent sm:w-16" />
        </div>

        <div className="mt-10 text-center">
          <Link href="https://www.instagram.com/bhagis__kitchen" target="_blank"
            className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#1A0000] px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-white transition-all hover:border-[#E23744]/50 hover:bg-[#E23744]/10 active:scale-95">
            <Instagram className="h-4 w-4 transition-transform group-hover:scale-110" />
            Follow @bhagis__kitchen
          </Link>
        </div>
      </div>
    </section>
  );
}
