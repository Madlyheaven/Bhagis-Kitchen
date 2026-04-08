"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const slides = [
  {
    badge: "Bestselling Range",
    title: "Milk Malts for Every Age",
    description:
      "Nutritious, delicious malts crafted from traditional recipes and natural ingredients for complete family health.",
    cta: "Shop Malts",
    href: "/products?q=malt",
    emoji: "M",
    gradient: "from-[#1B4332] via-[#2D6A4F] to-[#52B788]",
  },
  {
    badge: "Natural Care",
    title: "Hair Care Reimagined",
    description:
      "Herb-infused shampoos, oils and hair dyes - only nature's best for your hair.",
    cta: "Explore Hair Care",
    href: "/products?q=hair",
    emoji: "H",
    gradient: "from-[#4A1942] via-[#7B2D8B] to-[#A855A0]",
  },
  {
    badge: "Traditional Recipe",
    title: "Kaaram Podi's Pure & Potent",
    description:
      "Spice blends packed with nutrition - the ancient way to season your food and boost your health.",
    cta: "Shop Powders",
    href: "/products?q=powder",
    emoji: "P",
    gradient: "from-[#7A3B00] via-[#BF6000] to-[#E8920C]",
  },
  {
    badge: "Glow Naturally",
    title: "Skin That Speaks For Itself",
    description:
      "Gentle, ayurveda-inspired skin care for everyday radiance without toxins.",
    cta: "Shop Skin Care",
    href: "/products?q=skin",
    emoji: "S",
    gradient: "from-[#003B6F] via-[#005FA3] to-[#1A8BD1]",
  },
];

export function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const active = slides[index];

  return (
    <section className="relative overflow-hidden bg-[#1B4332] text-white">
      <div className="relative min-h-[320px] w-full items-center sm:min-h-[420px] md:min-h-[500px] lg:min-h-[600px]">
        <div className={`absolute inset-0 bg-gradient-to-br ${active.gradient}`}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(116,198,157,0.18),transparent_60%)]" />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-6xl opacity-25 sm:right-6 sm:text-7xl md:right-8 md:text-8xl lg:text-9xl">
            {active.emoji}
          </div>
        </div>

        <div className="site-container relative z-10 flex h-full items-center py-8 sm:py-10">
          <div className="max-w-xl space-y-3 sm:space-y-4 md:space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#D8F3DC] sm:text-sm">
              {active.badge}
            </p>
            <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-5xl lg:text-6xl">
              {active.title}
            </h2>
            <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
              {active.description}
            </p>
            <Button asChild size="lg" className="mt-2 rounded-full bg-[#E07B00] px-5 text-xs font-bold text-white hover:bg-[#c96f00] sm:px-6 sm:text-sm">
              <Link href={active.href}>{active.cta} -&gt;</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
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
  );
}
