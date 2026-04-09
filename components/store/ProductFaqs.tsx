"use client";

import { useState } from "react";
import { ChevronUp } from "lucide-react";
import type { ProductFaq } from "@/lib/product-faqs";

type ProductFaqsProps = {
  faqs: ProductFaq[];
};

export function ProductFaqs({ faqs }: ProductFaqsProps) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="mt-12">
      <div className="mb-5 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#40916C]">
          Helpful Answers
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#101A0D]">
          FAQs
        </h2>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {faqs.map((faq, index) => {
          const open = index === openIndex;

          return (
            <div
              key={faq.question}
              className="self-start rounded-[24px] border border-[#E6EFE8] bg-white p-6 shadow-[0_12px_32px_rgba(27,67,50,0.05)]"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(open ? -1 : index)}
                className="flex w-full items-start justify-between gap-4 text-left"
              >
                <span className="text-lg font-medium leading-8 text-[#101A0D]">
                  {faq.question}
                </span>
                <ChevronUp
                  className={`mt-1 h-5 w-5 shrink-0 text-[#101A0D] transition-transform ${
                    open ? "" : "rotate-180"
                  }`}
                />
              </button>

              {open ? (
                <p className="mt-4 text-base leading-8 text-[#4F664E]">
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
