"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const slides = [
  {
    badge: "✨ Bestselling Range",
    title: "Milk Malts for Every Age",
    description:
      "Nutritious, delicious malts crafted from traditional recipes and natural ingredients for complete family health.",
    cta: "Shop Malts",
    emoji: "🥛",
    gradient: "from-[#1B4332] via-[#2D6A4F] to-[#52B788]",
  },
  {
    badge: "🌿 Natural Care",
    title: "Hair Care Reimagined",
    description:
      "Herb-infused shampoos, oils and hair dyes — only nature's best for your hair.",
    cta: "Explore Hair Care",
    emoji: "💆",
    gradient: "from-[#4A1942] via-[#7B2D8B] to-[#A855A0]",
  },
  {
    badge: "🔥 Traditional Recipe",
    title: "Kaaram Podi's Pure & Potent",
    description:
      "Spice blends packed with nutrition — the ancient way to season your food and boost your health.",
    cta: "Shop Podis",
    emoji: "🌶️",
    gradient: "from-[#7A3B00] via-[#BF6000] to-[#E8920C]",
  },
  {
    badge: "✨ Glow Naturally",
    title: "Skin That Speaks For Itself",
    description:
      "Gentle, ayurveda-inspired skin care for everyday radiance without toxins.",
    cta: "Shop Skin Care",
    emoji: "🧴",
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
      <div className="relative h-[320px] w-full sm:h-[420px]">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${active.gradient}`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(116,198,157,0.18),transparent_60%)]" />
          <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 text-8xl opacity-25 sm:block">
            {active.emoji}
          </div>
        </div>

        <div className="relative z-10 mx-auto flex h-full max-w-6xl items-center px-4">
          <div className="max-w-xl space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#D8F3DC]">
              {active.badge}
            </p>
            <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-5xl">
              {active.title}
            </h2>
            <p className="text-xs text-white/75 sm:text-sm">{active.description}</p>
            <Button
              size="lg"
              className="mt-2 rounded-full bg-[#E07B00] px-6 text-xs font-bold hover:bg-[#c96f00]"
            >
              {active.cta} →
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
            className={`h-1.5 rounded-full bg-white/50 transition-all ${
              i === index ? "w-6 bg-white" : "w-2"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

