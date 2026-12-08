"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { type CuratedRankingFAQ } from "../lib/rankingsApi";

export default function RankingsFAQAccordion({ faqs }: { faqs: CuratedRankingFAQ[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  if (!faqs || faqs.length === 0) return null;

  return (
    <div className="space-y-3">
      {faqs.map((faq, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={faq.id || idx}
            className="overflow-hidden rounded-2xl border border-[#D6DDE5] bg-white transition shadow-xs hover:border-[#0795DC]"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 p-4 sm:p-5 text-left font-bold text-[#0B2A47] hover:bg-[#F9FCFF]"
            >
              <span className="flex items-center gap-2.5 text-sm sm:text-base">
                <HelpCircle className="h-4 w-4 text-[#0A5C91] shrink-0" />
                <span>{faq.question}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#707E8F] transition-transform duration-200 shrink-0 ${
                  isOpen ? "rotate-180 text-[#0A5C91]" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[#F0F4F8] bg-[#FAFBFD] px-4 py-3.5 sm:px-5 sm:py-4 text-xs sm:text-sm leading-relaxed text-[#4E5A68]">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
