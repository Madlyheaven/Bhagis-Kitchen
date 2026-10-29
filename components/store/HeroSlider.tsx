"use client";

import Link from "next/link";
import { useEffect, useState, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import {
  SHOW_HAIR_OILS,
  SHOW_MIXTURES,
  SHOW_NON_VEG_PICKLES,
} from "@/lib/feature-flags";
import {
  FIRSTBUY_THRESHOLD,
  FLAT100_THRESHOLD,
  FLAT50_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/services/shipping-fees";

const SLIDE_INTERVAL_MS = 5500;

const ALL_SLIDES = [
  {
    badge: "👋 New here? We brought a gift",
    title: "FREE Delivery On First-Order. Welcome Gift, Sorted.",
    description: `New customers can spend Rs.${FIRSTBUY_THRESHOLD}+ and use FIRSTBUY after mobile verification. We’ll take care of the shipping.`,
    cta: "Start My First Cart",
    href: "/products",
    emoji: "📦",
    gradient: "from-[#12372A] via-[#1F6A4A] to-[#52B788]",
    barBg: "#12372A",
    barBullet: "#95D5B2",
    kind: "offer",
    stat: "FREE",
    statLabel: "First-order shipping",
    finePrint: `Code FIRSTBUY · Rs.${FIRSTBUY_THRESHOLD}+ · new customers`,
    code: "FIRSTBUY",
    flag: true,
  },
  {
    badge: "🧮 Your cart did the maths",
    title:
      "Why Just Rs.50 When You Can Get Rs.100 OFF. Bigger Cart, Smarter Bill.",
    description: `Use FLAT50 for Rs.50 off at Rs.${FLAT50_THRESHOLD}+, or let a Rs.${FLAT100_THRESHOLD}+ cart graduate to Rs.100 off with FLAT100.`,
    cta: "Fill The Shelf",
    href: "/products",
    emoji: "🏷️",
    gradient: "from-[#293B24] via-[#4F772D] to-[#90A955]",
    barBg: "#273820",
    barBullet: "#C7D59F",
    kind: "offer",
    stat: "Rs.50 → Rs.100",
    statLabel: "Cart discounts",
    finePrint: `FLAT50 at Rs.${FLAT50_THRESHOLD}+ · FLAT100 at Rs.${FLAT100_THRESHOLD}+`,
    code: "FLAT50 · FLAT100",
    flag: true,
  },
  {
    badge: "🚚 Shipping fee left the chat",
    title: "FREE Shipping. Your Order, Our Responsibility.",
    description: `Shelf orders of Rs.${FREE_SHIPPING_THRESHOLD}+ unlock free shipping automatically. No coupon archaeology required.`,
    cta: "Unlock Free Shipping",
    href: "/products",
    emoji: "🚚",
    gradient: "from-[#073B4C] via-[#167D8D] to-[#3AAFA9]",
    barBg: "#073541",
    barBullet: "#7FDBD5",
    kind: "offer",
    stat: "FREE",
    statLabel: "Shipping",
    finePrint: `Automatic on Shelf orders of Rs.${FREE_SHIPPING_THRESHOLD}+`,
    flag: true,
  },
  {
    badge: "🍯 Traditional sweetness, clever choice",
    title: "Zero Sugar Yet Sweet Like Mother's Love...",
    description:
      "Traditional sweets made absolutely without sugar, using natural ingredients such as jaggery/dates for deeply satisfying flavour.",
    cta: "Shop Sugar Free Sweets",
    href: "/products?q=Sugar%20Free%20Sweets",
    emoji: "🍯",
    gradient: "from-[#5C3608] via-[#9C6615] to-[#D99A2B]",
    barBg: "#513006",
    barBullet: "#F4C76B",
    kind: "category",
    stat: "NO",
    statLabel: "Refined sugar used",
    finePrint: "Traditional sweeteners · homestyle recipes",
    flag: true,
  },
  {
    badge: "🥜 Tea-time has standards now",
    title: "Crunchy Mixtures.Your Snack Time Just Got Better.",
    description:
      "Crunchy mixtures with nuts, dry fruits and familiar spices — built for one more handful than you planned.",
    cta: "Meet The Mixtures",
    href: "/products?q=Mixtures",
    emoji: "🥜",
    gradient: "from-[#5A2800] via-[#9A4C0B] to-[#D77A1D]",
    barBg: "#4A2304",
    barBullet: "#F1AD62",
    kind: "category",
    stat: "CRUNCH",
    statLabel: "Tea-time approved",
    finePrint: "Wholesome snacking · familiar ingredients",
    flag: SHOW_MIXTURES,
  },
  {
    badge: "🍫 Pure indulgence, no judgement",
    title: "Handcrafted Chocolates. Sharing Is Still Optional.",
    description:
      "Handcrafted chocolates for gifting, celebrating, or quietly hiding in the good-snacks cupboard.",
    cta: "Enter Chocolate Mode",
    href: "/products?q=Chocolates",
    emoji: "🍫",
    gradient: "from-[#2F1B17] via-[#5D382E] to-[#9C6644]",
    barBg: "#2B1915",
    barBullet: "#D8A47F",
    kind: "category",
    stat: "SHARE?",
    statLabel: "Entirely optional",
    finePrint: "Handcrafted treats · gifting favourites",
    flag: true,
  },
  {
    badge: "🌶️ Bold, homestyle, unapologetic",
    title: "Ready To Spice Up Your Meal? We Got You The Best.",
    description:
      "Slow-crafted meat pickles layered with deep spice and the kind of flavour that refuses to whisper.",
    cta: "Shop Non Veg Pickles",
    href: "/products?q=Non%20Veg%20Pickles",
    emoji: "🌶️",
    gradient: "from-[#520A0A] via-[#8E1717] to-[#C83333]",
    barBg: "#480808",
    barBullet: "#EF7777",
    kind: "category",
    stat: "BOLD",
    statLabel: "Homestyle flavour",
    finePrint: "Slow-crafted · richly spiced",
    flag: SHOW_NON_VEG_PICKLES,
  },
  {
    badge: "🌿 Your hair asked for backup",
    title: "Botanical Hair Oils. Roots Love a Good Ritual.",
    description:
      "Traditional botanical oil blends made for deeply nourishing, unhurried hair-care routines.",
    cta: "Explore Hair Oils",
    href: "/products?q=Hair%20Oils",
    emoji: "🌿",
    gradient: "from-[#263B1F] via-[#496D38] to-[#7FA866]",
    barBg: "#22351C",
    barBullet: "#A8CF8D",
    kind: "category",
    stat: "ROOTED",
    statLabel: "Botanical care",
    finePrint: "Traditional blends · mindful routines",
    flag: SHOW_HAIR_OILS,
  },
] as const;

const slides = ALL_SLIDES.filter((slide) => slide.flag);

export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  const showPrevious = () =>
    setIndex((current) => (current - 1 + slides.length) % slides.length);
  const showNext = () => setIndex((current) => (current + 1) % slides.length);

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(
      () => setIndex((current) => (current + 1) % slides.length),
      SLIDE_INTERVAL_MS,
    );
    return () => window.clearInterval(id);
  }, [isPaused]);

  const active = slides[index];

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    setTouchStartX(event.touches[0]?.clientX ?? null);
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartX === null) return;
    const touchEndX = event.changedTouches[0]?.clientX ?? touchStartX;
    const deltaX = touchStartX - touchEndX;

    if (Math.abs(deltaX) > 40) {
      if (deltaX > 0) showNext();
      else showPrevious();
    }
    setTouchStartX(null);
  };

  return (
    <>
      <section
        aria-label="Shelf Collection highlights"
        aria-roledescription="carousel"
        className="relative overflow-hidden bg-[#1B4332] text-white"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative min-h-[390px] w-full sm:min-h-[400px] lg:min-h-[440px] xl:min-h-[480px]">
          <AnimatePresence initial={false}>
            <motion.div
              key={active.gradient}
              initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={`absolute inset-0 bg-gradient-to-br ${active.gradient}`}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_38%,rgba(255,255,255,0.2),transparent_34%),radial-gradient(circle_at_82%_50%,rgba(216,243,220,0.16),transparent_30%)]" />
              <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:42px_42px]" />
            </motion.div>
          </AnimatePresence>

          <div className="site-container relative min-h-[390px] sm:min-h-[400px] lg:min-h-[440px] xl:min-h-[480px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`copy-${index}`}
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-4 top-1/2 z-10 max-w-[20rem] -translate-y-1/2 space-y-3 sm:left-8 sm:max-w-lg sm:space-y-4 md:left-12 md:max-w-[48%] lg:left-16 lg:max-w-[52%] xl:left-20"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#D8F3DC] backdrop-blur-md sm:text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  {active.badge}
                </div>
                <h2 className="font-serif text-3xl font-semibold leading-[1.05] sm:text-3xl md:text-[2.65rem] lg:text-4xl xl:text-[3.4rem]">
                  {active.title}
                </h2>
                <p className="max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm lg:text-base">
                  {active.description}
                </p>

                <div className="flex flex-wrap items-center gap-2 md:hidden">
                  <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-black text-[#1B4332]">
                    {active.stat}
                  </span>
                  <span className="text-[10px] font-bold text-white/75">
                    {active.statLabel}
                  </span>
                </div>

                <Link
                  href={active.href}
                  className="group mt-1 inline-flex h-11 items-center rounded-full bg-[#FFE7A3] px-5 text-xs font-black text-[#1B4332] shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:bg-white active:translate-y-0 sm:px-6 sm:text-sm"
                >
                  {active.cta}
                  <ChevronRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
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
                <div className="relative -rotate-2 rounded-[2rem] border border-white/25 bg-white/[0.12] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl lg:p-7">
                  <div className="absolute -right-3 -top-3 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[9px] font-black uppercase tracking-[0.18em] text-white backdrop-blur-xl">
                    {active.kind === "offer" ? "Live offer" : "Discover"}
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-black/15 text-4xl shadow-inner lg:h-20 lg:w-20 lg:text-5xl">
                      {active.emoji}
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/75">
                      Shelf Collection
                    </span>
                  </div>
                  <p className="mt-7 text-3xl font-black tracking-tight lg:text-4xl">
                    {active.stat}
                  </p>
                  <p className="mt-1 text-sm font-bold text-white/90">
                    {active.statLabel}
                  </p>
                  {"code" in active && active.code ? (
                    <div className="mt-4 inline-flex rounded-lg border border-dashed border-white/40 bg-black/15 px-3 py-1.5 font-mono text-[10px] font-black tracking-[0.12em] text-[#FFF1B8]">
                      {active.code}
                    </div>
                  ) : null}
                  <div className="my-4 border-t border-dashed border-white/25" />
                  <p className="text-[10px] font-semibold leading-relaxed text-white/65 lg:text-xs">
                    {active.finePrint}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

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

        <div className="pointer-events-none absolute -bottom-2 left-1/2 z-20 flex -translate-x-1/2 sm:-bottom-1">
          {slides.map((slide, slideIndex) => (
            <button
              key={slide.title}
              type="button"
              onClick={() => setIndex(slideIndex)}
              aria-label={`Show slide ${slideIndex + 1}: ${slide.title}`}
              aria-current={slideIndex === index ? "true" : undefined}
              className="group pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-8px] focus-visible:outline-white"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 rounded-full bg-white/50 transition-all ${
                  slideIndex === index
                    ? "w-7 bg-white"
                    : "w-2 group-hover:bg-white/80"
                }`}
              />
            </button>
          ))}
        </div>
      </section>

      <AnnouncementBar bgColor={active.barBg} bulletColor={active.barBullet} />
    </>
  );
}
