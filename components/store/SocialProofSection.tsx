
"use client";

import { motion } from "framer-motion";
import { Instagram, Play, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const instagramLinks = [
  "https://www.instagram.com/reel/DZlATm5TmBN/?igsi=MTJtYTYwd3I5MHo0bQ==",
  "https://www.instagram.com/reel/DZnqm2oPhkv/?igsi=ZnFnYmo1bDV6NW1p",
  "https://www.instagram.com/reel/DZfvfJVvolR/?igsi=NmM3Z3IxcGd0eTF2",
  "https://www.instagram.com/reel/DbnWoG5vOAx/?igsi=MXVndmRyNGMzc2N1aA==",
  "https://www.instagram.com/reel/DbY3mDVJj-U/?igsi=OXVtajdpZGpubnB1",
  "https://www.instagram.com/reel/Da6I7hizahk/?igsi=ZWozY3M5ZG15MjF1",
  "https://www.instagram.com/reel/DZSn6PqSp2C/?igsi=MzMxMGFiYmowYmU1",
  "https://www.instagram.com/reel/DZaetWAMNeT/?igsi=ZjJzZHB5a2t6Nnc1",
  "https://www.instagram.com/reel/DZdDWh7uTql/?igsi=MWZzNjZzZjZwazVibw==",
  "https://www.instagram.com/reel/DaQrnEUvnnd/?igsi=MXQ3dWhhaTYyOHho",
  "https://www.instagram.com/reel/DaTP55YhYc3/?igsi=ZGl4dGo3ZDQ4NWh3",
  "https://www.instagram.com/reel/DagX2TtP9nz/?igsi=YjB0ZGV2ZGxtNHE=",
];

function getEmbedUrl(link: string) {
  const cleanLink = link.split('?')[0].replace(/\/$/, "");
  return `${cleanLink}/embed`;
}

export function SocialProofSection() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [loadedFrames, setLoadedFrames] = useState<Record<number, boolean>>({});

  const extendedReels = [...instagramLinks, ...instagramLinks, ...instagramLinks];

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
    const cardWidth = el.querySelector("div")?.offsetWidth ?? 320;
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
            Watch how we craft each product with love.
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
            className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-4"
          >
            {extendedReels.map((link, idx) => (
              <motion.div
                key={`${idx}`}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: (idx % 9) * 0.04, duration: 0.35 }}
                viewport={{ once: true }}
                className="relative flex-shrink-0 snap-center w-[300px] h-[520px] sm:w-[320px] sm:h-[540px] rounded-2xl overflow-hidden bg-white shadow-md border border-[#EEF4EF]"
              >
                {/* Shimmer Placeholder */}
                <div className="absolute inset-0 z-0">
                  <Card className="h-full w-full border-none shadow-none rounded-none bg-white">
                    <CardHeader>
                      <Skeleton className="h-4 w-4/5" />
                      <Skeleton className="h-4 w-2/3" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-[280px] w-full rounded" />
                    </CardContent>
                    <CardFooter className="gap-2">
                      <Skeleton className="h-8 w-20" />
                      <Skeleton className="h-8 w-20" />
                    </CardFooter>
                  </Card>
                </div>

                {/* Actual iframe */}
                <iframe
                  src={getEmbedUrl(link)}
                  onLoad={() => setLoadedFrames((prev) => ({ ...prev, [idx]: true }))}
                  className={cn(
                    "relative z-10 w-full h-full border-none transition-opacity duration-700",
                    loadedFrames[idx] ? "opacity-100" : "opacity-0"
                  )}
                  scrolling="no"
                  allowTransparency={true}
                  allow="encrypted-media"
                />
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
