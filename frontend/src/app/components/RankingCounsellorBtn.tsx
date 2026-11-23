"use client";

import { ArrowRight } from "lucide-react";
import { openCounsellorModal } from "../lib/counsellor";

export default function RankingCounsellorBtn({ title }: { title: string }) {
  return (
    <button
      type="button"
      onClick={() => openCounsellorModal({ source: `Ranking Page: ${title}` })}
      className="inline-flex items-center gap-2 rounded-xl bg-[#EC0E58] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-lg hover:bg-[#d60b4e] active:scale-95 transition"
    >
      <span>Request Free Expert Callback</span>
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}
