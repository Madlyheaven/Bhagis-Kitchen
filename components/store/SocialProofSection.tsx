
"use client";

import { motion } from "framer-motion";
import { Instagram, Play, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useEffect } from "react";

// ── Placeholder data until Instagram Graph API is connected ──
// Each item will eventually have: { id, mediaUrl, thumbnailUrl, permalink, caption }
// Expected structure: { id, label, videoUrl }
const R2_DOMAIN = "https://media.bhagiskitchen.in/reels";

const placeholderReels = [
  { id: "1", label: "Gongura Pickle", videoUrl: `${R2_DOMAIN}/gongura-pickle.mp4` },
  { id: "2", label: "Nellore Pappudi", videoUrl: `${R2_DOMAIN}/nellore-pappudi.mp4` },
  { id: "3", label: "De Tan Soap", videoUrl: `${R2_DOMAIN}/detan-soap.mp4` },
  { id: "4", label: "Nannari Sharbath", videoUrl: `${R2_DOMAIN}/nannari-sharbath.mp4` },
  { id: "5", label: "Skin Glow Oil", videoUrl: `${R2_DOMAIN}/skin-glow-oil.mp4` },
  { id: "6", label: "Kunafa Chocolate", videoUrl: `${R2_DOMAIN}/kunafa-chocolate.mp4` },
  { id: "7", label: "Dry Fruit Laddu", videoUrl: `${R2_DOMAIN}/dry-fruit-laddu.mp4` },
  { id: "8", label: "Hair Oil Special", videoUrl: `${R2_DOMAIN}/hair-oil-special.mp4` },
  { id: "9", label: "Summer Essentials", videoUrl: `${R2_DOMAIN}/summer-essentials.mp4` },
];

export function SocialProofSection() {
  const scrollRef = useRef<HTMLDivElement>(null);

  // We render 3 copies to create a seamless infinite scroll loop
  const extendedReels = [...placeholderReels, ...placeholderReels, ...placeholderReels];

  useEffect(() => {
    // Start at the middle set so the user can scroll both left and right infinitely
    if (scrollRef.current) {
      const el = scrollRef.current;
      el.scrollLeft = el.scrollWidth / 3;
    }
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;

    const thirdWidth = el.scrollWidth / 3;

    // Teleport logic for seamless infinite manual scroll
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
    const distance = cardWidth * 2 + 24; 
    el.scrollBy({ left: direction === "left" ? -distance : distance, behavior: "smooth" });
  };

  return (
    <section className="bg-white py-14">
      <div className="site-container">
        {/* ── Header ── */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#f09433] via-[#e6683c] to-[#bc1888]">
              <Instagram className="h-4 w-4 text-white" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7A9580]">
              From our Kitchen
            </span>
          </div>

          <h2 className="font-serif text-3xl font-bold tracking-tight text-[#1B4332] sm:text-4xl">
            Shop by <span className="italic text-[#40916C]">Reels</span> 🎬
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#7A9580]">
            Watch how we craft each product with love. Tap any reel to see the full story on Instagram.
          </p>
        </div>

        {/* ── Carousel ── */}
        <div className="relative mt-10">
          {/* Left arrow */}
          <button
            type="button"
            onClick={() => scroll("left")}
            className="absolute -left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#D4E8DA] bg-white text-[#1B4332] shadow-lg transition-all hover:bg-[#F0FAF3] sm:-left-5"
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Right arrow */}
          <button
            type="button"
            onClick={() => scroll("right")}
            className="absolute -right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#D4E8DA] bg-white text-[#1B4332] shadow-lg transition-all hover:bg-[#F0FAF3] sm:-right-5"
            aria-label="Scroll right"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Scroll container */}
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-4 sm:gap-4"
          >
            {extendedReels.map((reel, idx) => (
              <motion.div
                key={`${idx}-${reel.id}`}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: (idx % 9) * 0.04, duration: 0.35 }}
                viewport={{ once: true }}
                className="group relative aspect-[9/16] w-[calc(50%-6px)] flex-shrink-0 snap-start cursor-pointer overflow-hidden rounded-2xl shadow-md transition-shadow hover:shadow-xl sm:w-[calc(50%-8px)] md:w-[calc(25%-12px)] lg:w-[calc(20%-13px)]"
              >
                {reel.videoUrl ? (
                  <video
                    src={reel.videoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-[#E8F3EC]" /> 
                )}

                {/* Shimmer overlay for premium feel */}
                <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.15)_50%,transparent_75%)] bg-[length:200%_100%] transition-all duration-700 group-hover:animate-[shimmer_1.5s_infinite]" />

                {/* Dark gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />

                {/* Play button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-white/35">
                    <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
                  </div>
                </div>

                {/* Instagram icon badge */}
                <div className="absolute right-3 top-3">
                  <Instagram className="h-4 w-4 text-white/60" />
                </div>

                {/* Label */}
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="text-[11px] font-bold text-white/90">{reel.label}</p>
                  <p className="mt-0.5 text-[9px] font-medium text-white/50">@bhagis__kitchen</p>
                </div>

                {/* Hover border glow */}
                <div className="absolute inset-0 rounded-2xl border-2 border-white/0 transition-all duration-300 group-hover:border-white/20" />
              </motion.div>
            ))}
          </div>

          {/* Fade edges */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-white to-transparent sm:w-16" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-white to-transparent sm:w-16" />
        </div>

        {/* ── CTA ── */}
        <div className="mt-10 text-center">
          <Link
            href="https://www.instagram.com/bhagis__kitchen"
            target="_blank"
            className="group inline-flex items-center gap-2 rounded-full border border-[#D4E8DA] bg-white px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-[#1B4332] transition-all hover:border-[#40916C] hover:bg-[#F0FAF3] active:scale-95"
          >
            <Instagram className="h-4 w-4 transition-transform group-hover:scale-110" />
            Follow @bhagis__kitchen
          </Link>
        </div>
      </div>
    </section>
  );
}
