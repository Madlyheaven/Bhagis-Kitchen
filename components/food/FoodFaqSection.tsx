"use client";

import { useState } from "react";

const faqs = [
  {
    q: "What time do you accept orders?",
    a: "Order before 11 AM for same-day lunch delivery. Order before 6 PM for same-day dinner delivery. We deliver 7 days a week!",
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
    q: "Are your curries available with roti / chapati?",
    a: "Yes — call us after ordering if you'd like roti or chapati added to your curry order. We'll confirm availability and pricing.",
  },
];

export function FoodFaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="bg-[#0A0000] py-12">
      <div className="site-container">
        <div className="grid gap-8 md:grid-cols-2 md:items-start">
          {/* Left panel */}
          <div className="flex h-80 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E23744] via-[#C41E2E] to-[#8B0000] text-center text-white">
            <div>
              <div className="mb-4 text-6xl">🍽️</div>
              <h3 className="font-serif text-2xl font-semibold">
                Questions?
                <br />
                We&apos;ve Got Answers.
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Everything you need to know about ordering, delivery and our food.
              </p>
            </div>
          </div>

          {/* Right: accordion */}
          <div>
            <header className="mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#E23744]">
                FAQ
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-white sm:text-3xl">
                Frequently Asked{" "}
                <span className="italic text-[#E23744]">Questions</span>
              </h2>
            </header>

            <div className="space-y-3">
              {faqs.map((item, idx) => {
                const open = idx === openIndex;
                return (
                  <div
                    key={item.q}
                    className={`overflow-hidden rounded-xl border text-sm transition ${
                      open ? "border-[#E23744]" : "border-white/10"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(open ? -1 : idx)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-white bg-[#1A0000] hover:bg-[#220000] transition-colors"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`ml-3 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          open ? "bg-[#E23744] text-white" : "bg-white/10 text-white/60"
                        }`}
                      >
                        {open ? "−" : "+"}
                      </span>
                    </button>
                    {open && (
                      <p className="border-t border-white/10 bg-[#1A0000] px-4 py-3 text-xs text-white/60">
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
