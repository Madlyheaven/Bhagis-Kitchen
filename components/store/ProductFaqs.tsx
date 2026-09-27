"use client";

import { useState } from "react";
import { ChevronUp } from "lucide-react";
import type { ProductFaq } from "@/lib/product-faqs";

type ProductFaqsProps = {
  faqs: ProductFaq[];
  store?: "shelf" | "food";
};

export function ProductFaqs({ faqs, store = "shelf" }: ProductFaqsProps) {
  const [openIndex, setOpenIndex] = useState(0);
  const isFood = store === "food";

  return (
    <section className="mt-12">
      <div className="mb-5 text-center">
        <p
          className={`text-[11px] font-semibold uppercase tracking-[0.24em] ${
            isFood ? "text-[#E23744]" : "text-[#40916C]"
          }`}
        >
          Helpful Answers
        </p>
        <h2
          className={`mt-2 font-serif text-3xl font-semibold ${
            isFood ? "text-[#1C1C1C]" : "text-[#101A0D]"
          }`}
        >
          FAQs
        </h2>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {faqs.map((faq, index) => {
          const open = index === openIndex;

          return (
            <div
              key={faq.question}
              className={`self-start border bg-white p-6 ${
                isFood
                  ? "rounded-lg border-[#E9E9EB] shadow-[0_12px_32px_rgba(28,28,28,0.05)]"
                  : "rounded-[24px] border-[#E6EFE8] shadow-[0_12px_32px_rgba(27,67,50,0.05)]"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(open ? -1 : index)}
                className="flex w-full items-start justify-between gap-4 text-left"
              >
                <span
                  className={`text-lg font-medium leading-8 ${
                    isFood ? "text-[#1C1C1C]" : "text-[#101A0D]"
                  }`}
                >
                  {faq.question}
                </span>
                <ChevronUp
                  className={`mt-1 h-5 w-5 shrink-0 transition-transform ${
                    isFood ? "text-[#E23744]" : "text-[#101A0D]"
                  } ${
                    open ? "" : "rotate-180"
                  }`}
                />
              </button>

              {open ? (
                <p
                  className={`mt-4 text-base leading-8 ${
                    isFood ? "text-[#696969]" : "text-[#4F664E]"
                  }`}
                >
                  {faq.answer}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
