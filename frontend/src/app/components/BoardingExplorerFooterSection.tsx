"use client";

import Link from "next/link";
import { BOARD_EXPLORER_ITEMS } from "../lib/boardingExplorer";
import { slugify } from "../lib/seo";

const ENG_STATES = ["Maharashtra", "Karnataka", "Tamil Nadu", "Uttar Pradesh", "Delhi", "Telangana"];
const ENG_CITIES = ["Bengaluru", "Pune", "Mumbai", "Chennai", "Hyderabad", "New Delhi"];
const MGMT_STATES = ["Maharashtra", "Delhi", "Karnataka", "Uttar Pradesh", "Tamil Nadu", "Gujarat"];
const MGMT_CITIES = ["Mumbai", "Pune", "Bengaluru", "New Delhi", "Hyderabad", "Ahmedabad"];

export default function BoardingExplorerFooterSection() {
  return (
    <section
      aria-labelledby="vv-boarding-explorer-heading"
      className="border-b border-white/10 py-10 space-y-8"
    >
      {/* 1. Explore Boarding Schools By (Boxless clean layout) */}
      <div>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FF6B9A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0795DC]" />
              Boarding Directory
            </span>
            <h3
              id="vv-boarding-explorer-heading"
              className="mt-1 text-lg font-extrabold tracking-tight text-white"
            >
              Explore Boarding Schools By
            </h3>
          </div>
          <Link
            href="/schools?type=Boarding+School"
            className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#8FD3F5] transition hover:text-[#FF6B9A] sm:self-auto"
          >
            <span>View all boarding schools</span>
            <span aria-hidden>→</span>
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
          {BOARD_EXPLORER_ITEMS.map((board) => (
            <div key={board.slug} className="border-b border-white/10 pb-3 lg:border-b-0 lg:pb-0">
              <div className="text-sm font-extrabold tracking-wide text-white">{board.label}</div>
              <p className="mt-0.5 text-[11px] text-[#A5B0BD]">{board.shortDesc}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
                <Link
                  href={`/affilated/${board.slug}/state`}
                  className="text-[#8FD3F5] underline decoration-white/20 underline-offset-4 transition hover:text-[#FF6B9A]"
                >
                  State Wise
                </Link>
                <span className="text-white/25">·</span>
                <Link
                  href={`/affilated/${board.slug}/city`}
                  className="text-[#8FD3F5] underline decoration-white/20 underline-offset-4 transition hover:text-[#FF6B9A]"
                >
                  City Wise
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Explore Engineering & Management Colleges (State Wise & City Wise, Boxless) */}
      <div className="grid gap-8 border-t border-white/10 pt-8 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
              Engineering Colleges
            </h3>
            <Link href="/schools?type=Engineering" className="text-xs font-bold text-[#8FD3F5] hover:text-white">
              View all →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-bold text-white/70">State Wise:</span>
              {ENG_STATES.map((st) => (
                <Link
                  key={st}
                  href={`/engineering-college-in-${slugify(st)}`}
                  className="text-[#DEE4EA] transition hover:text-[#FF6B9A] hover:underline"
                >
                  {st}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-bold text-white/70">City Wise:</span>
              {ENG_CITIES.map((ct) => (
                <Link
                  key={ct}
                  href={`/engineering-college-in-${slugify(ct)}`}
                  className="text-[#DEE4EA] transition hover:text-[#FF6B9A] hover:underline"
                >
                  {ct}
                </Link>
              ))}
            </div>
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
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-bold text-white/70">State Wise:</span>
              {MGMT_STATES.map((st) => (
                <Link
                  key={st}
                  href={`/management-college-in-${slugify(st)}`}
                  className="text-[#DEE4EA] transition hover:text-[#FF6B9A] hover:underline"
                >
                  {st}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-bold text-white/70">City Wise:</span>
              {MGMT_CITIES.map((ct) => (
                <Link
                  key={ct}
                  href={`/management-college-in-${slugify(ct)}`}
                  className="text-[#DEE4EA] transition hover:text-[#FF6B9A] hover:underline"
                >
                  {ct}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
