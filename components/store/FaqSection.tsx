"use client";

import { useState } from "react";

const faqs = [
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
    a: "Yes, all Bhagi's Kitchen products are 100% vegetarian, with ingredients sourced carefully from trusted partners.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="bg-[#F9F5ED] py-4">
      <div className="site-container">
        <div className="grid gap-4 md:grid-cols-2 md:items-start">
          <div className="flex h-44 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] text-center text-white">
            <div>
              <div className="mb-2 text-3xl">🌿</div>
              <h3 className="font-serif text-base font-semibold">
                Questions?
                <br />
                We&apos;ve Got Answers.
              </h3>
              <p className="mt-1 text-[10px] text-white/75">
                Everything you need to know about our food, ingredients and
                process.
              </p>
            </div>
          </div>

          <div>
            <header className="mb-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
                FAQ
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold leading-tight text-[#1A2614] sm:text-3xl">
                Frequently Asked{" "}
                <span className="italic text-[#2D6A4F]">Questions</span>
              </h2>
            </header>

            <div className="space-y-2">
              {faqs.map((item, idx) => {
                const open = idx === openIndex;
                return (
                  <div
                    key={item.q}
                    className={`overflow-hidden rounded-xl border transition ${
                      open ? "border-[#2D6A4F]" : "border-[#D4E8DA]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(open ? -1 : idx)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-[#1A2614]"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`ml-3 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          open
                            ? "bg-[#1B4332] text-white"
                            : "bg-[#D8F3DC] text-[#1B4332]"
                        }`}
                      >
                        {open ? "−" : "+"}
                      </span>
                    </button>
                    {open && (
                      <p className="border-t border-[#D4E8DA] px-3 py-2 text-[11px] text-[#7A9580]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
