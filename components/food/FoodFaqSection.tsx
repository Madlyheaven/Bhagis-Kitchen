"use client";

import { useState } from "react";

const faqs = [
  {
    q: "What time do you accept orders?",
    a: "Order before 10 AM for same-day lunch delivery. Order before  5 PM for same-day dinner delivery. We deliver 7 days a week!",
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
];

export function FoodFaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="bg-[#F8F8F8] py-4">
      <div className="site-container">
        <div className="grid gap-4 md:grid-cols-2 md:items-start">
          {/* Left panel */}
          <div className="flex h-44 items-center justify-center rounded-lg bg-[#1C1C1C] text-center text-white">
            <div>
              <div className="mb-2 text-3xl">🍽️</div>
              <h3 className="font-serif text-base font-semibold">
                Questions?
                <br />
                We&apos;ve Got{" "}
                <span className="italic text-[#FFB3B8]">Answers.</span>
              </h3>
              <p className="mt-1 text-[10px] text-white/75">
                Everything you need to know about ordering, delivery and our
                food.
              </p>
            </div>
          </div>

          {/* Right: accordion */}
          <div>
            <header className="mb-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C62835]">
                FAQ
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold leading-tight text-[#1C1C1C] sm:text-3xl">
                Frequently Asked{" "}
                <span className="italic text-[#C62835]">Questions</span>
              </h2>
            </header>

            <div className="space-y-2">
              {faqs.map((item, idx) => {
                const open = idx === openIndex;
                return (
                  <div
                    key={item.q}
                    className={`overflow-hidden rounded-lg border bg-white transition ${
                      open ? "border-[#C62835]" : "border-[#E9E9EB]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(open ? -1 : idx)}
                      className="flex w-full items-center justify-between bg-white px-3 py-2 text-left text-xs font-semibold text-[#1C1C1C] transition-colors hover:bg-[#FFF1F2]"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`ml-3 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          open
                            ? "bg-[#D32F2F] text-white"
                            : "bg-[#F5F5F6] text-[#696969]"
                        }`}
                      >
                        {open ? "−" : "+"}
                      </span>
                    </button>
                    {open && (
                      <p className="border-t border-[#E9E9EB] bg-[#F8F8F8] px-3 py-2 text-[11px] leading-5 text-[#696969]">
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
