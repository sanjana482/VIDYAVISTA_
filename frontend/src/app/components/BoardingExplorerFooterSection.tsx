"use client";

import Link from "next/link";
import { BOARD_EXPLORER_ITEMS } from "../lib/boardingExplorer";

export default function BoardingExplorerFooterSection() {
  return (
    <section
      aria-labelledby="vv-boarding-explorer-heading"
      className="border-b border-white/10 py-10"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FF6B9A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0795DC]" />
            Boarding Directory
          </span>
          <h3
            id="vv-boarding-explorer-heading"
            className="mt-1.5 text-lg font-extrabold tracking-tight text-white"
          >
            Explore Boarding Schools By
          </h3>
        </div>
        <Link
          href="/schools?type=Boarding+School"
          className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-bold text-[#8FD3F5] transition hover:border-[#FF6B9A] hover:bg-[#FF6B9A] hover:text-[#0B2A47] sm:self-auto"
        >
          <span>View all boarding schools</span>
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M4.5 10h11m0 0L11 5.5M15.5 10L11 14.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {BOARD_EXPLORER_ITEMS.map((board) => (
          <div
            key={board.slug}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#071F36]/75 p-4 transition duration-200 hover:border-[#0795DC]/55 hover:bg-[#071F36]"
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
              style={{
                background: `linear-gradient(90deg, ${board.accentFrom}, ${board.accentTo})`,
              }}
            />
            <div className="flex items-start justify-between gap-2 pt-0.5">
              <div>
                <div className="text-sm font-extrabold tracking-wide text-white">
                  {board.label}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#A5B0BD]">
                  {board.shortDesc}
                </p>
              </div>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#8FD3F5] transition group-hover:bg-[#0795DC]/20 group-hover:text-white">
                <svg
                  aria-hidden="true"
                  className="h-3.5 w-3.5"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M10 2.5l7 3.5-7 3.5-7-3.5 7-3.5zm-4.5 6.8v4.2c0 1.4 2 2.5 4.5 2.5s4.5-1.1 4.5-2.5V9.3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                href={`/affilated/${board.slug}/state`}
                title={`State Wise ${board.label} Boarding Schools`}
                aria-label={`State Wise ${board.label} Boarding Schools`}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-2 text-[11px] font-bold text-[#DEE4EA] transition hover:border-[#0795DC] hover:bg-[#0795DC] hover:text-white"
              >
                <span>State Wise</span>
                <svg
                  aria-hidden="true"
                  className="h-3 w-3 opacity-80"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="M3.5 8h9m0 0L8.8 4.3M12.5 8l-3.7 3.7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
              <Link
                href={`/affilated/${board.slug}/city`}
                title={`City Wise ${board.label} Boarding Schools`}
                aria-label={`City Wise ${board.label} Boarding Schools`}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-2 text-[11px] font-bold text-[#DEE4EA] transition hover:border-[#FF6B9A] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
              >
                <span>City Wise</span>
                <svg
                  aria-hidden="true"
                  className="h-3 w-3 opacity-80"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="M3.5 8h9m0 0L8.8 4.3M12.5 8l-3.7 3.7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
