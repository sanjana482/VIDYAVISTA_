"use client";

import Link from "next/link";
import { BOARD_EXPLORER_ITEMS } from "../lib/boardingExplorer";
import { slugify } from "../lib/seo";

const ENG_PLACES = ["Maharashtra", "Karnataka", "Tamil Nadu", "Uttar Pradesh", "Pune", "Bengaluru", "Mumbai", "Chennai"];
const MGMT_PLACES = ["Maharashtra", "Delhi", "Karnataka", "Uttar Pradesh", "Mumbai", "Pune", "Bengaluru", "New Delhi"];

export default function BoardingExplorerFooterSection({ compact = false }: { compact?: boolean }) {
  return (
    <section
      aria-labelledby="vv-boarding-explorer-heading"
      className={compact ? "mt-10 border-t border-white/10 pt-8 space-y-6" : "border-b border-white/10 py-10 space-y-8"}
    >
      {/* 1. Explore Boarding Schools By (Boxless clean layout) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="vv-boarding-explorer-heading"
            className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]"
          >
            Explore Boarding Schools By
          </h3>
          <Link
            href="/schools?type=Boarding+School"
            className="text-xs font-bold text-[#8FD3F5] transition hover:text-white"
          >
            View all →
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
          {BOARD_EXPLORER_ITEMS.map((board) => (
            <div key={board.slug}>
              <div className="text-xs font-extrabold tracking-wide text-white">{board.label}</div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-semibold">
                <Link
                  href={`/affilated/${board.slug}/state`}
                  className="text-[#8FD3F5] hover:text-[#FF6B9A] hover:underline"
                >
                  State Wise
                </Link>
                <span className="text-white/25">·</span>
                <Link
                  href={`/affilated/${board.slug}/city`}
                  className="text-[#8FD3F5] hover:text-[#FF6B9A] hover:underline"
                >
                  City Wise
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Engineering & Management Colleges with full sentence links */}
      <div className="grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
              Engineering Colleges
            </h3>
            <Link href="/schools?type=Engineering" className="text-xs font-bold text-[#8FD3F5] hover:text-white">
              View all →
            </Link>
          </div>
          <div className="mt-3 flex flex-col gap-1.5 text-xs">
            {ENG_PLACES.map((pl) => (
              <Link
                key={pl}
                href={`/engineering-college-in-${slugify(pl)}`}
                className="text-[#CDD4DD] transition hover:text-[#FF6B9A] hover:underline"
              >
                Engineering College in {pl}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
              Management Colleges
            </h3>
            <Link href="/schools?type=Management" className="text-xs font-bold text-[#8FD3F5] hover:text-white">
              View all →
            </Link>
          </div>
          <div className="mt-3 flex flex-col gap-1.5 text-xs">
            {MGMT_PLACES.map((pl) => (
              <Link
                key={pl}
                href={`/management-college-in-${slugify(pl)}`}
                className="text-[#CDD4DD] transition hover:text-[#FF6B9A] hover:underline"
              >
                Management College in {pl}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
