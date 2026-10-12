"use client";

import { useState } from "react";
import { useAppMode } from "@/lib/app-mode";
import { BackButton } from "@/components/shared/BackButton";
import {
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
} from "@/lib/food/rewards";

const shelfFaqs = [
  {
    q: "Are Bhagi's Kitchen products 100% natural?",
    a: "Yes! We focus on clean, homestyle ingredients, free from artificial colours, preservatives and harsh additives — suitable for the whole family.",
  },
  {
    q: "Are Bhagi's Kitchen products suitable for daily use?",
    a: "Absolutely. From porridges to laddus and healthy snacks, everything is crafted to fit seamlessly into your daily routine.",
  },
  {
    q: "What makes Bhagi's Kitchen different from other food brands?",
    a: "We combine home recipes with high-quality sourcing and slow cooking. The goal is to bring you food that tastes like home and supports everyday wellness.",
  },
  {
    q: "Do your products help with specific health concerns?",
    a: "Yes, you can shop by concern like bones strength, immunity, skin and hair care, and more — all designed with a wellness-first approach.",
  },
  {
    q: "Are the products vegetarian?",
    a: "Yes, all Bhagi's Kitchen Shelf Collection products are 100% vegetarian, with ingredients sourced carefully from trusted partners.",
  },
  {
    q: "How long do the products last?",
    a: "Shelf life varies by product and is printed on each package. Most items last 3–6 months when stored correctly in a cool, dry place.",
  },
  {
    q: "Do you ship pan-India?",
    a: "Yes, we ship across India via trusted courier partners. Delivery typically takes 3–7 business days depending on your location.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept UPI, credit/debit cards, net banking, and cash on delivery (COD) for eligible pincodes.",
  },
];

const foodFaqs = [
  {
    q: "What time do you accept orders?",
    a: "Order before 10 AM for same-day lunch delivery. Order before 5 PM for same-day dinner delivery. We deliver 7 days a week!",
  },
  {
    q: "How fresh is the food?",
    a: "Everything is cooked fresh on the day of your order. No pre-cooked or frozen food — just made-to-order meals crafted with love.",
  },
  {
    q: "Do you offer customisation (spice level, portions)?",
    a: "Yes! Call or WhatsApp us after placing your order and we'll accommodate your spice preference or portion size wherever possible.",
  },
  {
    q: "What areas do you deliver to?",
    a: "We currently deliver across Hyderabad. Delivery charges and minimum order amounts may vary by area. Check your pincode at checkout.",
  },
  {
    q: "Do you do bulk/office orders?",
    a: "Absolutely. We handle office lunch orders, party catering, and bulk orders. Contact us at least 24 hours in advance for bulk orders.",
  },
  {
    q: "Can our curries be paired with roti / chapati?",
    a: "Yes — absolutely they are even flavourful when paired with Chapathi or Roti.",
  },
  {
    q: "Is free delivery available?",
    a: `Yes. Food orders of Rs.${FOOD_FREE_DELIVERY_THRESHOLD}+ qualify for free delivery when the confirmed address is within ${FOOD_FREE_DELIVERY_RADIUS_KM} km of our kitchen. Other local orders show their delivery charge at checkout.`,
  },
  {
    q: "How do I place an order?",
    a: "You can order directly on this website, or send us a WhatsApp message with your order and we'll handle the rest.",
  },
];

export default function FaqPage() {
  const { isRedZone } = useAppMode();
  const faqs = isRedZone ? foodFaqs : shelfFaqs;
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const accent = isRedZone ? "#E23744" : "#1B4332";
  const accentLight = isRedZone ? "#FFF1F2" : "#D8F3DC";
  const bg = isRedZone ? "#F8F8F8" : "#FFFDF7";
  const cardBg = isRedZone ? "#FFFFFF" : "#FFFFFF";
  const textPrimary = isRedZone ? "#1C1C1C" : "#1A2614";
  const textMuted = isRedZone ? "#696969" : "#5A7059";
  const borderColor = isRedZone ? "#E9E9EB" : "#D4E8DA";
  const heroBg = isRedZone
    ? "from-[#E23744] to-[#FF6B6B]"
    : "from-[#1B4332] via-[#2D6A4F] to-[#40916C]";
  const storeLabel = isRedZone ? "Pulavs & Curries" : "Shelf Collection";
  const emoji = isRedZone ? "🍛" : "🌿";

  return (
    <main style={{ backgroundColor: bg, minHeight: "100vh" }} className="py-8 sm:py-12">
      <div className="site-container">
        <BackButton
          className={`mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] transition focus-visible:outline-none ${
            isRedZone ? "text-[#E23744]" : "text-[#2D6A4F]"
          }`}
        />

        {/* Hero strip */}
        <div
          className={`mb-8 rounded-2xl bg-gradient-to-br ${heroBg} px-6 py-8 text-white sm:px-10`}
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/70">
            {storeLabel}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
            {emoji} Frequently Asked Questions
          </h1>
          <p className="mt-2 max-w-md text-sm text-white/70">
            Everything you need to know about ordering, delivery and our
            products. Can&apos;t find your answer?{" "}
            <a
              href="/contact-us"
              className="font-semibold underline underline-offset-2 hover:text-white"
            >
              Contact us
            </a>
            .
          </p>
        </div>

        {/* Accordion */}
        <div
          className="rounded-2xl border shadow-[0_12px_32px_rgba(0,0,0,0.06)]"
          style={{ backgroundColor: cardBg, borderColor }}
        >
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="border-b last:border-b-0"
                style={{ borderColor }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-7"
                >
                  <span
                    className="text-sm font-semibold"
                    style={{ color: textPrimary }}
                  >
                    {item.q}
                  </span>
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: isOpen ? accent : accentLight,
                      color: isOpen ? "#fff" : accent,
                    }}
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen && (
                  <p
                    className="border-t px-5 py-4 text-sm leading-6 sm:px-7"
                    style={{ color: textMuted, borderColor }}
                  >
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Still have questions CTA */}
        <div className="mt-8 rounded-2xl border px-6 py-6 text-center" style={{ borderColor, backgroundColor: accentLight }}>
          <p className="text-sm font-semibold" style={{ color: textPrimary }}>
            Still have a question?
          </p>
          <p className="mt-1 text-xs" style={{ color: textMuted }}>
            We&apos;re happy to help — reach out via WhatsApp or our contact page.
          </p>
          <a
            href="/contact-us"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full px-6 text-sm font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: accent }}
          >
            Contact Us
          </a>
        </div>
      </div>
    </main>
  );
}
